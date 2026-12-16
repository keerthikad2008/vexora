import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Lock,
  Network,
  Radar,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { FindingModal } from '../components/FindingModal';
import { ScanDetailModal } from '../components/ScanDetailModal';
import { FindingStatusBadge, ScanStatusBadge, SeverityBadge } from '../components/SeverityBadge';
import { useVexora } from '../context/VexoraContext';
import { ScanRecord, VulnerabilityFinding } from '../types/vexora';

const SEVERITY_COLORS: Record<string, string> = {
  Critical: '#FB7185',
  High: '#FB923C',
  Medium: '#FBBF24',
  Low: '#38BDF8',
};

export const DashboardPage: React.FC = () => {
  const { scans, findings, setActivePage } = useVexora();
  const [selectedFinding, setSelectedFinding] = useState<VulnerabilityFinding | null>(null);
  const [selectedScan, setSelectedScan] = useState<ScanRecord | null>(null);

  const stats = useMemo(() => {
    const totalScans = scans.length;
    const totalFindings = findings.length;
    const criticalActive = findings.filter(
      (f) => f.severity === 'Critical' && f.status !== 'Resolved'
    ).length;
    const resolvedIssues = findings.filter((f) => f.status === 'Resolved').length;

    const completedScans = scans.filter((s) => s.status !== 'Cancelled');
    const avgScore =
      completedScans.length > 0
        ? Math.round(
            completedScans.reduce((acc, s) => acc + s.checkSummary.postureScore, 0) /
              completedScans.length
          )
        : 84;

    return { totalScans, totalFindings, criticalActive, resolvedIssues, avgScore };
  }, [scans, findings]);

  const severityChartData = useMemo(() => {
    const counts = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    for (const f of findings) {
      counts[f.severity]++;
    }
    return (['Critical', 'High', 'Medium', 'Low'] as const).map((name) => ({
      name,
      value: counts[name],
      color: SEVERITY_COLORS[name],
    }));
  }, [findings]);

  const activitySeries = useMemo(() => {
    // Combine baseline historical trend with live scan counts
    const recentCompleted = scans.slice(0, 6).reverse();
    const basePoints = [
      { label: 'Nov 28', scans: 2, findings: 3 },
      { label: 'Dec 02', scans: 3, findings: 4 },
      { label: 'Dec 06', scans: 4, findings: 3 },
      { label: 'Dec 10', scans: 5, findings: 5 },
      { label: 'Dec 13', scans: 6, findings: 4 },
      {
        label: 'Dec 16',
        scans: Math.max(scans.length, 6),
        findings: recentCompleted.reduce((acc, s) => acc + s.findingsCount.total, 0) > 10 ? 6 : 4,
      },
    ];
    return basePoints;
  }, [scans]);

  const categoryCoverage = useMemo(() => {
    const categories = [
      { label: 'HTTP Security Headers', key: 'HTTP Headers', icon: ShieldCheck },
      { label: 'SSL / TLS Configuration', key: 'SSL / TLS', icon: Lock },
      { label: 'Software Version Banners', key: 'Software Versions', icon: Server },
      { label: 'Web Misconfigurations', key: 'Web Misconfiguration', icon: Activity },
      { label: 'Local Lab Port Hygiene', key: 'Lab Port Exposure', icon: Network },
    ] as const;

    return categories.map((cat) => {
      const catFindings = findings.filter((f) => f.category === cat.key);
      const unresolved = catFindings.filter((f) => f.status !== 'Resolved').length;
      const health = Math.max(42, Math.min(98, 96 - unresolved * 11));
      return { ...cat, total: catFindings.length, unresolved, health };
    });
  }, [findings]);

  const kpiCards = [
    {
      label: 'Total Scans',
      value: stats.totalScans,
      hint: `${scans.filter((s) => s.status === 'Completed').length} verified completions`,
      icon: Radar,
      accent: 'from-cyan-400/20 to-sky-500/10 border-cyan-400/30 text-cyan-300',
      glow: 'shadow-[0_0_24px_-6px_rgba(0,240,255,0.4)]',
    },
    {
      label: 'Vulnerabilities Detected',
      value: stats.totalFindings,
      hint: `${findings.filter((f) => f.status !== 'Resolved').length} active across targets`,
      icon: ShieldAlert,
      accent: 'from-violet-500/20 to-indigo-500/10 border-violet-400/30 text-violet-300',
      glow: 'shadow-[0_0_24px_-6px_rgba(139,92,246,0.4)]',
    },
    {
      label: 'Critical Findings',
      value: stats.criticalActive,
      hint: stats.criticalActive > 0 ? 'Requires immediate hardening' : 'Zero active critical risks',
      icon: Sparkles,
      accent: 'from-rose-500/20 to-orange-500/10 border-rose-400/30 text-rose-300',
      glow: 'shadow-[0_0_24px_-6px_rgba(244,63,94,0.45)]',
    },
    {
      label: 'Resolved Issues',
      value: stats.resolvedIssues,
      hint: `${
        stats.totalFindings > 0
          ? Math.round((stats.resolvedIssues / stats.totalFindings) * 100)
          : 100
      }% remediation rate`,
      icon: CheckCircle2,
      accent: 'from-emerald-400/20 to-cyan-500/10 border-emerald-400/30 text-emerald-300',
      glow: 'shadow-[0_0_24px_-6px_rgba(52,211,153,0.4)]',
    },
  ];

  return (
    <div className="space-y-6 vx-page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-[11px] font-medium text-cyan-200 mb-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-pulse" />
            VEXORA Command Center • Continuous Posture Telemetry
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Welcome to VEXORA
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Your security landscape, intelligently monitored.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActivePage('reports')}
            className="rounded-xl border border-sky-300/20 bg-white/[0.04] hover:bg-white/[0.08] px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors"
          >
            Export Posture PDF
          </button>
          <button
            type="button"
            onClick={() => setActivePage('scanner')}
            className="vx-glow-btn rounded-xl px-4 py-2.5 text-xs inline-flex items-center gap-2"
          >
            <Radar className="h-4 w-4" />
            Launch New Scan
          </button>
        </div>
      </div>

      {/* KPI Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="vx-glass vx-glass-hover rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                    {card.label}
                  </p>
                  <p className="font-display text-3xl font-bold text-white mt-2">
                    <AnimatedCounter value={card.value} />
                  </p>
                </div>
                <div
                  className={`h-11 w-11 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${card.accent} ${card.glow}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="text-xs text-slate-400 mt-3 pt-3 border-t border-sky-300/10">
                {card.hint}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts Row: Severity Donut + Security Activity Line Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Donut Chart */}
        <div className="lg:col-span-5 vx-glass rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Vulnerability Severity Distribution
              </h2>
              <p className="text-xs text-slate-400">Across all monitored lab & local targets</p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('analytics')}
              className="text-xs text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1"
            >
              Details <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative h-56 w-full my-auto">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="rgba(4,8,20,0.9)"
                  strokeWidth={2}
                >
                  {severityChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(7, 13, 30, 0.94)',
                    borderColor: 'rgba(0, 240, 255, 0.3)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f1f5f9',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-display text-2xl font-bold text-white">
                {findings.length}
              </span>
              <span className="text-[11px] text-slate-400">Total Findings</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mt-2">
            {severityChartData.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-xl bg-slate-900/55 border border-sky-300/10 px-3 py-2 text-xs"
              >
                <span className="flex items-center gap-2 text-slate-300">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-mono-code font-semibold text-white">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Security Activity Line Chart */}
        <div className="lg:col-span-7 vx-glass rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Security Activity & Detection Pulse
              </h2>
              <p className="text-xs text-slate-400">
                Cumulative scan velocity vs. observed findings
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-cyan-300">
                <span className="h-2 w-2 rounded-full bg-cyan-400" />
                Scans
              </span>
              <span className="flex items-center gap-1.5 text-violet-300">
                <span className="h-2 w-2 rounded-full bg-violet-400" />
                Findings
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activitySeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="vxCyanGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#00F0FF" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="vxVioletGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(125, 211, 252, 0.08)" />
                <XAxis dataKey="label" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(7, 13, 30, 0.94)',
                    borderColor: 'rgba(0, 240, 255, 0.3)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f1f5f9',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="scans"
                  name="Cumulative Scans"
                  stroke="#00F0FF"
                  strokeWidth={2.4}
                  fill="url(#vxCyanGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="findings"
                  name="Detections"
                  stroke="#A78BFA"
                  strokeWidth={2.2}
                  fill="url(#vxVioletGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Assessment Overview + Recent Scan Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Security Assessment Overview */}
        <div className="lg:col-span-5 vx-glass rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Security Assessment Overview
              </h2>
              <p className="text-xs text-slate-400">Non-invasive domain posture health</p>
            </div>
            <div className="text-right">
              <span className="font-display text-2xl font-bold bg-gradient-to-r from-cyan-300 to-violet-300 bg-clip-text text-transparent">
                {stats.avgScore}%
              </span>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Avg Posture</p>
            </div>
          </div>

          <div className="space-y-3">
            {categoryCoverage.map((cat) => {
              const Icon = cat.icon;
              return (
                <div
                  key={cat.key}
                  className="rounded-xl bg-slate-900/55 border border-sky-300/10 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-200 font-medium">
                      <Icon className="h-3.5 w-3.5 text-cyan-300" />
                      {cat.label}
                    </span>
                    <span className="font-mono-code text-slate-300">
                      {cat.health}% •{' '}
                      <span className="text-slate-400">{cat.unresolved} open</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-400 transition-all duration-700"
                      style={{ width: `${cat.health}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Scan Activity */}
        <div className="lg:col-span-7 vx-glass rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Recent Scan Activity
              </h2>
              <p className="text-xs text-slate-400">Click any session to inspect telemetry & PDF</p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('history')}
              className="text-xs text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1"
            >
              View All <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {scans.slice(0, 5).map((scan) => (
              <button
                key={scan.id}
                type="button"
                onClick={() => setSelectedScan(scan)}
                className="w-full text-left rounded-xl bg-slate-900/55 hover:bg-slate-900/85 border border-sky-300/10 hover:border-cyan-400/35 p-3.5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono-code text-xs text-cyan-300">{scan.id}</span>
                    <ScanStatusBadge status={scan.status} />
                    <span className="text-[11px] text-slate-400">{scan.scanType}</span>
                  </div>
                  <p className="text-sm font-medium text-white truncate mt-1">{scan.target}</p>
                </div>

                <div className="flex items-center gap-4 shrink-0 text-xs">
                  <div className="text-right">
                    <p className="font-mono-code text-slate-200">
                      {scan.findingsCount.total} findings
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {new Date(scan.scanDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="h-9 w-9 rounded-lg bg-cyan-400/10 border border-cyan-400/25 flex items-center justify-center font-mono-code text-xs font-bold text-cyan-200">
                    {scan.checkSummary.postureScore}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Latest Vulnerability Findings */}
      <div className="vx-glass rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Latest Vulnerability Findings
            </h2>
            <p className="text-xs text-slate-400">
              Recent non-invasive security observations across monitored endpoints
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('vulnerabilities')}
            className="text-xs text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1"
          >
            All Findings <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-sky-300/12 text-slate-400 uppercase tracking-wider text-[11px]">
                <th className="pb-3 pr-4 font-medium">Severity</th>
                <th className="pb-3 pr-4 font-medium">Finding</th>
                <th className="pb-3 pr-4 font-medium">Affected Component</th>
                <th className="pb-3 pr-4 font-medium">Detected</th>
                <th className="pb-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-300/10">
              {findings.slice(0, 5).map((f) => (
                <tr
                  key={f.id}
                  onClick={() => setSelectedFinding(f)}
                  className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                >
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <SeverityBadge severity={f.severity} />
                  </td>
                  <td className="py-3 pr-4">
                    <p className="font-medium text-white">{f.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{f.category}</p>
                  </td>
                  <td className="py-3 pr-4 font-mono-code text-slate-300 max-w-[240px] truncate">
                    {f.affectedComponent}
                  </td>
                  <td className="py-3 pr-4 text-slate-400 whitespace-nowrap">
                    {new Date(f.detectionDate).toLocaleDateString()}
                  </td>
                  <td className="py-3 whitespace-nowrap">
                    <FindingStatusBadge status={f.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <FindingModal finding={selectedFinding} onClose={() => setSelectedFinding(null)} />
      <ScanDetailModal scan={selectedScan} onClose={() => setSelectedScan(null)} />
    </div>
  );
};
