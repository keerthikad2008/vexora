import React from 'react';
import { FindingStatus, ScanStatus, Severity } from '../types/vexora';

export const SeverityBadge: React.FC<{ severity: Severity; size?: 'sm' | 'md' }> = ({
  severity,
  size = 'sm',
}) => {
  const styles: Record<Severity, string> = {
    Critical:
      'bg-rose-500/15 text-rose-300 border-rose-500/40 shadow-[0_0_14px_-4px_rgba(244,63,94,0.65)]',
    High: 'bg-orange-500/15 text-orange-300 border-orange-500/40 shadow-[0_0_12px_-4px_rgba(249,115,22,0.55)]',
    Medium:
      'bg-amber-400/15 text-amber-200 border-amber-400/40 shadow-[0_0_10px_-4px_rgba(251,191,36,0.45)]',
    Low: 'bg-sky-400/15 text-sky-200 border-sky-400/35 shadow-[0_0_10px_-4px_rgba(56,189,248,0.4)]',
  };

  const dotColors: Record<Severity, string> = {
    Critical: 'bg-rose-400',
    High: 'bg-orange-400',
    Medium: 'bg-amber-300',
    Low: 'bg-sky-300',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium tracking-wide ${
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      } ${styles[severity]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColors[severity]}`} />
      {severity}
    </span>
  );
};

export const FindingStatusBadge: React.FC<{ status: FindingStatus }> = ({ status }) => {
  const styles: Record<FindingStatus, string> = {
    Open: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
    'In Review': 'bg-violet-500/15 text-violet-200 border-violet-400/35',
    Mitigated: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35',
    Resolved: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${styles[status]}`}
    >
      {status}
    </span>
  );
};

export const ScanStatusBadge: React.FC<{ status: ScanStatus }> = ({ status }) => {
  const styles: Record<ScanStatus, string> = {
    Completed: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
    Demo: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35',
    Running: 'bg-violet-500/15 text-violet-200 border-violet-400/35 animate-pulse',
    Cancelled: 'bg-slate-500/15 text-slate-300 border-slate-500/35',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${styles[status]}`}
    >
      {status}
    </span>
  );
};
