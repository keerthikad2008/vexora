import React, { useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Layers,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { useVexora } from '../context/VexoraContext';
import { FindingStatus, VulnerabilityFinding } from '../types/vexora';
import { FindingStatusBadge, SeverityBadge } from './SeverityBadge';

interface FindingModalProps {
  finding: VulnerabilityFinding | null;
  onClose: () => void;
}

const STATUS_OPTIONS: FindingStatus[] = ['Open', 'In Review', 'Mitigated', 'Resolved'];

export const FindingModal: React.FC<FindingModalProps> = ({ finding, onClose }) => {
  const { updateFindingStatus } = useVexora();
  const [copied, setCopied] = useState(false);

  if (!finding) return null;

  const handleCopySnippet = async () => {
    if (!finding.remediationSnippet) return;
    try {
      await navigator.clipboard.writeText(finding.remediationSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="vx-glass w-full max-w-2xl rounded-2xl border border-cyan-300/25 shadow-[0_24px_80px_-15px_rgba(0,240,255,0.28)] overflow-hidden vx-page-enter max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-6 border-b border-sky-300/12 bg-slate-950/40">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-code text-xs text-cyan-300 bg-cyan-400/10 border border-cyan-400/25 px-2 py-0.5 rounded">
                {finding.id}
              </span>
              <SeverityBadge severity={finding.severity} size="md" />
              <FindingStatusBadge status={finding.status} />
              {typeof finding.cvssScore === 'number' && (
                <span className="font-mono-code text-xs text-slate-300 bg-white/5 border border-white/10 px-2 py-0.5 rounded">
                  CVSS {finding.cvssScore.toFixed(1)}
                </span>
              )}
            </div>
            <h3 className="font-display text-xl font-bold text-white leading-snug">
              {finding.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            aria-label="Close finding details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-900/60 border border-sky-300/10 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                <Layers className="h-3.5 w-3.5 text-cyan-300" />
                Affected Component
              </div>
              <p className="font-mono-code text-xs text-slate-100 break-all">
                {finding.affectedComponent}
              </p>
            </div>
            <div className="rounded-xl bg-slate-900/60 border border-sky-300/10 p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                <Calendar className="h-3.5 w-3.5 text-violet-300" />
                Detection Date • Scan {finding.scanId}
              </div>
              <p className="text-xs text-slate-100">
                {new Date(finding.detectionDate).toLocaleString()}
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-1.5">
              Description
            </h4>
            <p className="text-slate-300 leading-relaxed">{finding.description}</p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-1.5">
              Risk Explanation
            </h4>
            <p className="text-slate-300 leading-relaxed">{finding.riskExplanation}</p>
          </div>

          {finding.evidence && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5 text-cyan-300" />
                Observed Non-Invasive Evidence
              </h4>
              <pre className="font-mono-code text-xs text-cyan-200 bg-slate-950/80 border border-sky-300/15 rounded-xl p-3 overflow-x-auto">
                {finding.evidence}
              </pre>
            </div>
          )}

          <div className="rounded-xl bg-emerald-500/[0.06] border border-emerald-400/25 p-4 space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4" />
              Recommended Remediation
            </h4>
            <p className="text-slate-200 leading-relaxed">{finding.recommendedRemediation}</p>

            {finding.remediationSnippet && (
              <div className="relative mt-2">
                <pre className="font-mono-code text-xs text-emerald-200 bg-slate-950/85 border border-emerald-400/20 rounded-lg p-3 pr-20 overflow-x-auto">
                  {finding.remediationSnippet}
                </pre>
                <button
                  type="button"
                  onClick={handleCopySnippet}
                  className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-white/10 hover:bg-white/15 px-2 py-1 text-[11px] text-slate-200 transition-colors"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
          </div>

          {/* Interactive Status Control */}
          <div className="pt-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Remediation Workflow Status
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STATUS_OPTIONS.map((st) => {
                const active = finding.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateFindingStatus(finding.id, st)}
                    className={`rounded-xl py-2 px-3 text-xs font-medium border transition-all ${
                      active
                        ? 'bg-cyan-400/20 border-cyan-300/60 text-white shadow-[0_0_14px_-4px_rgba(0,240,255,0.55)]'
                        : 'bg-slate-900/55 border-sky-300/12 text-slate-400 hover:text-white hover:border-sky-300/30'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
