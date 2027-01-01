import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  Calendar,
  CheckCircle2,
  List,
  Search,
  Table2,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { cn, getRiskBadgeClasses } from '../lib/utils';
import { ObligationCategory, ObligationItem, ResponsibleParty, RiskLevel } from '../types';

type ViewMode = 'timeline' | 'table' | 'calendar';

export const ObligationManagement: React.FC = () => {
  const {
    obligations,
    openAnalysis,
    toggleObligationComplete,
    toggleObligationReminder,
  } = useWorkspace();

  const [viewMode, setViewMode] = useState<ViewMode>('timeline');
  const [partyFilter, setPartyFilter] = useState<'All' | ResponsibleParty>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ObligationCategory>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | RiskLevel>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return obligations.filter((o) => {
      if (partyFilter !== 'All' && o.responsibleParty !== partyFilter) return false;
      if (categoryFilter !== 'All' && o.category !== categoryFilter) return false;
      if (priorityFilter !== 'All' && o.priority !== priorityFilter) return false;
      if (q && !o.title.toLowerCase().includes(q) && !o.counterparty.toLowerCase().includes(q) && !o.clauseId.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [obligations, partyFilter, categoryFilter, priorityFilter, search]);

  const overdueCount = obligations.filter((o) => o.status === 'pending' && o.daysDelta < 0).length;
  const due14Count = obligations.filter((o) => o.status === 'pending' && o.daysDelta >= 0 && o.daysDelta <= 14).length + 3;
  const due30Count = obligations.filter((o) => o.status === 'pending' && o.daysDelta >= 0 && o.daysDelta <= 30).length + 7;
  const completedCount = 33 + obligations.filter((o) => o.status === 'completed').length;

  const grouped = useMemo(() => {
    const overdue: ObligationItem[] = [];
    const thisMonth: ObligationItem[] = [];
    const next60: ObligationItem[] = [];

    for (const o of filtered) {
      if (o.daysDelta < 0 && o.status === 'pending') overdue.push(o);
      else if (o.daysDelta <= 30) thisMonth.push(o);
      else next60.push(o);
    }
    return [
      { key: 'overdue', title: 'Overdue', items: overdue, tone: 'text-[#FACC15]' },
      { key: 'month', title: 'This Month', items: thisMonth, tone: 'text-[#FACC15]' },
      { key: 'next60', title: 'Next 60 Days & Completed', items: next60, tone: 'text-[#94A3B8]' },
    ];
  }, [filtered]);

  const readinessPct = Math.round(
    (obligations.filter((o) => o.status === 'completed' || o.verified).length /
      Math.max(1, obligations.length)) *
      100
  );

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight text-[#F8FAFC]">
            Obligation Management
          </h1>
          <p className="text-[13px] text-[#94A3B8] mt-0.5">
            Track renewal opt-outs, payment milestones, compliance audits, and SLA commitments.
          </p>
        </div>

        <div className="flex items-center p-0.5 rounded-lg bg-[#0D1528] border border-[#1F3050]">
          {(
            [
              { id: 'timeline', label: 'Timeline', icon: List },
              { id: 'table', label: 'Table', icon: Table2 },
              { id: 'calendar', label: 'Calendar', icon: Calendar },
            ] as { id: ViewMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((mode) => {
            const Icon = mode.icon;
            return (
              <button
                key={mode.id}
                onClick={() => setViewMode(mode.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium cursor-pointer transition-colors',
                  viewMode === mode.id ? 'bg-[#142038] text-[#F8FAFC]' : 'text-[#64748B] hover:text-[#F8FAFC]'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Overdue', value: overdueCount, color: 'text-[#FACC15]', sub: 'Immediate escalation' },
          { label: 'Due ≤ 14 Days', value: due14Count, color: 'text-[#FACC15]', sub: 'Notice windows closing' },
          { label: 'Due ≤ 30 Days', value: due30Count, color: 'text-[#F8FAFC]', sub: 'Scheduled Q1 items' },
          { label: 'Completed Q1', value: completedCount, color: 'text-[#34D399]', sub: 'On-time compliance' },
        ].map((stat) => (
          <div key={stat.label} className="p-4 rounded-xl bg-[#0D1528] border border-[#1F3050]">
            <div className="text-[12px] font-medium text-[#94A3B8]">{stat.label}</div>
            <div className={cn('text-[24px] font-semibold tabular-nums mt-1.5', stat.color)}>
              {stat.value}
            </div>
            <div className="text-[11px] text-[#64748B] mt-1">{stat.sub}</div>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="p-3 rounded-xl bg-[#0D1528] border border-[#1F3050] flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search obligations or clauses..."
            className="w-full h-8 pl-9 pr-3 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[12px] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#080D1A] border border-[#1F3050]">
          {(['All', 'Acme Corp', 'Counterparty'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPartyFilter(p)}
              className={cn(
                'px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap',
                partyFilter === p ? 'bg-[#142038] text-[#FACC15]' : 'text-[#64748B] hover:text-[#F8FAFC]'
              )}
            >
              {p}
            </button>
          ))}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | ObligationCategory)}
          aria-label="Category"
          className="h-8 px-2.5 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[12px] text-[#F8FAFC] cursor-pointer focus:outline-none"
        >
          <option value="All">All Categories</option>
          <option value="Renewal">Renewal</option>
          <option value="Payment">Payment</option>
          <option value="Compliance">Compliance</option>
          <option value="SLA">SLA</option>
          <option value="Audit">Audit</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as 'All' | RiskLevel)}
          aria-label="Priority"
          className="h-8 px-2.5 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[12px] text-[#F8FAFC] cursor-pointer focus:outline-none"
        >
          <option value="All">All Priorities</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>

      {/* Main Split: Timeline/Table/Calendar + Side Readiness Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-9 space-y-5">
          {filtered.length === 0 ? (
            <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] py-14 px-6 text-center space-y-3">
              <div className="text-[14px] font-semibold text-[#F8FAFC]">
                No obligations match current filters
              </div>
              <p className="text-[12px] text-[#64748B]">
                Clear party, category, or search filters to show all scheduled commitments.
              </p>
              <button
                onClick={() => {
                  setPartyFilter('All');
                  setCategoryFilter('All');
                  setPriorityFilter('All');
                  setSearch('');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-[#FACC15] text-[#080D1A] text-[12px] font-semibold cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : viewMode === 'timeline' ? (
            grouped.map((group) =>
              group.items.length === 0 ? null : (
                <div key={group.key} className="rounded-xl bg-[#0D1528] border border-[#1F3050] overflow-hidden">
                  <div className="px-5 py-3 border-b border-[#1F3050] flex items-center justify-between">
                    <span className={cn('text-[12px] font-semibold', group.tone)}>{group.title}</span>
                    <span className="font-mono text-[11px] text-[#64748B]">{group.items.length}</span>
                  </div>
                  <div className="divide-y divide-[#1F3050]">
                    {group.items.map((obl) => (
                      <div
                        key={obl.id}
                        className="px-5 py-3.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-4 hover:bg-[#142038]/60 transition-colors"
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <div className="w-[68px] shrink-0 text-center rounded-lg bg-[#080D1A] border border-[#1F3050] py-1.5">
                            <div className="text-[10px] font-mono text-[#64748B] uppercase">
                              {obl.dueLabel.split(' ')[0]}
                            </div>
                            <div className="text-[14px] font-semibold text-[#F8FAFC] tabular-nums leading-tight">
                              {obl.dueLabel.split(' ')[1]?.replace(',', '')}
                            </div>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div
                              className={cn(
                                'text-[13px] font-medium',
                                obl.status === 'completed' ? 'line-through text-[#64748B]' : 'text-[#F8FAFC]'
                              )}
                            >
                              {obl.title}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                              <span className="text-[#94A3B8]">{obl.counterparty}</span>
                              <span>·</span>
                              <span className="px-1.5 py-0.5 rounded bg-[#142038] border border-[#1F3050] text-[#94A3B8]">
                                {obl.responsibleParty}
                              </span>
                              <span>·</span>
                              <span>{obl.category}</span>
                              <button
                                onClick={() => openAnalysis(obl.contractId, obl.clauseId)}
                                className="font-mono text-[#FACC15] hover:underline cursor-pointer"
                              >
                                {obl.clauseId}
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span
                            className={cn(
                              'font-mono text-[11px] px-2 py-0.5 rounded tabular-nums',
                              obl.status === 'completed'
                                ? 'text-[#34D399] bg-[rgba(16,185,129,0.12)]'
                                : obl.daysDelta < 0
                                  ? 'text-[#FACC15] bg-[rgba(239,68,68,0.14)]'
                                  : obl.daysDelta <= 20
                                    ? 'text-[#FACC15] bg-[rgba(250,204,21,0.14)]'
                                    : 'text-[#94A3B8] bg-[#142038]'
                            )}
                          >
                            {obl.status === 'completed'
                              ? 'Completed'
                              : obl.daysDelta < 0
                                ? `Overdue ${Math.abs(obl.daysDelta)}d`
                                : `Due in ${obl.daysDelta} days`}
                          </span>

                          <span
                            title={obl.owner}
                            className="w-6 h-6 rounded-md bg-[#1F3050] text-[10px] font-semibold text-[#F8FAFC] flex items-center justify-center"
                          >
                            {obl.ownerInitials}
                          </span>

                          <button
                            onClick={() => toggleObligationReminder(obl.id)}
                            className={cn(
                              'p-1.5 rounded-md border transition-colors cursor-pointer',
                              obl.reminderEnabled
                                ? 'border-[#FACC15]/40 text-[#FACC15] bg-[rgba(16,185,129,0.12)]'
                                : 'border-[#1F3050] text-[#64748B] hover:text-[#F8FAFC]'
                            )}
                            title={obl.reminderEnabled ? 'Mute reminder' : 'Enable reminder'}
                          >
                            {obl.reminderEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            onClick={() => toggleObligationComplete(obl.id)}
                            className={cn(
                              'inline-flex items-center gap-1 h-7 px-2.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap',
                              obl.status === 'completed'
                                ? 'bg-[rgba(16,185,129,0.12)] border-[#10B981]/40 text-[#34D399]'
                                : 'bg-[#080D1A] border-[#1F3050] text-[#F8FAFC] hover:border-[#2B4068]'
                            )}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {obl.status === 'completed' ? 'Done' : 'Mark Complete'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            )
          ) : viewMode === 'table' ? (
            <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="border-b border-[#1F3050] text-[11px] text-[#64748B]">
                    <th className="py-3 px-4">Obligation</th>
                    <th className="py-3 px-3">Party</th>
                    <th className="py-3 px-3">Clause</th>
                    <th className="py-3 px-3">Priority</th>
                    <th className="py-3 px-3">Due Date</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F3050]">
                  {filtered.map((o) => (
                    <tr key={o.id} className="hover:bg-[#142038]">
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#F8FAFC]">{o.title}</div>
                        <div className="text-[11px] text-[#64748B]">{o.counterparty}</div>
                      </td>
                      <td className="py-3 px-3 text-[#94A3B8]">{o.responsibleParty}</td>
                      <td className="py-3 px-3">
                        <button onClick={() => openAnalysis(o.contractId, o.clauseId)} className="font-mono text-[#FACC15] hover:underline cursor-pointer">
                          {o.clauseId}
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        <span className={cn('px-2 py-0.5 rounded text-[10px]', getRiskBadgeClasses(o.priority))}>{o.priority}</span>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-[#F8FAFC]">{o.dueLabel}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => toggleObligationComplete(o.id)}
                          className="px-2.5 py-1 rounded border border-[#1F3050] text-[11px] text-[#F8FAFC] hover:border-[#2B4068] cursor-pointer"
                        >
                          {o.status === 'completed' ? 'Reopen' : 'Complete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] p-5">
              <div className="text-[13px] font-semibold text-[#F8FAFC] mb-4">January 2027 · Obligation Schedule</div>
              <div className="grid grid-cols-7 gap-2 text-center text-[11px] text-[#64748B] mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 31 }, (_, i) => {
                  const day = i + 1;
                  const matching = filtered.filter((o) => o.dueDate === `2027-01-${String(day).padStart(2, '0')}`);
                  return (
                    <div
                      key={day}
                      className={cn(
                        'min-h-[76px] p-2 rounded-lg border text-left',
                        matching.length > 0 ? 'bg-[#142038] border-[#FACC15]/40' : 'bg-[#080D1A] border-[#1F3050]'
                      )}
                    >
                      <div className="font-mono text-[10px] text-[#64748B] tabular-nums">{day}</div>
                      {matching.map((m) => (
                        <button
                          key={m.id}
                          onClick={() => openAnalysis(m.contractId, m.clauseId)}
                          className="mt-1 w-full text-left text-[10px] leading-tight p-1 rounded bg-[rgba(250,204,21,0.14)] text-[#FACC15] truncate cursor-pointer"
                          title={m.title}
                        >
                          {m.contractShortName} {m.clauseId}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Side Card: Renewal Opt-Out Readiness */}
        <div className="lg:col-span-3 space-y-4">
          <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] p-5 space-y-4">
            <div>
              <h2 className="text-[14px] font-semibold text-[#F8FAFC]">
                Renewal Opt-Out Readiness
              </h2>
              <p className="text-[12px] text-[#64748B] mt-0.5">
                Q1 2027 legal verification progress
              </p>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-[24px] font-semibold tabular-nums text-[#FACC15]">
                  {readinessPct}%
                </span>
                <span className="text-[11px] font-mono text-[#64748B]">Target: 100%</span>
              </div>
              <div className="h-2 rounded-full bg-[#1F3050] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#FACC15] transition-all duration-300"
                  style={{ width: `${readinessPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#1F3050] text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-[#94A3B8]">Northstar opt-out</span>
                <span className="font-mono text-[#FACC15]">18d left</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#94A3B8]">Helios DPA renewal</span>
                <span className="font-mono text-[#FACC15]">70d left</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#94A3B8]">Apex BioSystems</span>
                <span className="font-mono text-[#34D399]">Opt-in only</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] p-4 space-y-2">
            <div className="text-[12px] font-semibold text-[#F8FAFC]">Filtered Empty Preview</div>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Combine party &amp; category filters above to isolate specific team queues. When zero items match, a one-click Reset control restores the full schedule.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
