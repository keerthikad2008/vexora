import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { FindingStatusBadge, ScanStatusBadge, SeverityBadge } from '../components/SeverityBadge';
import { VexoraLogo } from '../components/VexoraLogo';
import { useVexora } from '../context/VexoraContext';
import { generateVexoraPdfReport } from '../services/pdfReport';

export const ReportsPage: React.FC = () => {
  const { scans, findings, settings, pushToast } = useVexora();
  const [selectedScanId, setSelectedScanId] = useState<string>(scans[0]?.id ?? '');

  const selectedScan = useMemo(
    () => scans.find((s) => s.id === selectedScanId) ?? scans[0],
    [scans, selectedScanId]
  );

  const scanFindings = useMemo(() => {
    if (!selectedScan) return [];
    return findings.filter((f) => f.scanId === selectedScan.id);
  }, [findings, selectedScan]);

  const handleDownloadPdf = () => {
    if (!selectedScan) return;
    generateVexoraPdfReport(
      selectedScan,
      scanFindings,
      settings.profile.fullName,
      settings.profile.organization
    );
    pushToast({
      title: 'PDF Assessment Report Exported',
      description: `Saved VEXORA-Report-${selectedScan.id}.pdf`,
      variant: 'success',
    });
  };

  if (!selectedScan) {
    return (
      <div className="vx-glass rounded-2xl p-12 text-center">
        <p className="text-slate-300">No scans available to generate reports.</p>
      </div>
    );
  }

  const postureRating =
    selectedScan.checkSummary.postureScore >= 85
      ? 'Strong Posture'
      : selectedScan.checkSummary.postureScore >= 65
        ? 'Moderate Risk — Hardening Advised'
        : 'Elevated Risk — Immediate Remediation';

  return (
    <div className="space-y-6 vx-page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Report Generation
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Preview structured security posture assessments and export executive PDF reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedScan.id}
            onChange={(e) => setSelectedScanId(e.target.value)}
            className="vx-input rounded-xl px-4 py-2.5 text-xs font-medium min-w-[240px]"
            aria-label="Select scan for report"
          >
            {scans.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} — {s.target} ({s.findingsCount.total} findings)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="vx-glow-btn rounded-xl px-5 py-2.5 text-xs inline-flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Live Branded Report Preview Document */}
      <div className="vx-glass rounded-2xl overflow-hidden border border-cyan-300/25">
        {/* Report Document Top Cover */}
        <div className="p-6 sm:p-8 bg-gradient-to-r from-[#060d20] via-[#091532] to-[#0d122e] border-b border-cyan-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <VexoraLogo size={46} showWordmark showTagline />
          <div className="sm:text-right space-y-1">
            <span className="inline-flex items-center gap-1.5 font-mono-code text-xs text-cyan-300 bg-cyan-400/10 border border-cyan-400/30 px-2.5 py-1 rounded-md">
              <FileText className="h-3.5 w-3.5" />
              ASSESSMENT REPORT {selectedScan.id}
            </span>
            <p className="text-xs text-slate-300 pt-1">
              Prepared by {settings.profile.fullName} • {settings.profile.organization}
            </p>
            <p className="text-[11px] text-slate-400">
              Generated {new Date().toLocaleDateString()} • {selectedScan.engineMode}
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-7 text-sm">
          {/* 1. Assessment Overview */}
          <section className="space-y-2">
            <h2 className="font-display text-base font-bold text-cyan-300 uppercase tracking-wider">
              1. Assessment Overview
            </h2>
            <p className="text-slate-300 leading-relaxed">
              This vulnerability assessment documents the non-invasive security posture review of{' '}
              <span className="font-mono-code text-white">{selectedScan.target}</span> executed
              using VEXORA. Checks inspected HTTP security response headers, SSL/TLS handshake and
              certificate baselines, software version exposure banners, web configuration hygiene,
              and local service port availability within authorized boundaries.
            </p>
          </section>

          {/* 2. Scan Details */}
          <section className="space-y-3">
            <h2 className="font-display text-base font-bold text-cyan-300 uppercase tracking-wider">
              2. Scan Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-900/60 border border-sky-300/12 p-3.5">
                <span className="text-[11px] text-slate-400 block">Target Scope</span>
                <span className="font-mono-code text-xs text-white break-all mt-1 block">
                  {selectedScan.target}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/60 border border-sky-300/12 p-3.5">
                <span className="text-[11px] text-slate-400 block">Scan Type & Status</span>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-medium text-white">{selectedScan.scanType}</span>
                  <ScanStatusBadge status={selectedScan.status} />
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/60 border border-sky-300/12 p-3.5">
                <span className="text-[11px] text-slate-400 block">Assessment Timestamp</span>
                <span className="text-xs text-white mt-1 block">
                  {new Date(selectedScan.scanDate).toLocaleString()}
                </span>
              </div>
              <div className="rounded-xl bg-slate-900/60 border border-sky-300/12 p-3.5">
                <span className="text-[11px] text-slate-400 block">Posture Score</span>
                <span className="font-display text-xl font-bold text-cyan-300 mt-0.5 block">
                  {selectedScan.checkSummary.postureScore} / 100
                </span>
              </div>
            </div>
          </section>

          {/* 3. Severity Classification */}
          <section className="space-y-3">
            <h2 className="font-display text-base font-bold text-cyan-300 uppercase tracking-wider">
              3. Severity Classification
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Critical', count: selectedScan.findingsCount.critical, cls: 'text-rose-300 border-rose-500/35 bg-rose-500/10' },
                { label: 'High', count: selectedScan.findingsCount.high, cls: 'text-orange-300 border-orange-500/35 bg-orange-500/10' },
                { label: 'Medium', count: selectedScan.findingsCount.medium, cls: 'text-amber-200 border-amber-400/35 bg-amber-400/10' },
                { label: 'Low', count: selectedScan.findingsCount.low, cls: 'text-sky-200 border-sky-400/35 bg-sky-400/10' },
              ].map((tier) => (
                <div key={tier.label} className={`rounded-xl border p-4 text-center ${tier.cls}`}>
                  <p className="font-display text-2xl font-bold">{tier.count}</p>
                  <p className="text-xs uppercase tracking-wider mt-0.5 opacity-90">
                    {tier.label}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 4 & 5. Detected Vulnerabilities & Remediation Recommendations */}
          <section className="space-y-3">
            <h2 className="font-display text-base font-bold text-cyan-300 uppercase tracking-wider">
              4. Detected Vulnerabilities & Remediation Recommendations
            </h2>

            {scanFindings.length === 0 ? (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/25 p-4 flex items-center gap-3 text-emerald-200 text-xs">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                No security weaknesses were recorded during this scan session.
              </div>
            ) : (
              <div className="space-y-3">
                {scanFindings.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-xl bg-slate-900/60 border border-sky-300/12 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <SeverityBadge severity={f.severity} />
                        <span className="font-mono-code text-xs text-cyan-300">{f.id}</span>
                        <span className="font-semibold text-white">{f.title}</span>
                      </div>
                      <FindingStatusBadge status={f.status} />
                    </div>
                    <p className="text-xs text-slate-400">
                      <strong className="text-slate-300">Component:</strong> {f.affectedComponent}
                    </p>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-amber-300">Risk:</strong> {f.riskExplanation}
                    </p>
                    <p className="text-xs text-emerald-200 leading-relaxed bg-emerald-500/[0.06] border border-emerald-400/20 rounded-lg p-2.5">
                      <strong>Remediation:</strong> {f.recommendedRemediation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 6. Overall Security Summary */}
          <section className="rounded-xl bg-gradient-to-br from-cyan-400/10 to-violet-500/10 border border-cyan-300/25 p-5 space-y-2">
            <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
              {selectedScan.checkSummary.postureScore >= 75 ? (
                <ShieldCheck className="h-5 w-5 text-cyan-300" />
              ) : (
                <ShieldAlert className="h-5 w-5 text-amber-300" />
              )}
              5. Overall Security Summary — {postureRating}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Target achieved a VEXORA posture score of{' '}
              <strong className="text-white">{selectedScan.checkSummary.postureScore}/100</strong>.
              Headers verified: {selectedScan.checkSummary.headersPassed}/
              {selectedScan.checkSummary.headersChecked}. TLS state:{' '}
              {selectedScan.checkSummary.tlsStatus}. Prioritize resolving Critical and High findings
              first, apply the recommended header and TLS hardening configurations, and re-run a
              VEXORA verification scan to confirm closure.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
