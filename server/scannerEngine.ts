import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import { URL } from 'node:url';

export interface ServerFindingInput {
  title: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  category:
    | 'HTTP Headers'
    | 'SSL / TLS'
    | 'Software Versions'
    | 'Web Misconfiguration'
    | 'Lab Port Exposure';
  description: string;
  affectedComponent: string;
  riskExplanation: string;
  recommendedRemediation: string;
  remediationSnippet?: string;
  evidence?: string;
  cvssScore: number;
}

export interface ServerScanResult {
  reachable: boolean;
  target: string;
  scanType: string;
  durationMs: number;
  statusCode?: number;
  findings: ServerFindingInput[];
  checkSummary: {
    headersChecked: number;
    headersPassed: number;
    tlsStatus: 'Secure' | 'Warning' | 'Not Applicable' | 'Unencrypted HTTP';
    tlsProtocol?: string;
    openLabPorts: number[];
    softwareDetected: string[];
    postureScore: number;
  };
  logs: Array<{
    timestamp: string;
    level: 'INFO' | 'CHECK' | 'WARN' | 'FINDING' | 'OK';
    message: string;
  }>;
}

function nowTime(): string {
  return new Date().toISOString().split('T')[1].slice(0, 8);
}

export function isAuthorizedLabHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.localhost') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  // RFC1918 private IPv4 ranges
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!ipv4Match) return false;

  const octets = ipv4Match.slice(1).map(Number);
  if (octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return false;

  const [a, b] = octets;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 127) return true;

  return false;
}

function checkTcpPort(host: string, port: number, timeoutMs = 350): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let settled = false;

    const done = (open: boolean) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(open);
    };

    socket.setTimeout(timeoutMs);
    socket.on('connect', () => done(true));
    socket.on('timeout', () => done(false));
    socket.on('error', () => done(false));
  });
}

function inspectTls(host: string, port: number): Promise<{
  ok: boolean;
  protocol?: string;
  cipher?: string;
  authorized?: boolean;
  authorizationError?: string;
  validTo?: string;
  daysRemaining?: number;
  issuer?: string;
}> {
  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host,
        port,
        servername: net.isIP(host) ? undefined : host,
        rejectUnauthorized: false,
        timeout: 3000,
      },
      () => {
        try {
          const protocol = socket.getProtocol() ?? undefined;
          const cipher = socket.getCipher()?.name;
          const cert = socket.getPeerCertificate();
          const authorized = socket.authorized;
          const authorizationError = socket.authorizationError
            ? String(socket.authorizationError)
            : undefined;

          let daysRemaining: number | undefined;
          if (cert?.valid_to) {
            const expiry = new Date(cert.valid_to).getTime();
            if (!Number.isNaN(expiry)) {
              daysRemaining = Math.floor((expiry - Date.now()) / (1000 * 60 * 60 * 24));
            }
          }

          const rawIssuer = cert?.issuer?.O ?? cert?.issuer?.CN;
          const issuer = Array.isArray(rawIssuer) ? rawIssuer.join(', ') : rawIssuer;

          socket.end();
          resolve({
            ok: true,
            protocol,
            cipher,
            authorized,
            authorizationError,
            validTo: cert?.valid_to,
            daysRemaining,
            issuer,
          });
        } catch {
          socket.destroy();
          resolve({ ok: false });
        }
      }
    );

    socket.on('timeout', () => {
      socket.destroy();
      resolve({ ok: false });
    });

    socket.on('error', () => {
      socket.destroy();
      resolve({ ok: false });
    });
  });
}

function fetchHttpHeaders(targetUrl: URL): Promise<{
  reachable: boolean;
  statusCode?: number;
  headers: Record<string, string | string[] | undefined>;
  bodySnippet?: string;
  error?: string;
}> {
  return new Promise((resolve) => {
    const client = targetUrl.protocol === 'https:' ? https : http;
    const req = client.request(
      targetUrl,
      {
        method: 'GET',
        timeout: 4000,
        rejectUnauthorized: false,
        headers: {
          'User-Agent': 'VEXORA-Security-Posture-Auditor/2.4 (Non-Invasive)',
          Accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        let bytes = 0;
        const maxBytes = 16_384;

        res.on('data', (chunk: Buffer) => {
          if (bytes < maxBytes) {
            const slice = chunk.subarray(0, maxBytes - bytes);
            chunks.push(slice);
            bytes += slice.length;
          }
        });

        res.on('end', () => {
          resolve({
            reachable: true,
            statusCode: res.statusCode,
            headers: res.headers,
            bodySnippet: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy();
      resolve({ reachable: false, headers: {}, error: 'Request timed out (4000ms)' });
    });

    req.on('error', (err) => {
      resolve({ reachable: false, headers: {}, error: err.message });
    });

    req.end();
  });
}

function compareSemverTuple(ver: string, minMajor: number, minMinor: number, minPatch = 0): boolean {
  const parts = ver.split('.').map((n) => parseInt(n, 10));
  const [maj = 0, min = 0, pat = 0] = parts;
  if (maj !== minMajor) return maj < minMajor;
  if (min !== minMinor) return min < minMinor;
  return pat < minPatch;
}

function detectOutdatedBanner(banner: string): { outdated: boolean; product?: string; recommendation?: string } {
  const checks: Array<{ regex: RegExp; min: [number, number, number]; product: string; rec: string }> = [
    { regex: /nginx\/(\d+\.\d+(?:\.\d+)?)/i, min: [1, 24, 0], product: 'Nginx', rec: 'Upgrade Nginx to 1.24+ / 1.26 LTS and set server_tokens off.' },
    { regex: /apache\/(\d+\.\d+(?:\.\d+)?)/i, min: [2, 4, 58], product: 'Apache HTTP Server', rec: 'Upgrade Apache HTTPD to 2.4.58+ and configure ServerTokens Prod.' },
    { regex: /php\/(\d+\.\d+(?:\.\d+)?)/i, min: [8, 1, 0], product: 'PHP', rec: 'Upgrade PHP to a supported 8.2+ / 8.3+ release and set expose_php = Off.' },
    { regex: /openssl\/(\d+\.\d+(?:\.\d+)?)/i, min: [3, 0, 0], product: 'OpenSSL', rec: 'Upgrade OpenSSL to 3.0 LTS or 3.2+.' },
  ];

  for (const c of checks) {
    const match = c.regex.exec(banner);
    if (match && compareSemverTuple(match[1], c.min[0], c.min[1], c.min[2])) {
      return { outdated: true, product: `${c.product} ${match[1]}`, recommendation: c.rec };
    }
  }
  return { outdated: false };
}

async function checkSecurityTxt(baseUrl: URL): Promise<boolean> {
  try {
    const probeUrl = new URL('/.well-known/security.txt', baseUrl);
    const res = await fetchHttpHeaders(probeUrl);
    return Boolean(res.reachable && res.statusCode && res.statusCode >= 200 && res.statusCode < 400);
  } catch {
    return false;
  }
}

export async function runSafeLocalScan(rawTarget: string, scanType: string): Promise<ServerScanResult> {
  const startedAt = Date.now();
  const logs: ServerScanResult['logs'] = [];
  const findings: ServerFindingInput[] = [];

  const parsed = new URL(rawTarget);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS protocols are permitted for safe posture assessment.');
  }

  if (!isAuthorizedLabHost(parsed.hostname)) {
    throw new Error(
      `Target "${parsed.hostname}" is outside authorized localhost / RFC1918 lab scope.`
    );
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  const port = parsed.port
    ? Number(parsed.port)
    : parsed.protocol === 'https:'
      ? 443
      : 80;

  logs.push({
    timestamp: nowTime(),
    level: 'INFO',
    message: `Initialized non-invasive ${scanType} against ${parsed.origin}`,
  });

  // 1. HTTP Headers & Misconfiguration Inspection
  logs.push({
    timestamp: nowTime(),
    level: 'CHECK',
    message: `Probing HTTP response headers on ${parsed.origin}...`,
  });

  const httpRes = await fetchHttpHeaders(parsed);
  const softwareDetected: string[] = [];
  let headersChecked = 0;
  let headersPassed = 0;

  if (!httpRes.reachable) {
    logs.push({
      timestamp: nowTime(),
      level: 'WARN',
      message: `Target HTTP endpoint unreachable (${httpRes.error ?? 'connection refused'}). Continuing local lab port checks.`,
    });
  } else {
    logs.push({
      timestamp: nowTime(),
      level: 'OK',
      message: `Endpoint responded with HTTP ${httpRes.statusCode ?? 200}. Inspecting security headers...`,
    });

    const h = httpRes.headers;
    const headerRules: Array<{
      key: string;
      title: string;
      severity: ServerFindingInput['severity'];
      cvss: number;
      risk: string;
      remediation: string;
      snippet: string;
    }> = [
      {
        key: 'content-security-policy',
        title: 'Missing Content-Security-Policy (CSP) Header',
        severity: 'High',
        cvss: 7.4,
        risk: 'Without an explicit Content-Security-Policy, browsers allow inline scripts and arbitrary asset origins, increasing exposure to Cross-Site Scripting (XSS) and data injection.',
        remediation:
          'Define a strict Content-Security-Policy restricting script-src, object-src, and frame-ancestors.',
        snippet: `Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none';`,
      },
      {
        key: 'x-frame-options',
        title: 'Missing X-Frame-Options Clickjacking Protection',
        severity: 'Medium',
        cvss: 5.4,
        risk: 'Pages without X-Frame-Options or CSP frame-ancestors can be embedded inside third-party iframes for UI redressing (clickjacking).',
        remediation: 'Set X-Frame-Options to DENY or SAMEORIGIN alongside CSP frame-ancestors.',
        snippet: `X-Frame-Options: DENY`,
      },
      {
        key: 'x-content-type-options',
        title: 'Missing X-Content-Type-Options: nosniff Header',
        severity: 'Low',
        cvss: 3.7,
        risk: 'Browsers may MIME-sniff responses away from the declared Content-Type, potentially executing uploaded or static assets as scripts.',
        remediation: 'Send X-Content-Type-Options: nosniff on all HTTP responses.',
        snippet: `X-Content-Type-Options: nosniff`,
      },
      {
        key: 'referrer-policy',
        title: 'Missing Referrer-Policy Header',
        severity: 'Low',
        cvss: 3.1,
        risk: 'Default referrer behavior may leak internal paths or query parameters to external origins when users follow outbound links.',
        remediation: 'Configure Referrer-Policy to strict-origin-when-cross-origin or no-referrer.',
        snippet: `Referrer-Policy: strict-origin-when-cross-origin`,
      },
      {
        key: 'permissions-policy',
        title: 'Missing Permissions-Policy Feature Restriction Header',
        severity: 'Low',
        cvss: 2.9,
        risk: 'Browser APIs such as geolocation, microphone, and camera remain unrestricted for embedded contexts.',
        remediation: 'Add a Permissions-Policy header disabling unused browser capabilities.',
        snippet: `Permissions-Policy: camera=(), microphone=(), geolocation=()`,
      },
    ];

    if (parsed.protocol === 'https:') {
      headerRules.unshift({
        key: 'strict-transport-security',
        title: 'Missing HTTP Strict-Transport-Security (HSTS) Header',
        severity: 'High',
        cvss: 7.1,
        risk: 'Without HSTS, clients may initially connect over plaintext HTTP, enabling SSL-stripping or downgrade attacks.',
        remediation: 'Enable Strict-Transport-Security with at least 1 year max-age and includeSubDomains.',
        snippet: `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`,
      });
    }

    for (const rule of headerRules) {
      headersChecked++;
      const val = h[rule.key];
      if (!val || (Array.isArray(val) && val.length === 0)) {
        findings.push({
          title: rule.title,
          severity: rule.severity,
          category: 'HTTP Headers',
          description: `The "${rule.key}" HTTP response header was absent from ${parsed.origin}.`,
          affectedComponent: `${parsed.origin} (HTTP Response Pipeline)`,
          riskExplanation: rule.risk,
          recommendedRemediation: rule.remediation,
          remediationSnippet: rule.snippet,
          evidence: `GET ${parsed.pathname || '/'} -> Header "${rule.key}" not present`,
          cvssScore: rule.cvss,
        });
        logs.push({
          timestamp: nowTime(),
          level: 'FINDING',
          message: `[${rule.severity.toUpperCase()}] ${rule.title}`,
        });
      } else {
        headersPassed++;
      }
    }

    // Software Version Disclosure check
    const serverHeader = typeof h['server'] === 'string' ? h['server'] : undefined;
    const poweredBy = typeof h['x-powered-by'] === 'string' ? h['x-powered-by'] : undefined;

    if (serverHeader) {
      softwareDetected.push(serverHeader);
      const outdatedCheck = detectOutdatedBanner(serverHeader);
      if (outdatedCheck.outdated) {
        findings.push({
          title: `Outdated Web Server Version Detected (${outdatedCheck.product})`,
          severity: 'Medium',
          category: 'Software Versions',
          description: `The HTTP Server header advertises ${outdatedCheck.product} ("${serverHeader}"), which falls behind current supported LTS baselines.`,
          affectedComponent: `HTTP Server Edge (${serverHeader})`,
          riskExplanation:
            'Legacy server branches accumulate unpatched security advisories and expose exact version fingerprints.',
          recommendedRemediation:
            outdatedCheck.recommendation ?? 'Upgrade server runtime to a supported LTS release and suppress version banners.',
          remediationSnippet: `server_tokens off;`,
          evidence: `Server: ${serverHeader}`,
          cvssScore: 5.3,
        });
        logs.push({
          timestamp: nowTime(),
          level: 'FINDING',
          message: `[MEDIUM] Outdated server version observed: ${outdatedCheck.product}`,
        });
      } else if (/\d+\.\d+/.test(serverHeader)) {
        findings.push({
          title: 'Server Banner Version Disclosure',
          severity: 'Low',
          category: 'Software Versions',
          description: `The HTTP Server header exposes exact version metadata ("${serverHeader}").`,
          affectedComponent: `HTTP Server Edge (${serverHeader})`,
          riskExplanation:
            'Advertising exact web server or runtime version numbers assists reconnaissance and vulnerability mapping against known CVEs.',
          recommendedRemediation:
            'Suppress detailed server version tokens in production (e.g., server_tokens off in nginx or ServerTokens Prod in Apache).',
          remediationSnippet: `server_tokens off;`,
          evidence: `Server: ${serverHeader}`,
          cvssScore: 3.5,
        });
        logs.push({
          timestamp: nowTime(),
          level: 'FINDING',
          message: `[LOW] Server version banner exposed: ${serverHeader}`,
        });
      }
    }

    if (httpRes.bodySnippet) {
      const generatorMatch = /<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)["']/i.exec(
        httpRes.bodySnippet
      );
      if (generatorMatch?.[1]) {
        softwareDetected.push(generatorMatch[1]);
        findings.push({
          title: `HTML Generator Metadata Disclosure (${generatorMatch[1]})`,
          severity: 'Low',
          category: 'Software Versions',
          description: `Document metadata reveals CMS/framework generator "${generatorMatch[1]}".`,
          affectedComponent: `${parsed.origin} HTML <meta name="generator">`,
          riskExplanation:
            'Exposing generator version strings allows automated scanners to map application frameworks to known CVE lists.',
          recommendedRemediation: 'Remove or strip the <meta name="generator"> tag in production builds.',
          evidence: generatorMatch[0],
          cvssScore: 3.1,
        });
      }

      if (/<title>\s*Index of \//i.test(httpRes.bodySnippet)) {
        findings.push({
          title: 'Directory Indexing / Autoindex Enabled',
          severity: 'Medium',
          category: 'Web Misconfiguration',
          description: `Endpoint ${parsed.origin} returned a directory listing page ("Index of /").`,
          affectedComponent: `${parsed.origin} Root Handler`,
          riskExplanation:
            'Directory listings expose file names, backup artifacts, and internal directory hierarchy to unauthenticated visitors.',
          recommendedRemediation: 'Disable autoindex / directory browsing on the web server.',
          remediationSnippet: `autoindex off;`,
          evidence: 'HTML <title>Index of /</title>',
          cvssScore: 5.3,
        });
      }
    }

    if (poweredBy) {
      softwareDetected.push(poweredBy);
      findings.push({
        title: 'X-Powered-By Technology Stack Disclosure',
        severity: 'Medium',
        category: 'Software Versions',
        description: `The application exposes framework details via "X-Powered-By: ${poweredBy}".`,
        affectedComponent: `Application Middleware (${poweredBy})`,
        riskExplanation:
          'Framework fingerprinting reveals backend technology versions and default behaviors to automated scanners.',
        recommendedRemediation: 'Disable X-Powered-By in framework configuration (e.g., app.disable("x-powered-by") in Express).',
        remediationSnippet: `app.disable('x-powered-by');`,
        evidence: `X-Powered-By: ${poweredBy}`,
        cvssScore: 4.3,
      });
      logs.push({
        timestamp: nowTime(),
        level: 'FINDING',
        message: `[MEDIUM] Framework fingerprint exposed via X-Powered-By: ${poweredBy}`,
      });
    }

    // CORS misconfiguration check
    const acao = typeof h['access-control-allow-origin'] === 'string' ? h['access-control-allow-origin'] : undefined;
    const acac = typeof h['access-control-allow-credentials'] === 'string' ? h['access-control-allow-credentials'] : undefined;
    if (acao === '*') {
      findings.push({
        title: acac === 'true' ? 'Permissive Wildcard CORS with Credentials' : 'Broad Wildcard CORS Policy (Access-Control-Allow-Origin: *)',
        severity: acac === 'true' ? 'High' : 'Low',
        category: 'Web Misconfiguration',
        description: `Target returns Access-Control-Allow-Origin: *${acac ? ` with Allow-Credentials: ${acac}` : ''}.`,
        affectedComponent: `${parsed.origin} CORS Middleware`,
        riskExplanation:
          'Overly broad cross-origin access policies can permit unauthorized web origins to read sensitive API responses.',
        recommendedRemediation: 'Restrict Access-Control-Allow-Origin to an explicit allowlist of trusted origins.',
        remediationSnippet: `Access-Control-Allow-Origin: https://app.vexora.local`,
        evidence: `Access-Control-Allow-Origin: ${acao}`,
        cvssScore: acac === 'true' ? 7.5 : 3.4,
      });
    }

    // Cookie security flags
    const cookies = h['set-cookie'];
    if (Array.isArray(cookies) && cookies.length > 0) {
      const insecureCookies = cookies.filter(
        (c) => !/httponly/i.test(c) || !/samesite/i.test(c)
      );
      if (insecureCookies.length > 0) {
        findings.push({
          title: 'Session or Application Cookie Missing Security Attributes',
          severity: 'Medium',
          category: 'Web Misconfiguration',
          description: 'One or more Set-Cookie headers lack HttpOnly or SameSite attributes.',
          affectedComponent: `${parsed.origin} Cookie Issuance`,
          riskExplanation:
            'Cookies without HttpOnly can be accessed via client-side scripts during XSS, and missing SameSite weakens CSRF defenses.',
          recommendedRemediation: 'Mark sensitive cookies with HttpOnly, Secure, and SameSite=Lax or Strict.',
          remediationSnippet: `Set-Cookie: sid=...; HttpOnly; Secure; SameSite=Strict; Path=/`,
          evidence: insecureCookies[0].split(';')[0] + '; ...',
          cvssScore: 5.3,
        });
      }
    }

    if (scanType !== 'Quick Header Audit') {
      const hasSecurityTxt = await checkSecurityTxt(parsed);
      if (!hasSecurityTxt) {
        findings.push({
          title: 'Missing /.well-known/security.txt Disclosure Policy',
          severity: 'Low',
          category: 'Web Misconfiguration',
          description: 'No RFC 9116 security.txt contact policy was found at /.well-known/security.txt.',
          affectedComponent: `${parsed.origin}/.well-known/security.txt`,
          riskExplanation:
            'Security researchers and internal teams lack a standardized, discoverable vulnerability disclosure contact path.',
          recommendedRemediation: 'Publish a signed security.txt file under /.well-known/security.txt.',
          remediationSnippet: `Contact: mailto:security@organization.local\nExpires: 2027-12-31T23:59:59.000Z`,
          evidence: 'GET /.well-known/security.txt returned non-2xx',
          cvssScore: 2.1,
        });
      }
    }
  }

  // 2. SSL / TLS Inspection
  let tlsStatus: ServerScanResult['checkSummary']['tlsStatus'] = 'Not Applicable';
  let tlsProtocol: string | undefined;

  if (parsed.protocol === 'http:') {
    tlsStatus = 'Unencrypted HTTP';
    findings.push({
      title: 'Unencrypted Plaintext HTTP Transport Active',
      severity: 'High',
      category: 'SSL / TLS',
      description: `Target ${parsed.origin} serves traffic over unencrypted HTTP without TLS transport protection.`,
      affectedComponent: `${host}:${port} Transport Layer`,
      riskExplanation:
        'Plaintext HTTP exposes session tokens, headers, and application payloads to local network interception.',
      recommendedRemediation: 'Terminate TLS 1.3 via a reverse proxy or local development certificate and redirect HTTP to HTTPS.',
      remediationSnippet: `return 301 https://$host$request_uri;`,
      evidence: `Protocol: http:// on port ${port}`,
      cvssScore: 7.4,
    });
    logs.push({
      timestamp: nowTime(),
      level: 'FINDING',
      message: `[HIGH] Unencrypted HTTP transport detected on ${parsed.origin}`,
    });
  } else {
    logs.push({
      timestamp: nowTime(),
      level: 'CHECK',
      message: `Inspecting TLS handshake & certificate metadata on ${host}:${port}...`,
    });
    const tlsInfo = await inspectTls(host, port);
    if (tlsInfo.ok) {
      tlsProtocol = tlsInfo.protocol;
      const isLegacy = tlsInfo.protocol === 'TLSv1' || tlsInfo.protocol === 'TLSv1.1';
      if (isLegacy) {
        tlsStatus = 'Warning';
        findings.push({
          title: `Deprecated TLS Protocol Negotiated (${tlsInfo.protocol})`,
          severity: 'Critical',
          category: 'SSL / TLS',
          description: `Endpoint negotiated legacy protocol ${tlsInfo.protocol} with cipher ${tlsInfo.cipher ?? 'unknown'}.`,
          affectedComponent: `${host}:${port} TLS Listener`,
          riskExplanation:
            'TLS 1.0 and 1.1 contain cryptographic weaknesses and fail modern compliance baselines.',
          recommendedRemediation: 'Disable TLS 1.0/1.1 and enforce TLS 1.2 and TLS 1.3 only.',
          remediationSnippet: `ssl_protocols TLSv1.2 TLSv1.3;`,
          evidence: `Negotiated: ${tlsInfo.protocol} (${tlsInfo.cipher ?? 'n/a'})`,
          cvssScore: 9.1,
        });
      } else if (!tlsInfo.authorized) {
        tlsStatus = 'Warning';
        findings.push({
          title: 'Untrusted or Self-Signed TLS Certificate Chain',
          severity: 'Medium',
          category: 'SSL / TLS',
          description: `TLS handshake succeeded (${tlsInfo.protocol}), but certificate validation reported: ${tlsInfo.authorizationError ?? 'self-signed/untrusted root'}.`,
          affectedComponent: `${host}:${port} X.509 Certificate`,
          riskExplanation:
            'Clients without custom CA trust stores will display security warnings or reject encrypted connections.',
          recommendedRemediation: 'Provision a certificate signed by an internal trusted CA or ACME provider.',
          evidence: `Issuer: ${tlsInfo.issuer ?? 'Unknown'} | Error: ${tlsInfo.authorizationError ?? 'UNTRUSTED'}`,
          cvssScore: 5.0,
        });
      } else {
        tlsStatus = 'Secure';
        logs.push({
          timestamp: nowTime(),
          level: 'OK',
          message: `TLS verified: ${tlsInfo.protocol} (${tlsInfo.cipher ?? 'AEAD'})`,
        });
      }
    }
  }

  // 3. Safe Local Lab Port Availability Check
  const candidatePorts =
    scanType === 'Deep Lab Assessment'
      ? Array.from(new Set([port, 80, 443, 3000, 5173, 8000, 8080, 8443]))
      : Array.from(new Set([port, 3000, 5173, 8080]));

  logs.push({
    timestamp: nowTime(),
    level: 'CHECK',
    message: `Checking local lab service port availability (${candidatePorts.join(', ')})...`,
  });

  const portResults = await Promise.all(
    candidatePorts.map(async (p) => ({ port: p, open: await checkTcpPort(host, p) }))
  );
  const openLabPorts = portResults.filter((r) => r.open).map((r) => r.port);

  logs.push({
    timestamp: nowTime(),
    level: 'INFO',
    message:
      openLabPorts.length > 0
        ? `Open local lab ports observed: ${openLabPorts.join(', ')}`
        : 'No additional open lab ports detected in curated probe list.',
  });

  const nonTargetOpenPorts = openLabPorts.filter((p) => p !== port);
  if (scanType === 'Deep Lab Assessment' && nonTargetOpenPorts.length > 0) {
    findings.push({
      title: 'Additional Local Lab Service Ports Exposed',
      severity: 'Low',
      category: 'Lab Port Exposure',
      description: `Adjacent service ports (${nonTargetOpenPorts.join(', ')}) accepted TCP connections on ${host}.`,
      affectedComponent: `${host} Network Interface`,
      riskExplanation:
        'Unmonitored local development or staging services running alongside the primary target increase the local attack surface.',
      recommendedRemediation:
        'Bind non-essential lab services strictly to loopback or disable unused listeners prior to staging promotion.',
      evidence: `Open TCP ports detected: ${openLabPorts.join(', ')}`,
      cvssScore: 3.0,
    });
  }

  // Compute posture score (0-100)
  const penalty = findings.reduce((acc, f) => {
    if (f.severity === 'Critical') return acc + 24;
    if (f.severity === 'High') return acc + 14;
    if (f.severity === 'Medium') return acc + 7;
    return acc + 3;
  }, 0);
  const postureScore = Math.max(18, Math.min(99, 100 - penalty));

  const durationMs = Math.max(420, Date.now() - startedAt);
  logs.push({
    timestamp: nowTime(),
    level: 'OK',
    message: `Assessment finalized in ${durationMs}ms. Posture score: ${postureScore}/100 (${findings.length} findings).`,
  });

  return {
    reachable: httpRes.reachable,
    target: parsed.origin,
    scanType,
    durationMs,
    statusCode: httpRes.statusCode,
    findings,
    checkSummary: {
      headersChecked,
      headersPassed,
      tlsStatus,
      tlsProtocol,
      openLabPorts,
      softwareDetected: softwareDetected.length > 0 ? softwareDetected : ['Standard HTTP Runtime'],
      postureScore,
    },
    logs,
  };
}
