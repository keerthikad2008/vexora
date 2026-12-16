import React from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Lock,
  Network,
  Server,
  Shield,
  Terminal,
  X,
} from 'lucide-react';
import { useVexora } from '../context/VexoraContext';
import { generateVexoraPdfReport } from '../services/pdfReport';
import { ScanRecord } from '../types/vexora';
import { FindingStatusBadge, ScanStatusBadge, SeverityBadge } from './SeverityBadge';

interface ScanDetailModalProps {
  scan: ScanRecord | null;
  onClose: () => void;
}

export const ScanDetailModal: React.FC<ScanDetailModalProps> = ({ scan, onClose }) => {
  const { findings, settings, navigateToScanFindings, pushToast } = useVexora();

  if (!scan) return null;

  const scanFindings = findings.filter((f) => f.scanId === scan.id);

  const handleDownloadPdf = () => {
    generateVexoraPdfReport(
      scan,
      scanFindings,
      settings.profile.fullName,
      settings.profile.organization
    );
    pushToast({
      title: 'PDF Report Downloaded',
      description: `VEXORA-Report-${scan.id}.pdf saved.`,
      variant: 'success',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="vx-glass w-full max-w-3xl rounded-2xl border border-cyan-300/25 shadow-[0_24px_80px_-15px_rgba(0,240,255,0.28)] overflow-hidden vx-page-enter max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-6 border-b border-sky-300/12 bg-slate-950/45">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono-code text-xs text-cyan-300 bg-cyan-400/10 border border-cyan-400/25 px-2.5 py-0.5 rounded">
                {scan.id}
              </span>
              <ScanStatusBadge status={scan.status} />
              <span className="text-xs text-slate-400">{scan.engineMode}</span>
            </div>
            <h3 className="font-display text-xl font-bold text-white mt-2 break-all">
              {scan.target}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-cyan-300" />
              {new Date(scan.scanDate).toLocaleString()} • {scan.scanType} •{' '}
              {(scan.durationMs / 1000).toFixed(2)}s
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="vx-glow-btn rounded-xl px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close scan details"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Posture Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-slate-900/60 border border-sky-300/12 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Shield className="h-3.5 w-3.5 text-cyan-300" />
                Posture Score
              </div>
              <p className="font-display text-2xl font-bold text-white mt-1">
                {scan.checkSummary.postureScore}
                <span className="text-xs text-slate-400 font-normal">/100</span>
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/60 border border-sky-300/12 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                Security Headers
              </div>
              <p className="font-display text-2xl font-bold text-white mt-1">
                {scan.checkSummary.headersPassed}
                <span className="text-xs text-slate-400 font-normal">
                  /{scan.checkSummary.headersChecked} passed
                </span>
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/60 border border-sky-300/12 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Lock className="h-3.5 w-3.5 text-violet-300" />
                TLS Posture
              </div>
              <p className="text-sm font-semibold text-white mt-2">
                {scan.checkSummary.tlsStatus}
              </p>
              {scan.checkSummary.tlsProtocol && (
                <p className="text-[11px] font-mono-code text-cyan-300">
                  {scan.checkSummary.tlsProtocol}
                </p>
              )}
            </div>
            <div className="rounded-xl bg-slate-900/60 border border-sky-300/12 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Network className="h-3.5 w-3.5 text-sky-300" />
                Lab Ports
              </div>
              <p className="font-mono-code text-xs text-slate-100 mt-2">
                {scan.checkSummary.openLabPorts.length > 0
                  ? scan.checkSummary.openLabPorts.join(', ')
                  : 'None open'}
              </p>
            </div>
          </div>

          {/* Detected Software */}
          {scan.checkSummary.softwareDetected.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Server className="h-3.5 w-3.5 text-cyan-300" />
                Observed Stack:
              </span>
              {scan.checkSummary.softwareDetected.map((sw) => (
                <span
                  key={sw}
                  className="font-mono-code text-xs px-2.5 py-0.5 rounded-md bg-white/[0.04] border border-sky-300/15 text-slate-200"
                >
                  {sw}
                </span>
              ))}
            </div>
          )}

          {/* Findings List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-display text-sm font-semibold text-white">
                Detected Findings ({scanFindings.length})
              </h4>
              {scanFindings.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigateToScanFindings(scan.id);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-cyan-300 hover:text-cyan-200 transition-colors"
                >
                  Inspect in Findings
                  <ExternalLink className="h-3 w-3" />
                </button>
              )}
            </div>

            {scanFindings.length === 0 ? (
              <div className="rounded-xl bg-slate-900/50 border border-sky-300/10 p-4 text-xs text-slate-400">
                No vulnerabilities recorded for this scan session.
              </div>
            ) : (
              <div className="space-y-2.5">
                {scanFindings.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-xl bg-slate-900/60 border border-sky-300/12 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <SeverityBadge severity={f.severity} />
                        <span className="font-mono-code text-[11px] text-slate-400">
                          {f.id}
                        </span>
                        <FindingStatusBadge status={f.status} />
                      </div>
                      <p className="text-sm font-medium text-white mt-1.5">{f.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{f.affectedComponent}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Execution Log */}
          <div>
            <h4 className="font-display text-sm font-semibold text-white mb-2 flex items-center gap-1.5">
              <Terminal className="h-4 w-4 text-cyan-300" />
              Assessment Telemetry Log
            </h4>
            <div className="rounded-xl bg-slate-950/85 border border-sky-300/15 p-3.5 font-mono-code text-xs space-y-1.5 max-h-48 overflow-y-auto">
              {scan.logs.map((entry) => (
                <div key={entry.id} className="flex items-start gap-2.5">
                  <span className="text-slate-500 shrink-0">{entry.timestamp}</span>
                  <span
                    className={`shrink-0 px-1.5 rounded text-[10px] ${
                      entry.level === 'FINDING'
                        ? 'bg-rose-500/20 text-rose-300'
                        : entry.level === 'WARN'
                          ? 'bg-amber-500/20 text-amber-200'
                          : entry.level === 'OK'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-cyan-500/15 text-cyan-300'
                    }`}
                  >
                    {entry.level}
                  </span>
                  <span className="text-slate-300 break-words">{entry.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
