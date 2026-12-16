import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SETTINGS, INITIAL_FINDINGS, INITIAL_SCANS } from '../data/seedData';
import {
  FindingStatus,
  NavPage,
  ScanRecord,
  ToastMessage,
  VexoraSettings,
  VulnerabilityFinding,
} from '../types/vexora';

interface PersistedState {
  scans: ScanRecord[];
  findings: VulnerabilityFinding[];
  settings: VexoraSettings;
}

const STORAGE_KEY = 'vexora_platform_state_v1';

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.scans) && Array.isArray(parsed.findings) && parsed.settings) {
        return {
          scans: parsed.scans,
          findings: parsed.findings,
          settings: {
            profile: { ...DEFAULT_SETTINGS.profile, ...parsed.settings.profile },
            theme: { ...DEFAULT_SETTINGS.theme, ...parsed.settings.theme },
            notifications: { ...DEFAULT_SETTINGS.notifications, ...parsed.settings.notifications },
          },
        };
      }
    }
  } catch {
    // ignore corrupted local storage and restore seed state
  }
  return {
    scans: INITIAL_SCANS,
    findings: INITIAL_FINDINGS,
    settings: DEFAULT_SETTINGS,
  };
}

interface VexoraContextValue {
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  scans: ScanRecord[];
  findings: VulnerabilityFinding[];
  settings: VexoraSettings;
  focusedScanId: string | null;
  setFocusedScanId: (scanId: string | null) => void;
  addScanResult: (scan: ScanRecord, newFindings: VulnerabilityFinding[]) => void;
  deleteScan: (scanId: string) => void;
  updateFindingStatus: (findingId: string, status: FindingStatus) => void;
  updateSettings: (updater: (prev: VexoraSettings) => VexoraSettings) => void;
  resetDemoData: () => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  navigateToScanFindings: (scanId: string) => void;
}

const VexoraContext = createContext<VexoraContextValue | undefined>(undefined);

export const VexoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [scans, setScans] = useState<ScanRecord[]>(initial.scans);
  const [findings, setFindings] = useState<VulnerabilityFinding[]>(initial.findings);
  const [settings, setSettings] = useState<VexoraSettings>(initial.settings);
  const [focusedScanId, setFocusedScanId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          scans,
          findings,
          settings,
        })
      );
    } catch {
      // ignore storage quota failures
    }
  }, [scans, findings, settings]);

  // Apply theme CSS variables dynamically
  useEffect(() => {
    const root = document.documentElement;
    const bgBase = settings.theme.surfaceStyle === 'deep-obsidian' ? '#02040a' : '#040814';
    const glowOpacity =
      settings.theme.glowIntensity === 'subtle'
        ? '0.45'
        : settings.theme.glowIntensity === 'electric'
          ? '1.35'
          : '1';
    root.style.setProperty('--vx-bg-base', bgBase);
    root.style.setProperty('--vx-glow-opacity', glowOpacity);
  }, [settings.theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4800);
    },
    [dismissToast]
  );

  const addScanResult = useCallback(
    (scan: ScanRecord, newFindings: VulnerabilityFinding[]) => {
      setScans((prev) => [scan, ...prev]);
      if (newFindings.length > 0) {
        setFindings((prev) => [...newFindings, ...prev]);
      }

      if (settings.notifications.scanCompletionToast) {
        pushToast({
          title: `Scan ${scan.id} ${scan.status}`,
          description: `${scan.target} • ${newFindings.length} finding${newFindings.length === 1 ? '' : 's'} logged`,
          variant: scan.findingsCount.critical > 0 ? 'warning' : 'success',
        });
      }

      if (
        settings.notifications.criticalAlertToast &&
        scan.findingsCount.critical > 0 &&
        scan.status !== 'Cancelled'
      ) {
        pushToast({
          title: `${scan.findingsCount.critical} Critical Finding${scan.findingsCount.critical > 1 ? 's' : ''} Detected`,
          description: `Immediate review recommended on ${scan.target}`,
          variant: 'critical',
        });
      }
    },
    [pushToast, settings.notifications.criticalAlertToast, settings.notifications.scanCompletionToast]
  );

  const deleteScan = useCallback(
    (scanId: string) => {
      setScans((prev) => prev.filter((s) => s.id !== scanId));
      setFindings((prev) => prev.filter((f) => f.scanId !== scanId));
      setFocusedScanId((prev) => (prev === scanId ? null : prev));
      pushToast({
        title: `Scan ${scanId} removed`,
        description: 'Scan record and associated findings deleted from local workspace.',
        variant: 'info',
      });
    },
    [pushToast]
  );

  const updateFindingStatus = useCallback(
    (findingId: string, status: FindingStatus) => {
      setFindings((prev) =>
        prev.map((f) => (f.id === findingId ? { ...f, status } : f))
      );
      pushToast({
        title: `Finding ${findingId} updated`,
        description: `Status changed to ${status}`,
        variant: status === 'Resolved' ? 'success' : 'info',
      });
    },
    [pushToast]
  );

  const updateSettings = useCallback((updater: (prev: VexoraSettings) => VexoraSettings) => {
    setSettings((prev) => updater(prev));
  }, []);

  const resetDemoData = useCallback(() => {
    setScans(INITIAL_SCANS);
    setFindings(INITIAL_FINDINGS);
    setSettings(DEFAULT_SETTINGS);
    setFocusedScanId(null);
    pushToast({
      title: 'Workspace Restored',
      description: 'Default VEXORA lab dataset and preferences restored.',
      variant: 'info',
    });
  }, [pushToast]);

  const navigateToScanFindings = useCallback((scanId: string) => {
    setFocusedScanId(scanId);
    setActivePage('vulnerabilities');
  }, []);

  const value = useMemo<VexoraContextValue>(
    () => ({
      activePage,
      setActivePage,
      scans,
      findings,
      settings,
      focusedScanId,
      setFocusedScanId,
      addScanResult,
      deleteScan,
      updateFindingStatus,
      updateSettings,
      resetDemoData,
      toasts,
      pushToast,
      dismissToast,
      navigateToScanFindings,
    }),
    [
      activePage,
      scans,
      findings,
      settings,
      focusedScanId,
      addScanResult,
      deleteScan,
      updateFindingStatus,
      updateSettings,
      resetDemoData,
      toasts,
      pushToast,
      dismissToast,
      navigateToScanFindings,
    ]
  );

  return <VexoraContext.Provider value={value}>{children}</VexoraContext.Provider>;
};

export function useVexora(): VexoraContextValue {
  const ctx = useContext(VexoraContext);
  if (!ctx) throw new Error('useVexora must be used inside VexoraProvider');
  return ctx;
}
