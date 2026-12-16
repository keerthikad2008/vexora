import {
  ScanLogEntry,
  ScanRecord,
  ScanType,
  Severity,
  VulnerabilityFinding,
} from '../types/vexora';

export interface ScanValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  environmentType?: 'Localhost' | 'Authorized Lab' | 'Demo Sandbox';
  error?: string;
}

export function validateAuthorizedTarget(
  rawInput: string,
  isDemoMode: boolean
): ScanValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a target URL to assess.' };
  }

  if (isDemoMode) {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return {
      valid: true,
      normalizedUrl: normalized,
      environmentType: 'Demo Sandbox',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'Enter a valid URL including protocol (e.g., http://localhost:5173 or https://lab.local).',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      error: 'Only http:// and https:// targets are supported for non-invasive checks.',
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const isLocalhost = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  const isPrivateDomain =
    host.endsWith('.local') || host.endsWith('.localhost') || host.endsWith('.internal') || host.endsWith('.lab');

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  let isRfc1918 = false;
  if (ipv4Match) {
    const [a, b] = ipv4Match.slice(1).map(Number);
    if (a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) {
      isRfc1918 = true;
    }
  }

  if (!isLocalhost && !isPrivateDomain && !isRfc1918) {
    return {
      valid: false,
      error:
        'Scope Guardrail: Live scanning is restricted to localhost, RFC1918 private IPs, or .local/.lab environments. Enable Demo Scan Mode to explore sample assessments safely.',
    };
  }

  return {
    valid: true,
    normalizedUrl: parsed.origin,
    environmentType: isLocalhost ? 'Localhost' : 'Authorized Lab',
  };
}

function nowTime(): string {
  return new Date().toISOString().split('T')[1].slice(0, 8);
}

export function generateScanId(): string {
  const num = Math.floor(150 + Math.random() * 840);
  return `VX-2026-0${num}`;
}

export function buildDemoFindings(scanId: string, target: string): VulnerabilityFinding[] {
  const iso = new Date().toISOString();
  return [
    {
      id: `VULN-${Math.floor(1000 + Math.random() * 8999)}`,
      scanId,
      target,
      title: 'Missing Content-Security-Policy (CSP) Script Restriction',
      severity: 'High',
      category: 'HTTP Headers',
      description: `Demo target ${target} serves HTML responses without a restrictive Content-Security-Policy directive.`,
      affectedComponent: `${target} HTTP Edge Gateway`,
      detectionDate: iso,
      riskExplanation:
        'Absent CSP directives allow inline scripts and unrestricted third-party script execution if an injection vector exists.',
      recommendedRemediation:
        'Deploy a nonce-based or strict self-origin Content-Security-Policy header.',
      remediationSnippet: `Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none';`,
      evidence: `GET / -> Header "content-security-policy" missing`,
      status: 'Open',
      cvssScore: 7.4,
    },
    {
      id: `VULN-${Math.floor(1000 + Math.random() * 8999)}`,
      scanId,
      target,
      title: 'TLS 1.1 Legacy Cipher Compatibility Enabled',
      severity: 'Critical',
      category: 'SSL / TLS',
      description: 'Simulated TLS handshake accepted a deprecated TLSv1.1 fallback negotiation.',
      affectedComponent: `${target} TLS Listener (Port 443)`,
      detectionDate: iso,
      riskExplanation:
        'Deprecated TLS protocols expose sessions to cryptographic downgrade vulnerabilities.',
      recommendedRemediation: 'Restrict TLS protocol support strictly to TLS 1.2 and TLS 1.3.',
      remediationSnippet: `ssl_protocols TLSv1.2 TLSv1.3;`,
      evidence: `TLS Probe -> Negotiated TLSv1.1 fallback`,
      status: 'Open',
      cvssScore: 9.0,
    },
    {
      id: `VULN-${Math.floor(1000 + Math.random() * 8999)}`,
      scanId,
      target,
      title: 'Framework Version Header Exposure (Express 4.18.2)',
      severity: 'Medium',
      category: 'Software Versions',
      description: 'Response includes verbose X-Powered-By header identifying runtime middleware.',
      affectedComponent: 'API Middleware Stack',
      detectionDate: iso,
      riskExplanation:
        'Verbose technology banners aid automated reconnaissance and targeted version lookup.',
      recommendedRemediation: 'Disable X-Powered-By and strip server version tokens.',
      remediationSnippet: `app.disable('x-powered-by');`,
      evidence: `X-Powered-By: Express`,
      status: 'Open',
      cvssScore: 4.3,
    },
    {
      id: `VULN-${Math.floor(1000 + Math.random() * 8999)}`,
      scanId,
      target,
      title: 'Missing Permissions-Policy & Referrer-Policy Headers',
      severity: 'Low',
      category: 'HTTP Headers',
      description: 'Browser feature isolation and outbound referrer headers are omitted.',
      affectedComponent: `${target} Static Asset Server`,
      detectionDate: iso,
      riskExplanation:
        'Leaves browser feature permissions and referrer leakage governed by permissive defaults.',
      recommendedRemediation: 'Add baseline Referrer-Policy and Permissions-Policy headers.',
      remediationSnippet: `Referrer-Policy: strict-origin-when-cross-origin\nPermissions-Policy: camera=(), microphone=()`,
      evidence: `GET / -> Headers absent`,
      status: 'Open',
      cvssScore: 3.1,
    },
  ];
}

export interface LiveScanCallbacks {
  onProgress: (percent: number, phase: string) => void;
  onLog: (entry: ScanLogEntry) => void;
  signal: AbortSignal;
}

function sleepAbortable(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Scan aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Scan aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export function countSeverities(findings: VulnerabilityFinding[]) {
  const counts = { critical: 0, high: 0, medium: 0, low: 0, total: findings.length };
  for (const f of findings) {
    if (f.severity === 'Critical') counts.critical++;
    else if (f.severity === 'High') counts.high++;
    else if (f.severity === 'Medium') counts.medium++;
    else counts.low++;
  }
  return counts;
}

export function severityRank(sev: Severity): number {
  switch (sev) {
    case 'Critical':
      return 4;
    case 'High':
      return 3;
    case 'Medium':
      return 2;
    case 'Low':
      return 1;
  }
}

export async function executeVexoraScan(
  options: {
    target: string;
    environmentType: 'Localhost' | 'Authorized Lab' | 'Demo Sandbox';
    scanType: ScanType;
    isDemoMode: boolean;
    authorized: boolean;
  },
  callbacks: LiveScanCallbacks
): Promise<{ scan: ScanRecord; findings: VulnerabilityFinding[] }> {
  const scanId = generateScanId();
  const collectedLogs: ScanLogEntry[] = [];

  const pushLog = (level: ScanLogEntry['level'], message: string) => {
    const entry: ScanLogEntry = {
      id: `${scanId}-${collectedLogs.length + 1}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: nowTime(),
      level,
      message,
    };
    collectedLogs.push(entry);
    callbacks.onLog(entry);
  };

  callbacks.onProgress(8, 'Verifying authorization boundary & target syntax...');
  pushLog('INFO', `Session ${scanId} initialized for ${options.target} (${options.scanType})`);
  await sleepAbortable(420, callbacks.signal);

  callbacks.onProgress(24, 'Inspecting HTTP security headers & cookie posture...');
  pushLog('CHECK', 'Auditing CSP, HSTS, X-Frame-Options, X-Content-Type-Options, and Referrer-Policy...');
  await sleepAbortable(550, callbacks.signal);

  const isHostedCloud =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1' &&
    window.location.hostname !== '::1';

  const runCloudOrDemoSimulation = async (reason: string) => {
    pushLog('INFO', reason);
    callbacks.onProgress(54, 'Evaluating SSL/TLS protocol & cipher posture...');
    await sleepAbortable(550, callbacks.signal);
    callbacks.onProgress(78, 'Inspecting headers, version banners & lab port posture...');
    await sleepAbortable(550, callbacks.signal);

    const simFindings = buildDemoFindings(scanId, options.target);
    for (const f of simFindings) {
      pushLog('FINDING', `[${f.severity.toUpperCase()}] ${f.title}`);
    }
    callbacks.onProgress(100, 'Assessment complete');
    pushLog('OK', `Demo Posture Simulation finished (${simFindings.length} findings).`);

    return {
      scan: {
        id: scanId,
        target: options.target,
        environmentType: options.isDemoMode ? ('Demo Sandbox' as const) : options.environmentType,
        scanDate: new Date().toISOString(),
        durationMs: 2240,
        scanType: options.scanType,
        status: 'Demo' as const,
        findingsCount: countSeverities(simFindings),
        checkSummary: {
          headersChecked: 6,
          headersPassed: 3,
          tlsStatus: options.target.startsWith('https://')
            ? ('Warning' as const)
            : ('Unencrypted HTTP' as const),
          tlsProtocol: options.target.startsWith('https://') ? 'TLSv1.2' : undefined,
          openLabPorts: [443, 8080],
          softwareDetected: ['Express 4.18.2', 'Edge Proxy'],
          postureScore: 68,
        },
        logs: collectedLogs,
        engineMode: 'Demo Simulation' as const,
      },
      findings: simFindings,
    };
  };

  if (options.isDemoMode || options.scanType === 'Demo Simulation') {
    return runCloudOrDemoSimulation(
      'Demo Simulation mode active — generating realistic non-invasive security posture telemetry...'
    );
  }

  if (isHostedCloud && options.environmentType === 'Localhost') {
    return runCloudOrDemoSimulation(
      'Hosted cloud browser cannot reach your local loopback directly — running safe Demo Posture Simulation (run npm run dev locally for live loopback probing).'
    );
  }

  // Live Local Engine call via Vite /api/scan middleware or Vercel serverless endpoint
  callbacks.onProgress(52, 'Running live non-invasive probes via VEXORA Local Engine...');
  pushLog('CHECK', 'Dispatching safe HTTP, TLS, and local port availability checks...');

  try {
    const response = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: callbacks.signal,
      body: JSON.stringify({
        target: options.target,
        scanType: options.scanType,
        authorized: options.authorized,
      }),
    });

    const contentType = response.headers.get('content-type') || '';
    const isStaticHostFallback =
      response.status === 404 ||
      response.status === 405 ||
      !contentType.includes('application/json');

    if (isStaticHostFallback) {
      return runCloudOrDemoSimulation(
        'Static host detected (local Node middleware offline) — running safe Demo Posture Simulation...'
      );
    }

    if (!response.ok) {
      const errBody = (await response.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || `Scanner engine returned HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      reachable: boolean;
      target: string;
      durationMs: number;
      findings: Array<{
        title: string;
        severity: Severity;
        category: VulnerabilityFinding['category'];
        description: string;
        affectedComponent: string;
        riskExplanation: string;
        recommendedRemediation: string;
        remediationSnippet?: string;
        evidence?: string;
        cvssScore: number;
      }>;
      checkSummary: ScanRecord['checkSummary'];
      logs: Array<{ timestamp: string; level: ScanLogEntry['level']; message: string }>;
    };

    callbacks.onProgress(85, 'Correlating telemetry & calculating posture score...');
    await sleepAbortable(380, callbacks.signal);

    for (const srvLog of data.logs) {
      pushLog(srvLog.level, srvLog.message);
    }

    const nowIso = new Date().toISOString();
    const findings: VulnerabilityFinding[] = data.findings.map((f, idx) => ({
      id: `VULN-${scanId.slice(-4)}-${idx + 1}`,
      scanId,
      target: data.target,
      title: f.title,
      severity: f.severity,
      category: f.category,
      description: f.description,
      affectedComponent: f.affectedComponent,
      detectionDate: nowIso,
      riskExplanation: f.riskExplanation,
      recommendedRemediation: f.recommendedRemediation,
      remediationSnippet: f.remediationSnippet,
      evidence: f.evidence,
      status: 'Open',
      cvssScore: f.cvssScore,
    }));

    callbacks.onProgress(100, 'Assessment complete');

    const scan: ScanRecord = {
      id: scanId,
      target: data.target,
      environmentType: options.environmentType,
      scanDate: nowIso,
      durationMs: data.durationMs,
      scanType: options.scanType,
      status: 'Completed',
      findingsCount: countSeverities(findings),
      checkSummary: data.checkSummary,
      logs: collectedLogs,
      engineMode: 'Live Local Engine',
    };

    return { scan, findings };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    // If static preview has no /api/scan middleware, inform or fallback cleanly only if local engine is unavailable
    const msg = err instanceof Error ? err.message : 'Unable to reach local scanner engine';
    pushLog('WARN', `Live engine notice: ${msg}`);
    throw new Error(msg);
  }
}
