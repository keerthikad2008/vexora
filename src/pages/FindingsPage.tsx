import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Filter,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { FindingModal } from '../components/FindingModal';
import { FindingStatusBadge, SeverityBadge } from '../components/SeverityBadge';
import { useVexora } from '../context/VexoraContext';
import { severityRank } from '../services/scannerClient';
import { FindingStatus, Severity, VulnerabilityFinding } from '../types/vexora';

type SortField = 'severity' | 'date' | 'title' | 'status';

export const FindingsPage: React.FC = () => {
  const { findings, focusedScanId, setFocusedScanId, updateFindingStatus, settings } = useVexora();

  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'All' | Severity>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | FindingStatus>('All');
  const [sortBy, setSortBy] = useState<SortField>('severity');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedFinding, setSelectedFinding] = useState<VulnerabilityFinding | null>(null);

  const filteredFindings = useMemo(() => {
    const q = search.trim().toLowerCase();

    return findings
      .filter((f) => {
        if (focusedScanId && f.scanId !== focusedScanId) return false;
        if (severityFilter !== 'All' && f.severity !== severityFilter) return false;
        if (statusFilter !== 'All' && f.status !== statusFilter) return false;
        if (!q) return true;
        return (
          f.title.toLowerCase().includes(q) ||
          f.description.toLowerCase().includes(q) ||
          f.affectedComponent.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q) ||
          f.id.toLowerCase().includes(q) ||
          f.target.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortBy === 'severity') {
          cmp = severityRank(a.severity) - severityRank(b.severity);
        } else if (sortBy === 'date') {
          cmp = new Date(a.detectionDate).getTime() - new Date(b.detectionDate).getTime();
        } else if (sortBy === 'title') {
          cmp = a.title.localeCompare(b.title);
        } else {
          cmp = a.status.localeCompare(b.status);
        }
        return sortAsc ? cmp : -cmp;
      });
  }, [findings, focusedScanId, severityFilter, statusFilter, search, sortBy, sortAsc]);

  const severityCounts = useMemo(() => {
    const counts = { All: findings.length, Critical: 0, High: 0, Medium: 0, Low: 0 };
    for (const f of findings) counts[f.severity]++;
    return counts;
  }, [findings]);

  // Keep modal synchronized if finding status changes while modal is open
  const activeModalFinding = useMemo(() => {
    if (!selectedFinding) return null;
    return findings.find((f) => f.id === selectedFinding.id) ?? selectedFinding;
  }, [findings, selectedFinding]);

  return (
    <div className="space-y-6 vx-page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Vulnerability Findings
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect risk context, affected components, remediation guidance, and track resolution status.
          </p>
        </div>

        {focusedScanId && (
          <div className="inline-flex items-center gap-2 rounded-xl bg-cyan-400/15 border border-cyan-300/40 px-3.5 py-2 text-xs text-cyan-100">
            <span>Filtered to Scan {focusedScanId}</span>
            <button
              type="button"
              onClick={() => setFocusedScanId(null)}
              className="rounded p-0.5 hover:bg-white/10"
              aria-label="Clear scan filter"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="vx-glass rounded-2xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search findings by title, ID, affected component, or target..."
              className="vx-input w-full rounded-xl pl-10 pr-4 py-2.5 text-sm"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-cyan-300 shrink-0 hidden sm:block" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | FindingStatus)}
              className="vx-input rounded-xl px-3.5 py-2.5 text-xs font-medium"
              aria-label="Filter by status"
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Review">In Review</option>
              <option value="Mitigated">Mitigated</option>
              <option value="Resolved">Resolved</option>
            </select>

            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              className="vx-input rounded-xl px-3.5 py-2.5 text-xs font-medium"
              aria-label="Sort findings"
            >
              <option value="severity">Sort: Severity</option>
              <option value="date">Sort: Detection Date</option>
              <option value="title">Sort: Title</option>
              <option value="status">Sort: Status</option>
            </select>

            <button
              type="button"
              onClick={() => setSortAsc((prev) => !prev)}
              className="vx-input rounded-xl px-3 py-2.5 text-xs inline-flex items-center gap-1.5 hover:border-cyan-400/50"
              title="Toggle sort direction"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-cyan-300" />
              {sortAsc ? 'Asc' : 'Desc'}
            </button>
          </div>
        </div>

        {/* Severity Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {(['All', 'Critical', 'High', 'Medium', 'Low'] as const).map((sev) => {
            const active = severityFilter === sev;
            return (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-all inline-flex items-center gap-2 ${
                  active
                    ? 'bg-cyan-400/20 border-cyan-300/60 text-white shadow-[0_0_16px_-6px_rgba(0,240,255,0.6)]'
                    : 'bg-slate-900/55 border-sky-300/12 text-slate-400 hover:text-white hover:border-sky-300/30'
                }`}
              >
                <span>{sev}</span>
                <span className="font-mono-code text-[11px] opacity-80">
                  {severityCounts[sev]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Findings List */}
      {filteredFindings.length === 0 ? (
        <div className="vx-glass rounded-2xl p-12 text-center space-y-3">
          <ShieldCheck className="h-10 w-10 text-cyan-300 mx-auto opacity-80" />
          <h3 className="font-display text-lg font-semibold text-white">
            No matching vulnerability findings
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Try clearing active search or severity filters, or run a new assessment from the Vulnerability Scanner.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredFindings.map((finding) => (
            <div
              key={finding.id}
              onClick={() => setSelectedFinding(finding)}
              className={`vx-glass vx-glass-hover rounded-2xl cursor-pointer ${
                settings.theme.compactTables ? 'p-4' : 'p-5'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-2.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={finding.severity} size="md" />
                    <span className="font-mono-code text-xs text-cyan-300 bg-cyan-400/10 border border-cyan-400/25 px-2 py-0.5 rounded">
                      {finding.id}
                    </span>
                    <span className="text-xs text-slate-400">
                      {finding.category} • Scan {finding.scanId}
                    </span>
                    <span className="text-xs text-slate-500">
                      Detected {new Date(finding.detectionDate).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-white">
                    {finding.title}
                  </h3>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {finding.description}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs">
                    <div className="rounded-xl bg-slate-900/55 border border-sky-300/10 p-3">
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">
                        Affected Component
                      </span>
                      <span className="font-mono-code text-slate-200 break-all">
                        {finding.affectedComponent}
                      </span>
                    </div>
                    <div className="rounded-xl bg-slate-900/55 border border-sky-300/10 p-3">
                      <span className="text-[10px] uppercase tracking-wider text-amber-300/90 block mb-1">
                        Risk Explanation
                      </span>
                      <span className="text-slate-300 line-clamp-2">
                        {finding.riskExplanation}
                      </span>
                    </div>
                    <div className="rounded-xl bg-emerald-500/[0.05] border border-emerald-400/20 p-3">
                      <span className="text-[10px] uppercase tracking-wider text-emerald-300 block mb-1">
                        Recommended Remediation
                      </span>
                      <span className="text-slate-200 line-clamp-2">
                        {finding.recommendedRemediation}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Status Control */}
                <div
                  className="flex lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <FindingStatusBadge status={finding.status} />

                  <select
                    value={finding.status}
                    onChange={(e) =>
                      updateFindingStatus(finding.id, e.target.value as FindingStatus)
                    }
                    className="vx-input rounded-lg px-2.5 py-1.5 text-xs"
                    aria-label={`Update status for ${finding.id}`}
                  >
                    <option value="Open">Open</option>
                    <option value="In Review">In Review</option>
                    <option value="Mitigated">Mitigated</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <FindingModal finding={activeModalFinding} onClose={() => setSelectedFinding(null)} />
    </div>
  );
};
