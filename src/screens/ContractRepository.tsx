import React, { useMemo, useState } from 'react';
import {
  GitCompare,
  LayoutGrid,
  List,
  MoreHorizontal,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { cn, getRiskBadgeClasses, getRiskBarColor } from '../lib/utils';
import { AgreementType, ContractStatus, RiskLevel } from '../types';

export const ContractRepository: React.FC = () => {
  const { contracts, openAnalysis, openCompare, openAssistant } = useWorkspace();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | AgreementType>('All');
  const [riskFilter, setRiskFilter] = useState<'All' | RiskLevel>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ContractStatus>('All');
  const [renewalWindow, setRenewalWindow] = useState<'All' | '30d' | '90d'>('All');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [selectedIds, setSelectedIds] = useState<string[]>(['northstar-msa', 'apex-saas']);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<'normal' | 'empty' | 'skeleton'>('normal');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contracts.filter((c) => {
      if (q && !c.title.toLowerCase().includes(q) && !c.counterparty.toLowerCase().includes(q)) {
        return false;
      }
      if (typeFilter !== 'All' && c.type !== typeFilter) return false;
      if (riskFilter !== 'All' && c.riskLevel !== riskFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (renewalWindow === '30d' && (c.renewalDays === null || c.renewalDays > 30)) return false;
      if (renewalWindow === '90d' && (c.renewalDays === null || c.renewalDays > 90)) return false;
      return true;
    });
  }, [contracts, search, typeFilter, riskFilter, statusFilter, renewalWindow]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('All');
    setRiskFilter('All');
    setStatusFilter('All');
    setRenewalWindow('All');
    setPreviewState('normal');
  };

  const showEmpty = previewState === 'empty' || (previewState === 'normal' && filtered.length === 0);

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight text-[#F8FAFC]">
            Contract Repository
          </h1>
          <p className="text-[13px] text-[#94A3B8] mt-0.5">
            {contracts.length} priority agreements indexed · Click any row to open AI Analysis.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 rounded-lg bg-[#0D1528] border border-[#1F3050]">
            <button
              onClick={() => setViewMode('table')}
              className={cn(
                'p-1.5 rounded-md cursor-pointer transition-colors',
                viewMode === 'table' ? 'bg-[#142038] text-[#F8FAFC]' : 'text-[#64748B] hover:text-[#F8FAFC]'
              )}
              aria-label="Table view"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={cn(
                'p-1.5 rounded-md cursor-pointer transition-colors',
                viewMode === 'grid' ? 'bg-[#142038] text-[#F8FAFC]' : 'text-[#64748B] hover:text-[#F8FAFC]'
              )}
              aria-label="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-3 rounded-xl bg-[#0D1528] border border-[#1F3050] flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (previewState !== 'normal') setPreviewState('normal');
            }}
            placeholder="Filter by agreement title or counterparty..."
            className="w-full h-8 pl-9 pr-3 rounded-lg bg-[#080D1A] border border-[#1F3050] focus:border-[#2B4068] text-[12px] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'All' | AgreementType)}
          aria-label="Agreement Type"
          className="h-8 px-2.5 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[12px] text-[#F8FAFC] focus:outline-none cursor-pointer"
        >
          <option value="All">All Types</option>
          <option value="SaaS">SaaS</option>
          <option value="Vendor">Vendor</option>
          <option value="DPA">DPA</option>
          <option value="NDA">NDA</option>
        </select>

        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value as 'All' | RiskLevel)}
          aria-label="Risk Level"
          className="h-8 px-2.5 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[12px] text-[#F8FAFC] focus:outline-none cursor-pointer"
        >
          <option value="All">All Risk Levels</option>
          <option value="High">High Risk</option>
          <option value="Medium">Medium Risk</option>
          <option value="Low">Low Risk</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | ContractStatus)}
          aria-label="Status"
          className="h-8 px-2.5 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[12px] text-[#F8FAFC] focus:outline-none cursor-pointer"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="In Review">In Review</option>
          <option value="Renewal Window">Renewal Window</option>
          <option value="Executed">Executed</option>
        </select>

        <select
          value={renewalWindow}
          onChange={(e) => setRenewalWindow(e.target.value as 'All' | '30d' | '90d')}
          aria-label="Renewal Window"
          className="h-8 px-2.5 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[12px] text-[#F8FAFC] focus:outline-none cursor-pointer"
        >
          <option value="All">Any Renewal</option>
          <option value="30d">Renewing ≤ 30d</option>
          <option value="90d">Renewing ≤ 90d</option>
        </select>

        {(search || typeFilter !== 'All' || riskFilter !== 'All' || statusFilter !== 'All' || renewalWindow !== 'All') && (
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12px] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#142038] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedIds.length > 0 && (
        <div className="px-4 py-2.5 rounded-xl bg-[rgba(16,185,129,0.12)] border border-[#FACC15]/30 flex flex-wrap items-center justify-between gap-3">
          <div className="text-[12px] text-[#F8FAFC] font-medium tabular-nums">
            {selectedIds.length} selected
            <span className="text-[#94A3B8] font-normal ml-2">
              {selectedIds.length === 2
                ? 'Ready for side-by-side redline comparison.'
                : 'Select 2 agreements to compare versions.'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 text-[12px] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              Clear
            </button>
            <button
              onClick={() => openCompare(selectedIds[0] || 'northstar-msa')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] text-[#080D1A] text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <GitCompare className="w-3.5 h-3.5" />
              {selectedIds.length} selected — Compare Versions
            </button>
          </div>
        </div>
      )}

      {/* Main Content Surface */}
      <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] overflow-hidden">
        {previewState === 'skeleton' ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="grid grid-cols-12 gap-4 items-center py-2">
                <div className="col-span-4 h-4 rounded skeleton-shimmer" />
                <div className="col-span-1 h-4 rounded skeleton-shimmer" />
                <div className="col-span-2 h-4 rounded skeleton-shimmer" />
                <div className="col-span-2 h-4 rounded skeleton-shimmer" />
                <div className="col-span-2 h-4 rounded skeleton-shimmer" />
                <div className="col-span-1 h-4 rounded skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : showEmpty ? (
          <div className="py-16 px-6 text-center space-y-3">
            <div className="w-10 h-10 rounded-lg bg-[#142038] border border-[#1F3050] mx-auto flex items-center justify-center text-[#64748B]">
              <Search className="w-4 h-4" />
            </div>
            <div className="text-[14px] font-semibold text-[#F8FAFC]">
              No agreements match filters
            </div>
            <p className="text-[12px] text-[#64748B] max-w-sm mx-auto">
              Adjust your agreement type, risk level, or renewal window filters to view matching repository records.
            </p>
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] text-[#080D1A] text-[12px] font-semibold cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : viewMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1F3050] text-[11px] font-medium text-[#64748B]">
                  <th className="py-3 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all contracts"
                      checked={selectedIds.length === filtered.length && filtered.length > 0}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? filtered.map((c) => c.id) : [])
                      }
                      className="accent-[#FACC15] rounded cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3">Agreement / Counterparty</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3 text-right">Annual Value</th>
                  <th className="py-3 px-3">Expiry Date</th>
                  <th className="py-3 px-3">Risk Score</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Owner</th>
                  <th className="py-3 pr-4 pl-2 text-right w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F3050] text-[13px]">
                {filtered.map((c) => {
                  const isSelected = selectedIds.includes(c.id);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => openAnalysis(c.id, c.keyTerms[0]?.clauseId)}
                      className={cn(
                        'transition-colors cursor-pointer group',
                        isSelected ? 'bg-[rgba(59,130,246,0.08)] hover:bg-[rgba(255,255,255,0.1)]' : 'hover:bg-[#142038]'
                      )}
                    >
                      <td
                        className="py-3 pl-4 pr-2"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelect(c.id);
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          aria-label={`Select ${c.counterparty}`}
                          className="accent-[#FACC15] rounded cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3 min-w-[240px]">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[#F8FAFC] group-hover:text-[#FACC15] transition-colors">
                            {c.title}
                          </span>
                          <span className="font-mono text-[10px] text-[#64748B]">{c.version}</span>
                        </div>
                        <div className="text-[12px] text-[#64748B] mt-0.5">{c.counterparty}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#142038] border border-[#1F3050] text-[#94A3B8]">
                          {c.type}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#F8FAFC] whitespace-nowrap">
                        {c.annualValueLabel}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-[12px] text-[#F8FAFC] tabular-nums">{c.expiryDate}</div>
                        {c.renewalDays !== null && c.renewalDays <= 30 && (
                          <div className="text-[11px] text-[#FACC15] font-mono tabular-nums">
                            Auto-renews {c.renewalDays}d
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 min-w-[140px]">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 rounded-full bg-[#1F3050] overflow-hidden shrink-0">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${c.riskScore}%`,
                                backgroundColor: getRiskBarColor(c.riskLevel),
                              }}
                            />
                          </div>
                          <span
                            className={cn(
                              'font-mono text-[11px] px-1.5 py-0.5 rounded tabular-nums shrink-0',
                              getRiskBadgeClasses(c.riskLevel)
                            )}
                          >
                            {c.riskScore} · {c.riskLevel}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="text-[12px] text-[#94A3B8]">{c.status}</span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-[#1F3050] text-[10px] font-semibold text-[#F8FAFC] flex items-center justify-center">
                            {c.ownerInitials}
                          </span>
                          <span className="text-[12px] text-[#94A3B8]">{c.owner}</span>
                        </div>
                      </td>
                      <td
                        className="py-3 pr-4 pl-2 text-right relative"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => setMenuId(menuId === c.id ? null : c.id)}
                          className="p-1.5 rounded-md text-[#64748B] hover:text-[#F8FAFC] hover:bg-[#1F3050] cursor-pointer"
                          aria-label="Contract actions"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                        {menuId === c.id && (
                          <div className="absolute right-4 mt-1 w-44 rounded-lg bg-[#142038] border border-[#2B4068] shadow-[0_8px_24px_rgba(0,0,0,0.45)] z-30 py-1 text-left">
                            <button
                              onClick={() => {
                                setMenuId(null);
                                openAnalysis(c.id);
                              }}
                              className="w-full px-3 py-1.5 text-[12px] text-[#F8FAFC] hover:bg-[#1F3050] cursor-pointer"
                            >
                              Open AI Analysis
                            </button>
                            <button
                              onClick={() => {
                                setMenuId(null);
                                openCompare(c.id);
                              }}
                              className="w-full px-3 py-1.5 text-[12px] text-[#F8FAFC] hover:bg-[#1F3050] cursor-pointer"
                            >
                              Compare Versions
                            </button>
                            <button
                              onClick={() => {
                                setMenuId(null);
                                openAssistant(c.id);
                              }}
                              className="w-full px-3 py-1.5 text-[12px] text-[#FACC15] hover:bg-[#1F3050] cursor-pointer"
                            >
                              Ask AI Assistant
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((c) => (
              <button
                key={c.id}
                onClick={() => openAnalysis(c.id, c.keyTerms[0]?.clauseId)}
                className="text-left p-4 rounded-xl bg-[#080D1A] border border-[#1F3050] hover:border-[#2B4068] transition-colors cursor-pointer space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#F8FAFC] truncate">
                      {c.title}
                    </div>
                    <div className="text-[12px] text-[#64748B] mt-0.5 truncate">
                      {c.counterparty} · <span className="font-mono">{c.version}</span>
                    </div>
                  </div>
                  <span className={cn('text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0', getRiskBadgeClasses(c.riskLevel))}>
                    {c.riskScore}/100
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px] pt-2 border-t border-[#1F3050]">
                  <span className="font-mono tabular-nums text-[#F8FAFC]">{c.annualValueLabel}</span>
                  <span className="text-[#64748B] tabular-nums">Exp {c.expiryDate}</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Footer State Preview Strip */}
        <div className="px-4 py-2.5 border-t border-[#1F3050] bg-[#080D1A] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#64748B]">
          <span className="tabular-nums">
            Showing {previewState === 'normal' ? filtered.length : 0} of {contracts.length} agreements
          </span>
          <div className="flex items-center gap-1.5">
            <span>State preview:</span>
            {(['normal', 'empty', 'skeleton'] as const).map((state) => (
              <button
                key={state}
                onClick={() => setPreviewState(state)}
                className={cn(
                  'px-2 py-0.5 rounded font-medium capitalize transition-colors cursor-pointer',
                  previewState === state
                    ? 'bg-[#142038] text-[#FACC15]'
                    : 'text-[#64748B] hover:text-[#F8FAFC]'
                )}
              >
                {state === 'empty' ? 'Empty Search State' : state === 'skeleton' ? 'Skeleton Loading' : 'Live Data'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
