import React, { useMemo, useState } from 'react';
import { Download, Eye, History, Search } from 'lucide-react';
import { ScanDetailModal } from '../components/ScanDetailModal';
import { ScanStatusBadge } from '../components/SeverityBadge';
import { useVexora } from '../context/VexoraContext';
import { generateVexoraPdfReport } from '../services/pdfReport';
import { ScanRecord, ScanStatus } from '../types/vexora';

export const ScanHistoryPage: React.FC = () => {
  const { scans, findings, settings, pushToast, setActivePage } = useVexora();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ScanStatus>('All');
  const [selectedScan, setSelectedScan] = useState<ScanRecord | null>(null);

  const filteredScans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scans.filter((s) => {
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.id.toLowerCase().includes(q) ||
        s.target.toLowerCase().includes(q) ||
        s.scanType.toLowerCase().includes(q)
      );
    });
  }, [scans, search, statusFilter]);

  const handleDownloadScanPdf = (scan: ScanRecord) => {
    const scanFindings = findings.filter((f) => f.scanId === scan.id);
    generateVexoraPdfReport(
      scan,
      scanFindings,
      settings.profile.fullName,
      settings.profile.organization
    );
    pushToast({
      title: 'PDF Report Downloaded',
      description: `Exported VEXORA-Report-${scan.id}.pdf`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6 vx-page-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Scan History
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Audit past vulnerability assessments, inspect session telemetry, and export PDF reports.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActivePage('scanner')}
          className="vx-glow-btn rounded-xl px-4 py-2.5 text-xs inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <History className="h-4 w-4" />
          Run New Scan
        </button>
      </div>

      {/* Search & Status Filter */}
      <div className="vx-glass rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Scan ID, target URL, or scan profile..."
            className="vx-input w-full rounded-xl pl-10 pr-4 py-2.5 text-sm"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | ScanStatus)}
          className="vx-input rounded-xl px-4 py-2.5 text-xs font-medium"
          aria-label="Filter scan status"
        >
          <option value="All">All Statuses</option>
          <option value="Completed">Completed</option>
          <option value="Demo">Demo</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {/* History Table */}
      <div className="vx-glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-sky-300/12 bg-slate-950/45 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-5 font-medium">Scan ID</th>
                <th className="py-3.5 px-4 font-medium">Target</th>
                <th className="py-3.5 px-4 font-medium">Scan Date</th>
                <th className="py-3.5 px-4 font-medium">Scan Type</th>
                <th className="py-3.5 px-4 font-medium">Findings</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-300/10">
              {filteredScans.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No scans match your current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredScans.map((scan) => (
                  <tr
                    key={scan.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-4 px-5 font-mono-code font-semibold text-cyan-300 whitespace-nowrap">
                      {scan.id}
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-mono-code text-white break-all">{scan.target}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {scan.environmentType} • Score {scan.checkSummary.postureScore}/100
                      </p>
                    </td>
                    <td className="py-4 px-4 text-slate-300 whitespace-nowrap">
                      <p>{new Date(scan.scanDate).toLocaleDateString()}</p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(scan.scanDate).toLocaleTimeString()}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-slate-200 whitespace-nowrap">
                      {scan.scanType}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-code font-semibold text-white mr-1">
                          {scan.findingsCount.total}
                        </span>
                        {scan.findingsCount.critical > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-mono-code">
                            {scan.findingsCount.critical}C
                          </span>
                        )}
                        {scan.findingsCount.high > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 text-[10px] font-mono-code">
                            {scan.findingsCount.high}H
                          </span>
                        )}
                        {scan.findingsCount.medium > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 text-[10px] font-mono-code">
                            {scan.findingsCount.medium}M
                          </span>
                        )}
                        {scan.findingsCount.low > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-400/20 text-sky-200 text-[10px] font-mono-code">
                            {scan.findingsCount.low}L
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <ScanStatusBadge status={scan.status} />
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedScan(scan)}
                          className="rounded-lg border border-sky-300/20 bg-white/[0.04] hover:border-cyan-400/45 hover:text-cyan-200 px-3 py-1.5 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Results
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadScanPdf(scan)}
                          className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 hover:bg-cyan-400/20 px-3 py-1.5 text-xs font-medium text-cyan-200 inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ScanDetailModal scan={selectedScan} onClose={() => setSelectedScan(null)} />
    </div>
  );
};
