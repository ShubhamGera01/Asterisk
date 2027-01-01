import React, { useMemo, useState } from 'react';
import {
  FileSearch,
  FileText,
  GitCompare,
  LayoutDashboard,
  ListChecks,
  MessageSquareText,
  Search,
  Settings,
  Upload,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { cn, getRiskBadgeClasses } from '../lib/utils';
import { ScreenId } from '../types';

const QUICK_ROUTES: { id: ScreenId; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview Dashboard', hint: 'Portfolio KPIs & alerts', icon: LayoutDashboard },
  { id: 'contracts', label: 'Contract Repository', hint: 'Search & compare agreements', icon: FileText },
  { id: 'upload', label: 'Upload Contract', hint: 'Run AI extraction pipeline', icon: Upload },
  { id: 'analysis', label: 'AI Contract Analysis', hint: '3-column PDF & clause workspace', icon: FileSearch },
  { id: 'obligations', label: 'Obligation Management', hint: 'Renewal timeline & reminders', icon: ListChecks },
  { id: 'compare', label: 'Compare Versions', hint: 'Side-by-side redline diff', icon: GitCompare },
  { id: 'assistant', label: 'AI Contract Assistant', hint: 'Live citation-grounded Q&A', icon: MessageSquareText },
  { id: 'settings', label: 'Settings', hint: 'Policies, alerts & audit log', icon: Settings },
];

export const CommandPalette: React.FC = () => {
  const {
    commandOpen,
    setCommandOpen,
    contracts,
    obligations,
    setActiveScreen,
    openAnalysis,
  } = useWorkspace();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const routes = QUICK_ROUTES.filter(
      (r) => !q || r.label.toLowerCase().includes(q) || r.hint.toLowerCase().includes(q)
    );
    const matchedContracts = contracts.filter(
      (c) =>
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.counterparty.toLowerCase().includes(q) ||
        c.type.toLowerCase().includes(q)
    );
    const matchedObligations = obligations
      .filter(
        (o) =>
          q.length > 0 &&
          (o.title.toLowerCase().includes(q) ||
            o.clauseId.toLowerCase().includes(q) ||
            o.counterparty.toLowerCase().includes(q))
      )
      .slice(0, 4);
    return { routes, matchedContracts, matchedObligations };
  }, [query, contracts, obligations]);

  if (!commandOpen) return null;

  const close = () => {
    setCommandOpen(false);
    setQuery('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-start justify-center pt-[14vh] px-4"
      onClick={close}
    >
      <div
        className="w-full max-w-[600px] bg-[#0D1528] border border-[#2B4068] rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.45)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 h-12 border-b border-[#1F3050]">
          <Search className="w-4 h-4 text-[#64748B] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to contract, clause (§4.2), obligation, or screen..."
            className="w-full bg-transparent text-[13px] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
          />
          <button
            onClick={close}
            className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#142038] text-[#94A3B8] border border-[#1F3050] cursor-pointer"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2 space-y-3">
          {results.matchedContracts.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-medium text-[#64748B]">Contracts</div>
              {results.matchedContracts.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    openAnalysis(c.id, c.keyTerms[0]?.clauseId);
                    close();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg hover:bg-[#142038] text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#F8FAFC] truncate">
                      {c.counterparty} — {c.title}
                    </div>
                    <div className="text-[11px] text-[#64748B] font-mono">
                      {c.version} · {c.annualValueLabel} · Exp {c.expiryDate}
                    </div>
                  </div>
                  <span className={cn('text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0', getRiskBadgeClasses(c.riskLevel))}>
                    {c.riskScore}/100
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.matchedObligations.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-medium text-[#64748B]">Obligations</div>
              {results.matchedObligations.map((o) => (
                <button
                  key={o.id}
                  onClick={() => {
                    openAnalysis(o.contractId, o.clauseId);
                    close();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg hover:bg-[#142038] text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] text-[#F8FAFC] truncate">{o.title}</div>
                    <div className="text-[11px] text-[#64748B] font-mono">{o.counterparty} · {o.clauseId}</div>
                  </div>
                  <span className="text-[11px] font-mono text-[#94A3B8] shrink-0">{o.dueLabel}</span>
                </button>
              ))}
            </div>
          )}

          {results.routes.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-medium text-[#64748B]">Screens</div>
              {results.routes.map((r) => {
                const Icon = r.icon;
                return (
                  <button
                    key={r.id}
                    onClick={() => {
                      setActiveScreen(r.id);
                      close();
                    }}
                    className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg hover:bg-[#142038] text-left cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-[#64748B] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <span className="text-[13px] text-[#F8FAFC]">{r.label}</span>
                      <span className="text-[11px] text-[#64748B] ml-2">{r.hint}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {results.routes.length === 0 &&
            results.matchedContracts.length === 0 &&
            results.matchedObligations.length === 0 && (
              <div className="py-10 text-center text-[12px] text-[#64748B]">
                No matches found for &ldquo;{query}&rdquo;.
              </div>
            )}
        </div>
      </div>
    </div>
  );
};
