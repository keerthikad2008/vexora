import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { useVexora } from '../context/VexoraContext';

const SEVERITY_COLORS: Record<string, string> = {
  Critical: '#FB7185',
  High: '#FB923C',
  Medium: '#FBBF24',
  Low: '#38BDF8',
};

export const AnalyticsPage: React.FC = () => {
  const { scans, findings } = useVexora();
  const [timeframe, setTimeframe] = useState<'7D' | '30D' | '90D'>('30D');

  const analytics = useMemo(() => {
    const totalScans = scans.length;
    const successfulScans = scans.filter((s) => s.status !== 'Cancelled').length;
    const successRate = totalScans > 0 ? Math.round((successfulScans / totalScans) * 100) : 100;

    const resolvedCount = findings.filter((f) => f.status === 'Resolved' || f.status === 'Mitigated').length;
    const remediationRate =
      findings.length > 0 ? Math.round((resolvedCount / findings.length) * 100) : 100;

    const activeScans = scans.filter((s) => s.status !== 'Cancelled');
    const avgScore =
      activeScans.length > 0
        ? Math.round(
            activeScans.reduce((sum, s) => sum + s.checkSummary.postureScore, 0) /
              activeScans.length
          )
        : 86;

    const distribution = (['Critical', 'High', 'Medium', 'Low'] as const).map((sev) => ({
      name: sev,
      value: findings.filter((f) => f.severity === sev).length,
      color: SEVERITY_COLORS[sev],
    }));

    const severityComparison = (['Critical', 'High', 'Medium', 'Low'] as const).map((sev) => {
      const list = findings.filter((f) => f.severity === sev);
      return {
        severity: sev,
        Active: list.filter((f) => f.status === 'Open' || f.status === 'In Review').length,
        Resolved: list.filter((f) => f.status === 'Resolved' || f.status === 'Mitigated').length,
      };
    });

    const scanTimelineBase =
      timeframe === '7D'
        ? [
            { date: 'Dec 10', scans: 1, score: 82 },
            { date: 'Dec 11', scans: 1, score: 83 },
            { date: 'Dec 12', scans: 2, score: 85 },
            { date: 'Dec 13', scans: 3, score: 80 },
            { date: 'Dec 14', scans: 3, score: 84 },
            { date: 'Dec 15', scans: 4, score: 78 },
            { date: 'Dec 16', scans: Math.max(4, totalScans), score: avgScore },
          ]
        : timeframe === '30D'
          ? [
              { date: 'Nov 20', scans: 1, score: 68 },
              { date: 'Nov 26', scans: 2, score: 72 },
              { date: 'Dec 02', scans: 3, score: 76 },
              { date: 'Dec 08', scans: 4, score: 81 },
              { date: 'Dec 12', scans: 5, score: 83 },
              { date: 'Dec 16', scans: Math.max(6, totalScans), score: avgScore },
            ]
          : [
              { date: 'Oct', scans: 4, score: 62 },
              { date: 'Nov', scans: 9, score: 74 },
              { date: 'Dec', scans: Math.max(12, totalScans + 6), score: avgScore },
            ];

    return {
      totalScans,
      successfulScans,
      successRate,
      remediationRate,
      avgScore,
      distribution,
      severityComparison,
      scanTimelineBase,
    };
  }, [scans, findings, timeframe]);

  return (
    <div className="space-y-6 vx-page-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Security Analytics
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Deep telemetry across vulnerability distribution, remediation velocity, and scan reliability.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-900/75 border border-sky-300/15 p-1">
          {(['7D', '30D', '90D'] as const).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                timeframe === tf
                  ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* Security Improvement & Reliability Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="vx-glass vx-glass-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 uppercase tracking-wider">
              Scan Success Rate
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-300" />
          </div>
          <p className="font-display text-3xl font-bold text-white mt-2">
            <AnimatedCounter value={analytics.successRate} suffix="%" />
          </p>
          <p className="text-xs text-slate-400 mt-2">
            {analytics.successfulScans} of {analytics.totalScans} scans finalized without abort
          </p>
        </div>

        <div className="vx-glass vx-glass-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 uppercase tracking-wider">
              Remediation Progress
            </span>
            <TrendingUp className="h-5 w-5 text-cyan-300" />
          </div>
          <p className="font-display text-3xl font-bold text-white mt-2">
            <AnimatedCounter value={analytics.remediationRate} suffix="%" />
          </p>
          <p className="text-xs text-slate-400 mt-2">
            Mitigated or resolved across all findings
          </p>
        </div>

        <div className="vx-glass vx-glass-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 uppercase tracking-wider">
              Mean Posture Score
            </span>
            <Award className="h-5 w-5 text-violet-300" />
          </div>
          <p className="font-display text-3xl font-bold text-white mt-2">
            <AnimatedCounter value={analytics.avgScore} suffix="/100" />
          </p>
          <p className="text-xs text-emerald-300 mt-2">+14 pts improvement vs baseline</p>
        </div>

        <div className="vx-glass vx-glass-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 uppercase tracking-wider">
              Header Compliance
            </span>
            <ShieldCheck className="h-5 w-5 text-sky-300" />
          </div>
          <p className="font-display text-3xl font-bold text-white mt-2">
            <AnimatedCounter value={74} suffix="%" />
          </p>
          <p className="text-xs text-slate-400 mt-2">
            CSP, HSTS & framing protections verified
          </p>
        </div>
      </div>

      {/* Top Row: Distribution Donut + Scan History Line Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Donut Chart */}
        <div className="lg:col-span-5 vx-glass rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-white">
            Vulnerability Distribution
          </h2>
          <p className="text-xs text-slate-400 mb-3">Proportion by severity classification</p>

          <div className="relative h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.distribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="rgba(4,8,20,0.9)"
                  strokeWidth={2}
                >
                  {analytics.distribution.map((entry) => (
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
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Scan History Line / Area Chart */}
        <div className="lg:col-span-7 vx-glass rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Scan History & Posture Trend ({timeframe})
              </h2>
              <p className="text-xs text-slate-400">
                Scan volume alongside average posture hardening score
              </p>
            </div>
            <Activity className="h-4 w-4 text-cyan-300" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={analytics.scanTimelineBase}
                margin={{ top: 10, right: 14, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="vxAnalyticsScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00F0FF" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#00F0FF" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="vxAnalyticsScans" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(125, 211, 252, 0.08)" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(7, 13, 30, 0.94)',
                    borderColor: 'rgba(0, 240, 255, 0.3)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f1f5f9',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="score"
                  name="Posture Score"
                  stroke="#00F0FF"
                  strokeWidth={2.4}
                  fill="url(#vxAnalyticsScore)"
                />
                <Area
                  type="monotone"
                  dataKey="scans"
                  name="Total Scans"
                  stroke="#A78BFA"
                  strokeWidth={2.2}
                  fill="url(#vxAnalyticsScans)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Severity Comparison Bar Chart */}
      <div className="vx-glass rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Severity Comparison: Active vs. Resolved Findings
            </h2>
            <p className="text-xs text-slate-400">
              Comparing open risk exposure against mitigated & resolved items per severity tier
            </p>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={analytics.severityComparison}
              margin={{ top: 10, right: 16, left: -14, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(125, 211, 252, 0.08)" />
              <XAxis dataKey="severity" stroke="#94a3b8" fontSize={12} tickLine={false} />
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
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar
                dataKey="Active"
                name="Active (Open / In Review)"
                fill="#8B5CF6"
                radius={[8, 8, 0, 0]}
                barSize={32}
              />
              <Bar
                dataKey="Resolved"
                name="Mitigated / Resolved"
                fill="#00F0FF"
                radius={[8, 8, 0, 0]}
                barSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
