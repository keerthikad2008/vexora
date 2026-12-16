import { ScanRecord, VexoraSettings, VulnerabilityFinding } from '../types/vexora';

export interface LabPreset {
  label: string;
  target: string;
  environmentType: 'Localhost' | 'Authorized Lab' | 'Demo Sandbox';
  description: string;
  recommendedScan: 'Quick Header Audit' | 'Standard Web Posture' | 'Deep Lab Assessment' | 'Demo Simulation';
}

function getLocalDefaultOrigin(): string {
  if (typeof window !== 'undefined') {
    const h = window.location.hostname.toLowerCase();
    if (h === 'localhost' || h === '127.0.0.1' || h === '::1') {
      return window.location.origin;
    }
  }
  return 'http://localhost:5173';
}

export const AUTHORIZED_LAB_PRESETS: LabPreset[] = [
  {
    label: 'VEXORA Local Instance',
    target: getLocalDefaultOrigin(),
    environmentType: 'Localhost',
    description: 'Live non-invasive header, transport & port posture check against this running dev server.',
    recommendedScan: 'Standard Web Posture',
  },
  {
    label: 'Local API Gateway (8080)',
    target: 'http://127.0.0.1:8080',
    environmentType: 'Localhost',
    description: 'Assess local backend REST/GraphQL service headers, CORS policy, and open dev ports.',
    recommendedScan: 'Deep Lab Assessment',
  },
  {
    label: 'Staging Web Cluster (.local)',
    target: 'https://staging-web.vexora.local',
    environmentType: 'Authorized Lab',
    description: 'Internal staging lab node for TLS cipher verification and security header baselines.',
    recommendedScan: 'Deep Lab Assessment',
  },
  {
    label: 'Interactive Demo Sandbox',
    target: 'https://demo-sandbox.vexora.lab',
    environmentType: 'Demo Sandbox',
    description: 'Realistic non-invasive sample posture assessment showcasing full severity findings.',
    recommendedScan: 'Demo Simulation',
  },
];

export const DEFAULT_SETTINGS: VexoraSettings = {
  profile: {
    fullName: 'Elena Vance',
    role: 'Lead Security Architect',
    organization: 'VEXORA Cyber Operations Lab',
    email: 'elena.vance@vexora.sec',
    clearanceLevel: 'Tier-3 Posture Analyst',
  },
  theme: {
    surfaceStyle: 'midnight-navy',
    glowIntensity: 'balanced',
    animatedBackground: true,
    compactTables: false,
  },
  notifications: {
    scanCompletionToast: true,
    criticalAlertToast: true,
    weeklyPostureSummary: true,
    radarPulseCue: true,
  },
};

export const INITIAL_SCANS: ScanRecord[] = [
  {
    id: 'VX-2026-0148',
    target: 'https://portal-staging.vexora.local',
    environmentType: 'Authorized Lab',
    scanDate: '2026-12-15T14:22:00.000Z',
    durationMs: 3840,
    scanType: 'Deep Lab Assessment',
    status: 'Completed',
    findingsCount: { critical: 1, high: 2, medium: 2, low: 1, total: 6 },
    checkSummary: {
      headersChecked: 6,
      headersPassed: 3,
      tlsStatus: 'Warning',
      tlsProtocol: 'TLSv1.2',
      openLabPorts: [443, 8080],
      softwareDetected: ['nginx/1.18.0', 'Node.js Express'],
      postureScore: 64,
    },
    engineMode: 'Live Local Engine',
    logs: [
      { id: 'l1', timestamp: '14:22:00', level: 'INFO', message: 'Target verified within authorized .local lab boundary.' },
      { id: 'l2', timestamp: '14:22:01', level: 'CHECK', message: 'Inspecting HTTP response security headers on https://portal-staging.vexora.local' },
      { id: 'l3', timestamp: '14:22:02', level: 'FINDING', message: '[CRITICAL] Legacy TLS 1.1 fallback cipher suite enabled on edge listener.' },
      { id: 'l4', timestamp: '14:22:03', level: 'FINDING', message: '[HIGH] Missing Content-Security-Policy and HSTS preload directive.' },
      { id: 'l5', timestamp: '14:22:04', level: 'OK', message: 'Deep Lab Assessment completed cleanly in 3840ms.' },
    ],
  },
  {
    id: 'VX-2026-0147',
    target: 'http://localhost:8080',
    environmentType: 'Localhost',
    scanDate: '2026-12-13T09:45:00.000Z',
    durationMs: 2150,
    scanType: 'Standard Web Posture',
    status: 'Completed',
    findingsCount: { critical: 0, high: 2, medium: 1, low: 1, total: 4 },
    checkSummary: {
      headersChecked: 5,
      headersPassed: 2,
      tlsStatus: 'Unencrypted HTTP',
      openLabPorts: [8080, 5173],
      softwareDetected: ['Express 4.17.1'],
      postureScore: 71,
    },
    engineMode: 'Live Local Engine',
    logs: [
      { id: 'l21', timestamp: '09:45:00', level: 'INFO', message: 'Localhost loopback authorization confirmed.' },
      { id: 'l22', timestamp: '09:45:01', level: 'FINDING', message: '[HIGH] Plaintext HTTP transport active on local gateway.' },
      { id: 'l23', timestamp: '09:45:02', level: 'OK', message: 'Standard Web Posture completed in 2150ms.' },
    ],
  },
  {
    id: 'VX-2026-0146',
    target: 'https://auth-lab.vexora.local',
    environmentType: 'Authorized Lab',
    scanDate: '2026-12-10T18:10:00.000Z',
    durationMs: 4120,
    scanType: 'Deep Lab Assessment',
    status: 'Completed',
    findingsCount: { critical: 1, high: 0, medium: 1, low: 1, total: 3 },
    checkSummary: {
      headersChecked: 6,
      headersPassed: 5,
      tlsStatus: 'Secure',
      tlsProtocol: 'TLSv1.3',
      openLabPorts: [443],
      softwareDetected: ['Envoy/1.28'],
      postureScore: 86,
    },
    engineMode: 'Live Local Engine',
    logs: [
      { id: 'l31', timestamp: '18:10:00', level: 'OK', message: 'TLS 1.3 AEAD handshake validated.' },
      { id: 'l32', timestamp: '18:10:02', level: 'FINDING', message: '[CRITICAL] Session cookie issued without SameSite & HttpOnly hardening.' },
      { id: 'l33', timestamp: '18:10:04', level: 'OK', message: 'Assessment completed cleanly.' },
    ],
  },
  {
    id: 'VX-2026-0145',
    target: 'http://127.0.0.1:3000',
    environmentType: 'Localhost',
    scanDate: '2026-12-06T11:30:00.000Z',
    durationMs: 1620,
    scanType: 'Quick Header Audit',
    status: 'Completed',
    findingsCount: { critical: 0, high: 0, medium: 1, low: 1, total: 2 },
    checkSummary: {
      headersChecked: 5,
      headersPassed: 4,
      tlsStatus: 'Not Applicable',
      openLabPorts: [3000],
      softwareDetected: ['Vite/6.1'],
      postureScore: 88,
    },
    engineMode: 'Live Local Engine',
    logs: [
      { id: 'l41', timestamp: '11:30:00', level: 'OK', message: 'Quick Header Audit completed with 2 minor observations.' },
    ],
  },
  {
    id: 'VX-2026-0144',
    target: 'https://demo-sandbox.vexora.lab',
    environmentType: 'Demo Sandbox',
    scanDate: '2026-12-02T16:05:00.000Z',
    durationMs: 3290,
    scanType: 'Demo Simulation',
    status: 'Demo',
    findingsCount: { critical: 0, high: 1, medium: 1, low: 0, total: 2 },
    checkSummary: {
      headersChecked: 6,
      headersPassed: 4,
      tlsStatus: 'Secure',
      tlsProtocol: 'TLSv1.3',
      openLabPorts: [443],
      softwareDetected: ['Caddy/2.8'],
      postureScore: 91,
    },
    engineMode: 'Demo Simulation',
    logs: [
      { id: 'l51', timestamp: '16:05:00', level: 'INFO', message: 'Demo Sandbox baseline audit executed.' },
    ],
  },
  {
    id: 'VX-2026-0143',
    target: 'http://192.168.10.24:8000',
    environmentType: 'Authorized Lab',
    scanDate: '2026-11-27T08:15:00.000Z',
    durationMs: 980,
    scanType: 'Standard Web Posture',
    status: 'Cancelled',
    findingsCount: { critical: 0, high: 0, medium: 0, low: 0, total: 0 },
    checkSummary: {
      headersChecked: 2,
      headersPassed: 2,
      tlsStatus: 'Not Applicable',
      openLabPorts: [8000],
      softwareDetected: [],
      postureScore: 95,
    },
    engineMode: 'Live Local Engine',
    logs: [
      { id: 'l61', timestamp: '08:15:01', level: 'WARN', message: 'Scan cancelled by security analyst prior to port verification.' },
    ],
  },
];

export const INITIAL_FINDINGS: VulnerabilityFinding[] = [
  {
    id: 'VULN-901',
    scanId: 'VX-2026-0148',
    target: 'https://portal-staging.vexora.local',
    title: 'Deprecated TLS 1.1 Protocol & Weak CBC Cipher Enabled',
    severity: 'Critical',
    category: 'SSL / TLS',
    description:
      'The staging edge listener negotiates legacy TLS 1.1 alongside CBC-mode ciphers when requested by compatibility clients.',
    affectedComponent: 'portal-staging.vexora.local:443 (Edge TLS Terminator)',
    detectionDate: '2026-12-15T14:22:02.000Z',
    riskExplanation:
      'TLS 1.1 is formally deprecated under RFC 8996 and vulnerable to downgrade and padding-oracle classes of attacks, violating modern enterprise security baselines.',
    recommendedRemediation:
      'Disable TLS 1.0 and TLS 1.1 on the reverse proxy and enforce TLS 1.2+ with AEAD cipher suites (AES-GCM / ChaCha20-Poly1305).',
    remediationSnippet: `ssl_protocols TLSv1.2 TLSv1.3;\nssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;`,
    evidence: 'TLS Handshake Probe -> Supported: TLSv1.1 (TLS_RSA_WITH_AES_128_CBC_SHA)',
    status: 'Open',
    cvssScore: 9.1,
  },
  {
    id: 'VULN-902',
    scanId: 'VX-2026-0148',
    target: 'https://portal-staging.vexora.local',
    title: 'Missing Content-Security-Policy (CSP) Header',
    severity: 'High',
    category: 'HTTP Headers',
    description:
      'Responses from the staging web application omit the Content-Security-Policy header, leaving script and object sources unrestricted.',
    affectedComponent: 'HTTP Response Pipeline (/)',
    detectionDate: '2026-12-15T14:22:02.000Z',
    riskExplanation:
      'Without a strict CSP, any injection flaw or untrusted third-party bundle can execute arbitrary JavaScript in the user session context.',
    recommendedRemediation:
      'Enforce a restrictive Content-Security-Policy using nonces or strict origin allowlists and disable object-src.',
    remediationSnippet: `add_header Content-Security-Policy "default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none';" always;`,
    evidence: 'GET / -> Header "content-security-policy" absent',
    status: 'In Review',
    cvssScore: 7.4,
  },
  {
    id: 'VULN-903',
    scanId: 'VX-2026-0148',
    target: 'https://portal-staging.vexora.local',
    title: 'Missing Strict-Transport-Security (HSTS) Header',
    severity: 'High',
    category: 'HTTP Headers',
    description:
      'HTTPS responses do not instruct user agents to enforce strict HTTPS transport for subsequent connections.',
    affectedComponent: 'portal-staging.vexora.local HTTPS Gateway',
    detectionDate: '2026-12-15T14:22:03.000Z',
    riskExplanation:
      'Clients navigating via plain hostname or bookmarked HTTP links remain susceptible to initial-request SSL stripping.',
    recommendedRemediation:
      'Configure Strict-Transport-Security with at least a 12-month max-age and includeSubDomains.',
    remediationSnippet: `add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;`,
    evidence: 'GET / -> Header "strict-transport-security" absent',
    status: 'Open',
    cvssScore: 7.1,
  },
  {
    id: 'VULN-904',
    scanId: 'VX-2026-0148',
    target: 'https://portal-staging.vexora.local',
    title: 'Outdated Nginx Server Banner Version Exposed (1.18.0)',
    severity: 'Medium',
    category: 'Software Versions',
    description:
      'The Server response header advertises nginx/1.18.0, indicating an older branch and exposing exact patch-level metadata.',
    affectedComponent: 'Reverse Proxy Layer (nginx/1.18.0)',
    detectionDate: '2026-12-15T14:22:03.000Z',
    riskExplanation:
      'Outdated web server builds may carry unpatched memory/HTTP2 advisories, while verbose banners accelerate automated fingerprinting.',
    recommendedRemediation:
      'Upgrade Nginx to the current mainline/stable LTS release and disable server_tokens.',
    remediationSnippet: `server_tokens off;`,
    evidence: 'Server: nginx/1.18.0 (Ubuntu)',
    status: 'Mitigated',
    cvssScore: 5.3,
  },
  {
    id: 'VULN-905',
    scanId: 'VX-2026-0148',
    target: 'https://portal-staging.vexora.local',
    title: 'Secondary Lab Management Port 8080 Reachable',
    severity: 'Medium',
    category: 'Lab Port Exposure',
    description:
      'Port 8080 responded to non-invasive TCP availability verification alongside primary HTTPS port 443.',
    affectedComponent: 'portal-staging.vexora.local:8080',
    detectionDate: '2026-12-15T14:22:04.000Z',
    riskExplanation:
      'Internal admin or upstream service ports exposed on shared interfaces may bypass edge TLS termination and WAF policies.',
    recommendedRemediation:
      'Bind upstream service to 127.0.0.1 loopback only and restrict external access via host firewall.',
    remediationSnippet: `listen 127.0.0.1:8080;`,
    evidence: 'TCP Connect Check -> 8080 OPEN (2ms RTT)',
    status: 'Open',
    cvssScore: 4.8,
  },
  {
    id: 'VULN-906',
    scanId: 'VX-2026-0148',
    target: 'https://portal-staging.vexora.local',
    title: 'Missing Referrer-Policy Header',
    severity: 'Low',
    category: 'HTTP Headers',
    description: 'Outbound navigation responses lack an explicit Referrer-Policy directive.',
    affectedComponent: 'HTTP Response Pipeline',
    detectionDate: '2026-12-15T14:22:04.000Z',
    riskExplanation:
      'Default browser referrer behavior can expose internal route structures to third-party destinations.',
    recommendedRemediation: 'Add Referrer-Policy: strict-origin-when-cross-origin.',
    remediationSnippet: `Referrer-Policy: strict-origin-when-cross-origin`,
    evidence: 'GET / -> Header "referrer-policy" absent',
    status: 'Resolved',
    cvssScore: 3.1,
  },
  {
    id: 'VULN-894',
    scanId: 'VX-2026-0147',
    target: 'http://localhost:8080',
    title: 'Unencrypted Plaintext HTTP Transport Active',
    severity: 'High',
    category: 'SSL / TLS',
    description:
      'Local API gateway accepts and serves traffic exclusively over unencrypted HTTP on port 8080.',
    affectedComponent: 'localhost:8080 Transport Layer',
    detectionDate: '2026-12-13T09:45:01.000Z',
    riskExplanation:
      'Unencrypted endpoints prevent testing HSTS, Secure cookies, and TLS behavior before deployment to staging.',
    recommendedRemediation:
      'Configure local TLS termination (e.g., mkcert or Caddy local HTTPS) for parity with production.',
    remediationSnippet: `mkcert localhost 127.0.0.1 ::1`,
    evidence: 'Protocol: http://localhost:8080',
    status: 'Open',
    cvssScore: 7.4,
  },
  {
    id: 'VULN-895',
    scanId: 'VX-2026-0147',
    target: 'http://localhost:8080',
    title: 'Permissive Wildcard CORS Policy with Credentials Flag',
    severity: 'High',
    category: 'Web Misconfiguration',
    description:
      'API gateway reflects broad cross-origin access headers without restricting trusted origin allowlists.',
    affectedComponent: 'CORS Middleware (Express 4.17.1)',
    detectionDate: '2026-12-13T09:45:01.000Z',
    riskExplanation:
      'Overly permissive CORS policies allow untrusted browser tabs to query local or staging APIs.',
    recommendedRemediation: 'Replace wildcard origin matching with an explicit origin allowlist.',
    remediationSnippet: `cors({ origin: ['http://localhost:5173'], credentials: true })`,
    evidence: 'Access-Control-Allow-Origin: *',
    status: 'In Review',
    cvssScore: 7.5,
  },
  {
    id: 'VULN-896',
    scanId: 'VX-2026-0147',
    target: 'http://localhost:8080',
    title: 'X-Powered-By Express Version Fingerprint Exposed',
    severity: 'Medium',
    category: 'Software Versions',
    description: 'Responses include "X-Powered-By: Express", revealing the backend framework stack.',
    affectedComponent: 'Express Application Middleware',
    detectionDate: '2026-12-13T09:45:02.000Z',
    riskExplanation:
      'Technology banners assist automated reconnaissance tools in profiling framework-specific defaults.',
    recommendedRemediation: 'Disable the X-Powered-By header globally using helmet() or app.disable().',
    remediationSnippet: `app.disable('x-powered-by');`,
    evidence: 'X-Powered-By: Express',
    status: 'Resolved',
    cvssScore: 4.3,
  },
  {
    id: 'VULN-897',
    scanId: 'VX-2026-0147',
    target: 'http://localhost:8080',
    title: 'Missing X-Content-Type-Options: nosniff Header',
    severity: 'Low',
    category: 'HTTP Headers',
    description: 'Static and API responses do not include X-Content-Type-Options: nosniff.',
    affectedComponent: 'localhost:8080 Response Headers',
    detectionDate: '2026-12-13T09:45:02.000Z',
    riskExplanation: 'Browsers could attempt MIME-type sniffing on untyped response bodies.',
    recommendedRemediation: 'Enable X-Content-Type-Options: nosniff across all routes.',
    remediationSnippet: `X-Content-Type-Options: nosniff`,
    evidence: 'Header "x-content-type-options" absent',
    status: 'Resolved',
    cvssScore: 3.7,
  },
  {
    id: 'VULN-882',
    scanId: 'VX-2026-0146',
    target: 'https://auth-lab.vexora.local',
    title: 'Session Cookie Missing HttpOnly and SameSite=Strict Flags',
    severity: 'Critical',
    category: 'Web Misconfiguration',
    description:
      'Authentication lab session token cookie is issued without HttpOnly or SameSite protection attributes.',
    affectedComponent: 'auth-lab.vexora.local /session',
    detectionDate: '2026-12-10T18:10:02.000Z',
    riskExplanation:
      'Session cookies readable by JavaScript or sent on cross-site requests drastically heighten session hijacking and CSRF risk.',
    recommendedRemediation:
      'Set HttpOnly, Secure, and SameSite=Strict on all session and refresh cookies.',
    remediationSnippet: `Set-Cookie: vx_session=...; Path=/; HttpOnly; Secure; SameSite=Strict`,
    evidence: 'Set-Cookie: vx_session=lab_9821; Path=/',
    status: 'Resolved',
    cvssScore: 8.8,
  },
  {
    id: 'VULN-883',
    scanId: 'VX-2026-0146',
    target: 'https://auth-lab.vexora.local',
    title: 'Missing X-Frame-Options Clickjacking Protection',
    severity: 'Medium',
    category: 'HTTP Headers',
    description: 'Authentication UI lacks X-Frame-Options: DENY or CSP frame-ancestors.',
    affectedComponent: 'auth-lab.vexora.local Login View',
    detectionDate: '2026-12-10T18:10:03.000Z',
    riskExplanation: 'Allows framing of sensitive authentication forms in external pages.',
    recommendedRemediation: 'Enforce X-Frame-Options: DENY and CSP frame-ancestors none.',
    remediationSnippet: `X-Frame-Options: DENY`,
    evidence: 'Header "x-frame-options" absent',
    status: 'Resolved',
    cvssScore: 5.4,
  },
  {
    id: 'VULN-871',
    scanId: 'VX-2026-0145',
    target: 'http://127.0.0.1:3000',
    title: 'Missing Permissions-Policy Feature Header',
    severity: 'Low',
    category: 'HTTP Headers',
    description: 'Development server responses do not restrict browser feature permissions.',
    affectedComponent: '127.0.0.1:3000 Dev Server',
    detectionDate: '2026-12-06T11:30:01.000Z',
    riskExplanation: 'Unused hardware and sensor browser APIs remain enabled by default.',
    recommendedRemediation: 'Add a baseline Permissions-Policy header in reverse proxy config.',
    remediationSnippet: `Permissions-Policy: camera=(), microphone=(), geolocation=()`,
    evidence: 'Header "permissions-policy" absent',
    status: 'Resolved',
    cvssScore: 2.9,
  },
];
