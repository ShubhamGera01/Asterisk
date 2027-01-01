import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AI_OBSERVATIONS,
  RENEWAL_EXPOSURE_QUARTERS,
  RISK_DISTRIBUTION_DATA,
} from '../data/mockData';
import { useWorkspace } from '../context/WorkspaceContext';
import { cn, getRiskBadgeClasses } from '../lib/utils';

type Timeframe = '30d' | 'quarter' | 'year';

export const OverviewDashboard: React.FC = () => {
  const {
    contracts,
    obligations,
    riskFlags,
    auditLogs,
    setActiveScreen,
    openAnalysis,
    toggleObligationComplete,
  } = useWorkspace();

  const [timeframe, setTimeframe] = useState<Timeframe>('quarter');

  const highRiskCount = useMemo(
    () => 10 + riskFlags.filter((f) => f.severity === 'High' && f.status === 'open').length,
    [riskFlags]
  );

  const pendingOblCount = useMemo(
    () => 20 + obligations.filter((o) => o.status === 'pending').length,
    [obligations]
  );

  const renewalsSoonCount = useMemo(
    () => 6 + contracts.filter((c) => c.renewalDays !== null && c.renewalDays <= 30).length,
    [contracts]
  );

  const attentionObligations = useMemo(
    () =>
      obligations
        .filter((o) => o.status === 'pending')
        .sort((a, b) => a.daysDelta - b.daysDelta)
        .slice(0, 5),
    [obligations]
  );

  const timeframeMultiplier = timeframe === '30d' ? 0.65 : timeframe === 'year' ? 1.25 : 1;
  const chartData = useMemo(
    () =>
      RENEWAL_EXPOSURE_QUARTERS.map((q) => ({
        ...q,
        exposure: Math.round(q.exposure * timeframeMultiplier),
      })),
    [timeframeMultiplier]
  );

  const upcomingDeadlines = useMemo(
    () =>
      obligations
        .filter((o) => o.status === 'pending' && o.daysDelta >= 0)
        .sort((a, b) => a.daysDelta - b.daysDelta)
        .slice(0, 4),
    [obligations]
  );

  const kpis = [
    {
      label: 'Active Contracts',
      value: String(137 + contracts.length),
      delta: '+8% vs prior',
      tone: 'text-[#34D399]',
      onClick: () => setActiveScreen('contracts'),
    },
    {
      label: 'Annual Contract Value',
      value: '$18.4M',
      delta: '+$1.1M YoY',
      tone: 'text-[#94A3B8]',
      onClick: () => setActiveScreen('contracts'),
    },
    {
      label: 'Renewals ≤ 30 Days',
      value: String(renewalsSoonCount),
      delta: 'Opt-out active',
      tone: 'text-[#FBBF24]',
      dot: '#F59E0B',
      onClick: () => openAnalysis('northstar-msa', '§4.2'),
    },
    {
      label: 'High-Risk Flags',
      value: String(highRiskCount),
      delta: 'Action required',
      tone: 'text-[#F87171]',
      dot: '#EF4444',
      onClick: () => openAnalysis('northstar-msa', '§9.4'),
    },
    {
      label: 'Pending Obligations',
      value: String(pendingOblCount),
      delta: '2 overdue',
      tone: 'text-[#94A3B8]',
      onClick: () => setActiveScreen('obligations'),
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight text-[#F8FAFC]">
            Overview Dashboard
          </h1>
          <p className="text-[13px] text-[#94A3B8] mt-0.5">
            Portfolio exposure, renewal alerts, and verified AI findings across 142 agreements.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center p-0.5 rounded-lg bg-[#0D1528] border border-[#1F3050]">
            {(
              [
                { id: '30d', label: 'Last 30 Days' },
                { id: 'quarter', label: 'Quarter' },
                { id: 'year', label: 'Year' },
              ] as { id: Timeframe; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setTimeframe(opt.id)}
                className={cn(
                  'px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                  timeframe === opt.id
                    ? 'bg-[#142038] text-[#F8FAFC]'
                    : 'text-[#64748B] hover:text-[#F8FAFC]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setActiveScreen('upload')}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] text-[#080D1A] text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            Upload Contract
          </button>
        </div>
      </div>

      {/* 5-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            onClick={kpi.onClick}
            className="text-left p-4 rounded-xl bg-[#0D1528] border border-[#1F3050] hover:border-[#2B4068] hover:bg-[#142038]/70 transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#94A3B8] truncate">{kpi.label}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#2B4068] group-hover:text-[#FACC15] transition-colors shrink-0" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-[24px] font-semibold tracking-tight text-[#F8FAFC] tabular-nums leading-none">
                {kpi.value}
              </span>
              {kpi.dot && (
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: kpi.dot }}
                  aria-hidden="true"
                />
              )}
            </div>
            <div className={cn('mt-2 text-[11px] font-medium tabular-nums', kpi.tone)}>
              {kpi.delta}
            </div>
          </button>
        ))}
      </div>

      {/* 2-Column Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 p-5 rounded-xl bg-[#0D1528] border border-[#1F3050] flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-[14px] font-semibold text-[#F8FAFC]">
                Renewal Value Exposure by Quarter
              </h2>
              <p className="text-[12px] text-[#64748B] mt-0.5">
                Active renewal window highlighted in gold · USD annual recurring commitment
              </p>
            </div>
            <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
              FY 2027–2028
            </span>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#1F3050" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="quarter"
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#1F3050' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : `$${Math.round(v / 1000)}K`
                  }
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  contentStyle={{
                    backgroundColor: '#142038',
                    border: '1px solid #2B4068',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                  formatter={(value: unknown) => [
                    `$${Number(value ?? 0).toLocaleString()}`,
                    'Renewal Exposure',
                  ]}
                />
                <Bar dataKey="exposure" radius={[4, 4, 0, 0]} maxBarSize={48}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.quarter}
                      fill={entry.active ? '#FACC15' : '#2563EB'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 p-5 rounded-xl bg-[#0D1528] border border-[#1F3050] flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-[14px] font-semibold text-[#F8FAFC]">Risk Distribution</h2>
              <p className="text-[12px] text-[#64748B] mt-0.5">142 active repository records</p>
            </div>
          </div>

          <div className="h-[170px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={RISK_DISTRIBUTION_DATA}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={74}
                  paddingAngle={2}
                  stroke="#0D1528"
                  strokeWidth={2}
                >
                  {RISK_DISTRIBUTION_DATA.map((seg) => (
                    <Cell key={seg.name} fill={seg.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#142038',
                    border: '1px solid #2B4068',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[22px] font-semibold text-[#F8FAFC] tabular-nums leading-none">
                142
              </span>
              <span className="text-[11px] text-[#64748B] mt-1">Scored</span>
            </div>
          </div>

          <div className="mt-auto pt-3 space-y-2.5 border-t border-[#1F3050]">
            {RISK_DISTRIBUTION_DATA.map((row) => (
              <div key={row.name} className="flex items-center justify-between text-[12px]">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: row.color }}
                  />
                  <span className="text-[#94A3B8]">{row.name}</span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="font-semibold text-[#F8FAFC]">{row.value}</span>
                  <span className="text-[#64748B] font-mono text-[11px] w-9 text-right">
                    {Math.round((row.value / 142) * 100)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2-Column Operational Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Obligations Requiring Attention */}
        <div className="lg:col-span-7 rounded-xl bg-[#0D1528] border border-[#1F3050] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#1F3050] flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-semibold text-[#F8FAFC]">
                Obligations Requiring Attention
              </h2>
              <p className="text-[12px] text-[#64748B] mt-0.5">
                Overdue and upcoming commitments across active MSAs and vendor agreements
              </p>
            </div>
            <button
              onClick={() => setActiveScreen('obligations')}
              className="text-[12px] font-medium text-[#FACC15] hover:text-[#E4E4E7] whitespace-nowrap cursor-pointer"
            >
              View timeline →
            </button>
          </div>

          <div className="divide-y divide-[#1F3050] flex-1">
            {attentionObligations.map((obl) => (
              <div
                key={obl.id}
                className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#142038]/70 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    onClick={() => toggleObligationComplete(obl.id)}
                    className="mt-0.5 text-[#2B4068] hover:text-[#34D399] transition-colors cursor-pointer shrink-0"
                    title="Mark obligation complete"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openAnalysis(obl.contractId, obl.clauseId)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="text-[13px] font-medium text-[#F8FAFC] truncate hover:text-[#FACC15] transition-colors">
                      {obl.title}
                    </div>
                    <div className="text-[11px] text-[#64748B] mt-0.5 flex items-center gap-2">
                      <span className="truncate">{obl.counterparty}</span>
                      <span>·</span>
                      <span>{obl.responsibleParty}</span>
                      <span>·</span>
                      <span className="font-mono text-[#94A3B8]">{obl.clauseId}</span>
                    </div>
                  </button>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={cn(
                      'font-mono text-[11px] px-2 py-0.5 rounded tabular-nums',
                      obl.daysDelta < 0
                        ? 'text-[#FACC15] bg-[rgba(239,68,68,0.14)]'
                        : obl.daysDelta <= 20
                          ? 'text-[#FACC15] bg-[rgba(250,204,21,0.14)]'
                          : 'text-[#94A3B8] bg-[#142038]'
                    )}
                  >
                    {obl.daysDelta < 0 ? `${Math.abs(obl.daysDelta)}d overdue` : `${obl.daysDelta}d left`}
                  </span>
                  <span
                    title={obl.owner}
                    className="w-6 h-6 rounded-md bg-[#1F3050] text-[10px] font-semibold text-[#F8FAFC] flex items-center justify-center"
                  >
                    {obl.ownerInitials}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI-Generated Observations */}
        <div className="lg:col-span-5 rounded-xl bg-[#0D1528] border border-[#1F3050] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#1F3050]">
            <h2 className="text-[14px] font-semibold text-[#F8FAFC]">
              AI-Generated Observations
            </h2>
            <p className="text-[12px] text-[#64748B] mt-0.5">
              Verified insights grounded directly in clause citations
            </p>
          </div>

          <div className="divide-y divide-[#1F3050] flex-1">
            {AI_OBSERVATIONS.map((obs) => (
              <div key={obs.id} className="px-5 py-4 hover:bg-[#142038]/60 transition-colors">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <button
                    onClick={() => openAnalysis(obs.contractId, obs.clauseId)}
                    className="font-mono text-[11px] px-2 py-0.5 rounded bg-[rgba(250,204,21,0.14)] text-[#FACC15] hover:bg-[rgba(250,204,21,0.24)] transition-colors cursor-pointer"
                  >
                    {obs.citation}
                  </button>
                  <span className="text-[11px] font-mono text-[#34D399]">{obs.confidence}</span>
                </div>
                <div className="text-[13px] font-medium text-[#F8FAFC]">{obs.title}</div>
                <p className="text-[12px] text-[#94A3B8] mt-1 leading-relaxed">{obs.detail}</p>
                <div className="mt-2.5 flex items-center justify-between">
                  <span className={cn('text-[11px] font-medium px-2 py-0.5 rounded', getRiskBadgeClasses(obs.severity))}>
                    {obs.severity} Priority
                  </span>
                  <button
                    onClick={() => openAnalysis(obs.contractId, obs.clauseId)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#FACC15] hover:text-[#E4E4E7] cursor-pointer"
                  >
                    Review Flag
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Strip: Upcoming Deadlines & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 rounded-xl bg-[#0D1528] border border-[#1F3050] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1F3050] flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#94A3B8]" />
            <h2 className="text-[13px] font-semibold text-[#F8FAFC]">Upcoming Deadlines</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1F3050] text-[11px] font-medium text-[#64748B]">
                  <th className="py-2.5 px-5">Agreement</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Clause</th>
                  <th className="py-2.5 px-5 text-right">Due Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F3050] text-[12px]">
                {upcomingDeadlines.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => openAnalysis(d.contractId, d.clauseId)}
                    className="hover:bg-[#142038] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-5 font-medium text-[#F8FAFC] truncate max-w-[180px]">
                      {d.contractShortName}
                    </td>
                    <td className="py-2.5 px-3 text-[#94A3B8]">{d.category}</td>
                    <td className="py-2.5 px-3 font-mono text-[#94A3B8]">{d.clauseId}</td>
                    <td className="py-2.5 px-5 text-right font-mono text-[#F8FAFC] tabular-nums whitespace-nowrap">
                      {d.dueLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl bg-[#0D1528] border border-[#1F3050] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#1F3050] flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-[#F8FAFC]">Recent Contract Activity</h2>
            <button
              onClick={() => setActiveScreen('settings')}
              className="text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              Audit log →
            </button>
          </div>
          <div className="divide-y divide-[#1F3050]">
            {auditLogs.slice(0, 4).map((log) => (
              <div key={log.id} className="px-5 py-2.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[12px] text-[#F8FAFC] truncate">
                    <span className="font-medium">{log.actor}</span>{' '}
                    <span className="text-[#94A3B8]">{log.action}</span>
                  </div>
                  <div className="text-[11px] text-[#64748B] font-mono mt-0.5 truncate">
                    {log.target}
                  </div>
                </div>
                <span className="font-mono text-[10px] text-[#64748B] whitespace-nowrap shrink-0 mt-0.5">
                  {log.timestamp.replace(' UTC', '')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
