import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Lock,
  Play,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Terminal,
} from 'lucide-react';
import { RadarScanner } from '../components/RadarScanner';
import { ScanStatusBadge, SeverityBadge } from '../components/SeverityBadge';
import { useVexora } from '../context/VexoraContext';
import { AUTHORIZED_LAB_PRESETS } from '../data/seedData';
import { generateVexoraPdfReport } from '../services/pdfReport';
import {
  executeVexoraScan,
  generateScanId,
  validateAuthorizedTarget,
} from '../services/scannerClient';
import { ScanLogEntry, ScanRecord, ScanType, VulnerabilityFinding } from '../types/vexora';

const SCAN_TYPES: Array<{
  id: ScanType;
  label: string;
  desc: string;
  checks: string;
}> = [
  {
    id: 'Quick Header Audit',
    label: 'Quick Header Audit',
    desc: 'HTTP security headers, server banners & cookie attributes',
    checks: 'Headers + Banners',
  },
  {
    id: 'Standard Web Posture',
    label: 'Standard Web Posture',
    desc: 'Headers, TLS inspection, CORS, security.txt & core ports',
    checks: 'Headers + TLS + Config',
  },
  {
    id: 'Deep Lab Assessment',
    label: 'Deep Lab Assessment',
    desc: 'Comprehensive non-invasive header, TLS, version & lab port hygiene',
    checks: 'Full Non-Invasive Suite',
  },
  {
    id: 'Demo Simulation',
    label: 'Demo Scan Mode',
    desc: 'Safe interactive simulation with realistic sample vulnerability findings',
    checks: 'Realistic Sample Telemetry',
  },
];

export const ScannerPage: React.FC = () => {
  const { addScanResult, navigateToScanFindings, settings, pushToast } = useVexora();

  const [targetInput, setTargetInput] = useState(AUTHORIZED_LAB_PRESETS[0].target);
  const [scanType, setScanType] = useState<ScanType>('Standard Web Posture');
  const [authorized, setAuthorized] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [phaseLabel, setPhaseLabel] = useState('Standby — Ready to inspect authorized target');
  const [logs, setLogs] = useState<ScanLogEntry[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [completedResult, setCompletedResult] = useState<{
    scan: ScanRecord;
    findings: VulnerabilityFinding[];
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Cleanup on unmount if scan was running
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleSelectPreset = (presetIndex: number) => {
    const preset = AUTHORIZED_LAB_PRESETS[presetIndex];
    setTargetInput(preset.target);
    setScanType(preset.recommendedScan);
    setIsDemoMode(preset.recommendedScan === 'Demo Simulation');
    setValidationError(null);
  };

  const handleStartScan = async () => {
    const demoActive = isDemoMode || scanType === 'Demo Simulation';
    const check = validateAuthorizedTarget(targetInput, demoActive);
    if (!check.valid || !check.normalizedUrl || !check.environmentType) {
      setValidationError(check.error ?? 'Invalid target URL.');
      return;
    }

    if (!demoActive && !authorized) {
      setValidationError(
        'Please confirm authorization attestation before executing a live local/lab scan.'
      );
      return;
    }

    setValidationError(null);
    setCompletedResult(null);
    setLogs([]);
    setProgress(0);
    setScanning(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await executeVexoraScan(
        {
          target: check.normalizedUrl,
          environmentType: check.environmentType,
          scanType,
          isDemoMode: demoActive,
          authorized: true,
        },
        {
          signal: controller.signal,
          onProgress: (pct, phase) => {
            setProgress(pct);
            setPhaseLabel(phase);
          },
          onLog: (entry) => {
            setLogs((prev) => [...prev, entry]);
          },
        }
      );

      setCompletedResult(result);
      addScanResult(result.scan, result.findings);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        const cancelledId = generateScanId();
        const cancelLog: ScanLogEntry = {
          id: `cancel-${Date.now()}`,
          timestamp: new Date().toISOString().split('T')[1].slice(0, 8),
          level: 'WARN',
          message: 'Scan cancelled by user.',
        };
        setLogs((prev) => [...prev, cancelLog]);
        setPhaseLabel('Scan cancelled by analyst');
        addScanResult(
          {
            id: cancelledId,
            target: check.normalizedUrl,
            environmentType: check.environmentType,
            scanDate: new Date().toISOString(),
            durationMs: 650,
            scanType,
            status: 'Cancelled',
            findingsCount: { critical: 0, high: 0, medium: 0, low: 0, total: 0 },
            checkSummary: {
              headersChecked: 0,
              headersPassed: 0,
              tlsStatus: 'Not Applicable',
              openLabPorts: [],
              softwareDetected: [],
              postureScore: 100,
            },
            logs: [...logs, cancelLog],
            engineMode: demoActive ? 'Demo Simulation' : 'Live Local Engine',
          },
          []
        );
      } else {
        const msg = err instanceof Error ? err.message : 'Scan execution failed.';
        setValidationError(msg);
        setPhaseLabel('Assessment halted');
        pushToast({
          title: 'Scan Interrupted',
          description: msg,
          variant: 'warning',
        });
      }
    } finally {
      setScanning(false);
      abortRef.current = null;
    }
  };

  const handleCancelScan = () => {
    abortRef.current?.abort();
  };

  return (
    <div className="space-y-6 vx-page-enter">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-[11px] font-medium text-cyan-200 mb-2">
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
            Non-Invasive Assessment Engine • Zero Exploitation
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Vulnerability Scanner
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect HTTP headers, SSL/TLS posture, software banners, misconfigurations, and safe lab port availability.
          </p>
        </div>

        {/* Demo Mode Quick Switch */}
        <button
          type="button"
          onClick={() => {
            const next = !isDemoMode;
            setIsDemoMode(next);
            if (next) {
              setScanType('Demo Simulation');
              setTargetInput('https://demo-sandbox.vexora.lab');
            } else {
              setScanType('Standard Web Posture');
              setTargetInput(AUTHORIZED_LAB_PRESETS[0].target);
            }
            setValidationError(null);
          }}
          disabled={scanning}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold border transition-all ${
            isDemoMode
              ? 'bg-cyan-400/20 border-cyan-300/60 text-cyan-100 shadow-[0_0_20px_-6px_rgba(0,240,255,0.6)]'
              : 'bg-white/[0.04] border-sky-300/20 text-slate-300 hover:border-cyan-400/40'
          }`}
        >
          <Sparkles className="h-4 w-4 text-cyan-300" />
          Demo Scan Mode: {isDemoMode ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Target Configuration */}
        <div className="lg:col-span-7 vx-glass rounded-2xl p-6 space-y-5">
          {/* Authorized Lab Quick Select */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2.5">
              Localhost & Authorized Lab Presets
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {AUTHORIZED_LAB_PRESETS.map((preset, idx) => {
                const selected = targetInput === preset.target;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={scanning}
                    onClick={() => handleSelectPreset(idx)}
                    className={`text-left rounded-xl p-3 border transition-all ${
                      selected
                        ? 'bg-cyan-400/12 border-cyan-300/50 shadow-[0_0_16px_-6px_rgba(0,240,255,0.45)]'
                        : 'bg-slate-900/55 border-sky-300/12 hover:border-cyan-400/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{preset.label}</span>
                      <span className="text-[10px] font-mono-code px-1.5 py-0.5 rounded bg-white/5 text-cyan-300">
                        {preset.environmentType}
                      </span>
                    </div>
                    <p className="font-mono-code text-[11px] text-slate-400 truncate mt-1">
                      {preset.target}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target URL Input */}
          <div>
            <label
              htmlFor="vexora-target-url"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2"
            >
              Target URL (Localhost / Authorized Lab)
            </label>
            <input
              id="vexora-target-url"
              type="url"
              value={targetInput}
              disabled={scanning}
              onChange={(e) => {
                setTargetInput(e.target.value);
                setValidationError(null);
              }}
              placeholder="http://localhost:5173 or https://staging.vexora.local"
              className="vx-input w-full rounded-xl px-4 py-3 text-sm font-mono-code"
            />
            <p className="text-[11px] text-slate-400 mt-1.5 flex items-center gap-1.5">
              <Lock className="h-3 w-3 text-cyan-300 shrink-0" />
              Permitted: localhost, 127.0.0.1, RFC1918 private subnets, .local/.lab domains, or Demo Mode.
            </p>
          </div>

          {/* Scan Type Selection */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2.5">
              Assessment Profile
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SCAN_TYPES.map((st) => {
                const active = scanType === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    disabled={scanning}
                    onClick={() => {
                      setScanType(st.id);
                      setIsDemoMode(st.id === 'Demo Simulation');
                    }}
                    className={`text-left rounded-xl p-3.5 border transition-all ${
                      active
                        ? 'bg-gradient-to-br from-cyan-400/16 to-violet-500/14 border-cyan-300/55'
                        : 'bg-slate-900/55 border-sky-300/12 hover:border-sky-300/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">{st.label}</span>
                      <span className="text-[10px] font-mono-code text-cyan-300">{st.checks}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{st.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Authorization Checkbox */}
          <label className="flex items-start gap-3 rounded-xl bg-slate-900/55 border border-sky-300/12 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={authorized}
              disabled={scanning}
              onChange={(e) => setAuthorized(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-cyan-400"
            />
            <span className="text-xs text-slate-300 leading-relaxed">
              I confirm this target is a localhost service, controlled lab environment, or system I am explicitly authorized to assess using safe, non-invasive checks.
            </span>
          </label>

          {validationError && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-500/40 p-3.5 flex items-start gap-2.5 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={scanning}
              onClick={handleStartScan}
              className="vx-glow-btn rounded-xl px-6 py-3 text-sm inline-flex items-center gap-2"
            >
              <Play className="h-4 w-4 fill-current" />
              {scanning ? 'Scanning in Progress...' : 'Start Scan'}
            </button>

            <button
              type="button"
              disabled={!scanning}
              onClick={handleCancelScan}
              className="rounded-xl px-5 py-3 text-sm font-semibold border border-rose-400/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-2 transition-colors"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Cancel Scan
            </button>
          </div>
        </div>

        {/* Right: Animated Radar & Dynamic Progress */}
        <div className="lg:col-span-5 vx-glass rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <Radar className="h-4 w-4 text-cyan-300" />
                Live Telemetry Radar
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {scanning ? 'Active passive inspection sweep' : 'Awaiting scan dispatch'}
              </p>
            </div>
            <span
              className={`text-[11px] font-mono-code px-2.5 py-1 rounded-full border ${
                scanning
                  ? 'bg-cyan-400/15 text-cyan-200 border-cyan-300/40 animate-pulse'
                  : 'bg-slate-900/70 text-slate-400 border-sky-300/15'
              }`}
            >
              {scanning ? 'ACTIVE' : 'IDLE'}
            </span>
          </div>

          <RadarScanner
            scanning={scanning}
            progress={progress}
            findingsDetected={completedResult?.findings.length ?? 0}
          />

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 truncate pr-2">{phaseLabel}</span>
              <span className="font-mono-code font-semibold text-cyan-300">{progress}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-900/90 border border-sky-300/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500 transition-all duration-300 shadow-[0_0_12px_rgba(0,240,255,0.65)]"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Safe Inspection Coverage Pills */}
          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300 pt-1">
            {[
              'HTTP Security Headers',
              'SSL / TLS Posture',
              'Version Fingerprints',
              'Safe Lab Port Check',
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-1.5 rounded-lg bg-slate-900/60 border border-sky-300/10 px-2.5 py-1.5"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                <span className="truncate">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Scanning Activity Log */}
      <div className="vx-glass rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-sm font-semibold text-white flex items-center gap-2">
            <Terminal className="h-4 w-4 text-cyan-300" />
            Live Scanning Activity Log
          </h2>
          <span className="font-mono-code text-[11px] text-slate-400">
            {logs.length} event{logs.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="rounded-xl bg-slate-950/85 border border-sky-300/15 p-4 font-mono-code text-xs h-52 overflow-y-auto space-y-1.5">
          {logs.length === 0 ? (
            <p className="text-slate-500">
              [STANDBY] Configure a target and click "Start Scan" to stream live assessment telemetry...
            </p>
          ) : (
            logs.map((entry) => (
              <div key={entry.id} className="flex items-start gap-2.5">
                <span className="text-slate-500 shrink-0">{entry.timestamp}</span>
                <span
                  className={`shrink-0 px-1.5 rounded text-[10px] font-semibold ${
                    entry.level === 'FINDING'
                      ? 'bg-rose-500/20 text-rose-300'
                      : entry.level === 'WARN'
                        ? 'bg-amber-500/20 text-amber-200'
                        : entry.level === 'OK'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : entry.level === 'CHECK'
                            ? 'bg-violet-500/20 text-violet-200'
                            : 'bg-cyan-500/15 text-cyan-300'
                  }`}
                >
                  {entry.level}
                </span>
                <span className="text-slate-200 break-words">{entry.message}</span>
              </div>
            ))
          )}
          <div ref={logEndRef} />
        </div>
      </div>

      {/* Scan Completion Summary Card */}
      {completedResult && (
        <div className="vx-glass rounded-2xl p-6 border border-emerald-400/30 shadow-[0_0_32px_-10px_rgba(52,211,153,0.35)] vx-page-enter space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="font-mono-code text-xs text-cyan-300 bg-cyan-400/10 border border-cyan-400/25 px-2.5 py-0.5 rounded">
                  {completedResult.scan.id}
                </span>
                <ScanStatusBadge status={completedResult.scan.status} />
                <span className="text-xs text-slate-400">
                  Posture Score: {completedResult.scan.checkSummary.postureScore}/100
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                Assessment Complete — {completedResult.scan.target}
              </h3>
              <p className="text-xs text-slate-300">
                Detected {completedResult.findings.length} finding
                {completedResult.findings.length === 1 ? '' : 's'} in{' '}
                {(completedResult.scan.durationMs / 1000).toFixed(2)}s • Open lab ports:{' '}
                {completedResult.scan.checkSummary.openLabPorts.length > 0
                  ? completedResult.scan.checkSummary.openLabPorts.join(', ')
                  : 'None'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigateToScanFindings(completedResult.scan.id)}
                className="rounded-xl border border-cyan-300/35 bg-cyan-400/10 hover:bg-cyan-400/20 px-4 py-2.5 text-xs font-semibold text-cyan-100 inline-flex items-center gap-1.5 transition-colors"
              >
                <ShieldAlert className="h-4 w-4" />
                View Scan Findings
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  generateVexoraPdfReport(
                    completedResult.scan,
                    completedResult.findings,
                    settings.profile.fullName,
                    settings.profile.organization
                  )
                }
                className="vx-glow-btn rounded-xl px-4 py-2.5 text-xs inline-flex items-center gap-1.5"
              >
                <Download className="h-4 w-4" />
                Download PDF Report
              </button>
            </div>
          </div>

          {completedResult.findings.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {completedResult.findings.map((f) => (
                <div
                  key={f.id}
                  className="rounded-xl bg-slate-900/60 border border-sky-300/12 p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={f.severity} />
                      <span className="text-[11px] text-slate-400">{f.category}</span>
                    </div>
                    <p className="text-xs font-semibold text-white mt-1.5">{f.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                      {f.recommendedRemediation}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
