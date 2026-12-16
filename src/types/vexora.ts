export type NavPage =
  | 'overview'
  | 'scanner'
  | 'history'
  | 'vulnerabilities'
  | 'analytics'
  | 'reports'
  | 'settings';

export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';

export type FindingStatus = 'Open' | 'In Review' | 'Mitigated' | 'Resolved';

export type ScanType =
  | 'Quick Header Audit'
  | 'Standard Web Posture'
  | 'Deep Lab Assessment'
  | 'Demo Simulation';

export type ScanStatus = 'Completed' | 'Cancelled' | 'Demo' | 'Running';

export type CheckCategory =
  | 'HTTP Headers'
  | 'SSL / TLS'
  | 'Software Versions'
  | 'Web Misconfiguration'
  | 'Lab Port Exposure';

export interface VulnerabilityFinding {
  id: string;
  scanId: string;
  target: string;
  title: string;
  severity: Severity;
  category: CheckCategory;
  description: string;
  affectedComponent: string;
  detectionDate: string; // ISO string
  riskExplanation: string;
  recommendedRemediation: string;
  remediationSnippet?: string;
  evidence?: string;
  status: FindingStatus;
  cvssScore?: number;
}

export interface ScanLogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'CHECK' | 'WARN' | 'FINDING' | 'OK';
  message: string;
}

export interface ScanCheckSummary {
  headersChecked: number;
  headersPassed: number;
  tlsStatus: 'Secure' | 'Warning' | 'Not Applicable' | 'Unencrypted HTTP';
  tlsProtocol?: string;
  openLabPorts: number[];
  softwareDetected: string[];
  postureScore: number; // 0-100
}

export interface ScanRecord {
  id: string;
  target: string;
  environmentType: 'Localhost' | 'Authorized Lab' | 'Demo Sandbox';
  scanDate: string; // ISO string
  durationMs: number;
  scanType: ScanType;
  status: ScanStatus;
  findingsCount: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    total: number;
  };
  checkSummary: ScanCheckSummary;
  logs: ScanLogEntry[];
  engineMode: 'Live Local Engine' | 'Demo Simulation';
}

export interface UserProfileSettings {
  fullName: string;
  role: string;
  organization: string;
  email: string;
  clearanceLevel: string;
}

export interface ThemePreferences {
  surfaceStyle: 'midnight-navy' | 'deep-obsidian';
  glowIntensity: 'subtle' | 'balanced' | 'electric';
  animatedBackground: boolean;
  compactTables: boolean;
}

export interface NotificationSettings {
  scanCompletionToast: boolean;
  criticalAlertToast: boolean;
  weeklyPostureSummary: boolean;
  radarPulseCue: boolean;
}

export interface VexoraSettings {
  profile: UserProfileSettings;
  theme: ThemePreferences;
  notifications: NotificationSettings;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'critical';
}
