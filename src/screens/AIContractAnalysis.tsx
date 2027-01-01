import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Download,
  Flag,
  GitCompare,
  MessageSquareText,
  Minus,
  Moon,
  Plus,
  Search,
  Sun,
} from 'lucide-react';
import { NORTHSTAR_DOCUMENT_BLOCKS } from '../data/mockData';
import { useWorkspace } from '../context/WorkspaceContext';
import { cn, downloadTextFile, getRiskBadgeClasses } from '../lib/utils';

type CenterTab = 'terms' | 'obligations' | 'parties';
type FlagFilter = 'all' | 'high' | 'medium' | 'reviewed';

export const AIContractAnalysis: React.FC = () => {
  const {
    contracts,
    riskFlags,
    obligations,
    activeContractId,
    focusedClauseId,
    setFocusedClauseId,
    setActiveScreen,
    openCompare,
    openAssistant,
    updateFlagStatus,
    toggleObligationVerified,
    showToast,
  } = useWorkspace();

  const contract = useMemo(
    () => contracts.find((c) => c.id === activeContractId) ?? contracts[0],
    [contracts, activeContractId]
  );

  const [selectedVersion, setSelectedVersion] = useState(contract.version);
  const [centerTab, setCenterTab] = useState<CenterTab>('terms');
  const [flagFilter, setFlagFilter] = useState<FlagFilter>('all');
  const [paperMode, setPaperMode] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [docSearch, setDocSearch] = useState('');
  const [pulsingClause, setPulsingClause] = useState<string | null>(null);

  const clauseRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    setSelectedVersion(contract.version);
  }, [contract.id, contract.version]);

  const jumpToClause = (clauseId: string) => {
    setFocusedClauseId(clauseId);
    setPulsingClause(clauseId);
    const el = clauseRefs.current[clauseId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => setPulsingClause((cur) => (cur === clauseId ? null : cur)), 2000);
  };

  useEffect(() => {
    if (focusedClauseId && clauseRefs.current[focusedClauseId]) {
      const el = clauseRefs.current[focusedClauseId];
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setPulsingClause(focusedClauseId);
      const t = window.setTimeout(() => setPulsingClause(null), 1800);
      return () => window.clearTimeout(t);
    }
  }, [focusedClauseId]);

  const contractFlags = useMemo(() => {
    const exact = riskFlags.filter((f) => f.contractId === contract.id);
    return exact.length > 0 ? exact : riskFlags.filter((f) => f.contractId === 'northstar-msa');
  }, [riskFlags, contract.id]);

  const filteredFlags = useMemo(() => {
    return contractFlags.filter((f) => {
      if (flagFilter === 'high') return f.severity === 'High';
      if (flagFilter === 'medium') return f.severity === 'Medium';
      if (flagFilter === 'reviewed') return f.status === 'reviewed' || f.status === 'approved';
      return true;
    });
  }, [contractFlags, flagFilter]);

  const contractObligations = useMemo(() => {
    const exact = obligations.filter((o) => o.contractId === contract.id);
    return exact.length > 0 ? exact : obligations.slice(0, 6);
  }, [obligations, contract.id]);

  const highCount = contractFlags.filter((f) => f.severity === 'High').length;
  const medCount = contractFlags.filter((f) => f.severity === 'Medium').length;
  const revCount = contractFlags.filter((f) => f.status === 'reviewed' || f.status === 'approved').length;

  const activeClausePage = useMemo(() => {
    const block = NORTHSTAR_DOCUMENT_BLOCKS.find((b) => b.clauseId === focusedClauseId);
    return block?.page ?? 4;
  }, [focusedClauseId]);

  const handleExportBrief = () => {
    const md = [
      `# Executive Risk Brief — ${contract.counterparty} (${contract.title} ${selectedVersion})`,
      ``,
      `- **Annual Value:** ${contract.annualValueLabel}`,
      `- **Effective:** ${contract.effectiveDate} | **Expires:** ${contract.expiryDate}`,
      `- **Risk Score:** ${contract.riskScore}/100 (${contract.riskLevel})`,
      `- **Owner:** ${contract.owner}`,
      ``,
      `## Executive Summary`,
      contract.summary,
      ``,
      `## Key Risk Flags`,
      ...contractFlags.map(
        (f) => `- **[${f.severity.toUpperCase()} · p.${f.page} ${f.clauseId}] ${f.title}** (${f.status})\n  - Impact: ${f.impact}\n  - Action: ${f.recommendation}`
      ),
    ].join('\n');
    downloadTextFile(`${contract.id}-${selectedVersion}-brief.md`, md);
    showToast('Exported executive brief (.md).', 'success');
  };

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[#080D1A]">
      {/* Compact Sub-Header Bar */}
      <div className="shrink-0 min-h-[52px] px-4 py-2 bg-[#0D1528] border-b border-[#1F3050] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setActiveScreen('contracts')}
            className="inline-flex items-center gap-1.5 text-[12px] text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Repository
          </button>
          <span className="text-[#1F3050]">|</span>
          <h1 className="text-[14px] font-semibold text-[#F8FAFC] truncate">
            {contract.counterparty} — {contract.shortName === 'Northstar' ? 'MSA' : contract.title} ({selectedVersion})
          </h1>
          <span className={cn('font-mono text-[11px] px-2 py-0.5 rounded shrink-0 tabular-nums', getRiskBadgeClasses(contract.riskLevel))}>
            {contract.riskScore}/100 · {contract.riskLevel} Risk
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {contract.availableVersions.length > 1 && (
            <div className="flex items-center p-0.5 rounded-lg bg-[#080D1A] border border-[#1F3050]">
              {contract.availableVersions.map((ver) => (
                <button
                  key={ver}
                  onClick={() => setSelectedVersion(ver)}
                  className={cn(
                    'px-2 py-1 rounded text-[11px] font-mono cursor-pointer transition-colors',
                    selectedVersion === ver
                      ? 'bg-[#142038] text-[#FACC15]'
                      : 'text-[#64748B] hover:text-[#F8FAFC]'
                  )}
                >
                  {ver}
                </button>
              ))}
            </div>
          )}

          <button
            onClick={() => openCompare(contract.id)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#1F3050] bg-[#080D1A] hover:border-[#2B4068] text-[12px] font-medium text-[#F8FAFC] cursor-pointer whitespace-nowrap"
          >
            <GitCompare className="w-3.5 h-3.5 text-[#94A3B8]" />
            Compare Diff
          </button>

          <button
            onClick={handleExportBrief}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#1F3050] bg-[#080D1A] hover:border-[#2B4068] text-[12px] font-medium text-[#F8FAFC] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#94A3B8]" />
            Export Brief
          </button>

          <button
            onClick={() =>
              openAssistant(
                contract.id,
                `Review the key risks and auto-renewal notice window in ${contract.counterparty} (${selectedVersion}).`
              )
            }
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] text-[#080D1A] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            Ask AI
          </button>
        </div>
      </div>

      {/* Strict Three-Column Split Layout */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* LEFT COLUMN (~42%) — Original PDF Document Viewer */}
        <section className="lg:w-[42%] flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-[#1F3050]">
          {/* PDF Toolbar */}
          <div className="shrink-0 h-10 px-3 bg-[#0D1528] border-b border-[#1F3050] flex items-center justify-between gap-2 text-[11px]">
            <span className="font-mono text-[#94A3B8] tabular-nums whitespace-nowrap">
              Page {activeClausePage} of 18
            </span>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setZoom((z) => Math.max(85, z - 10))}
                className="p-1 rounded hover:bg-[#142038] text-[#94A3B8] cursor-pointer"
                aria-label="Zoom out"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums text-[#F8FAFC] w-10 text-center">{zoom}%</span>
              <button
                onClick={() => setZoom((z) => Math.min(125, z + 10))}
                className="p-1 rounded hover:bg-[#142038] text-[#94A3B8] cursor-pointer"
                aria-label="Zoom in"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="relative hidden sm:block">
              <Search className="w-3 h-3 text-[#64748B] absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Find in doc"
                className="h-6 w-28 pl-6 pr-2 rounded bg-[#080D1A] border border-[#1F3050] text-[11px] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
              />
            </div>

            <button
              onClick={() => setPaperMode((p) => !p)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#142038] border border-[#1F3050] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer whitespace-nowrap"
              title="Toggle Dark / Paper reader"
            >
              {paperMode ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
              <span>{paperMode ? 'Dark' : 'Paper'}</span>
            </button>
          </div>

          {/* Document Canvas */}
          <div className={cn('flex-1 overflow-y-auto p-5', paperMode ? 'bg-[#E4E4E7]' : 'bg-[#080D1A]')}>
            <div
              className={cn(
                'mx-auto rounded-lg border p-6 space-y-5 transition-colors origin-top',
                paperMode
                  ? 'bg-[#F8FAFC] text-[#142038] border-[#10B981] shadow-sm'
                  : 'bg-[#0D1528] text-[#E4E4E7] border-[#1F3050]'
              )}
              style={{ fontSize: `${Math.round(13 * (zoom / 100))}px`, lineHeight: 1.65 }}
            >
              {/* Document Letterhead */}
              <div className={cn('pb-4 border-b flex items-start justify-between', paperMode ? 'border-[#10B981]' : 'border-[#1F3050]')}>
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider opacity-60">
                    {contract.counterparty} · Legal Document
                  </div>
                  <div className="text-[15px] font-semibold mt-0.5">
                    {contract.title} ({selectedVersion})
                  </div>
                </div>
                <span className="font-mono text-[10px] opacity-60">CONFIDENTIAL</span>
              </div>

              {/* Numbered Legal Prose Sections */}
              {NORTHSTAR_DOCUMENT_BLOCKS.filter((block) => {
                if (!docSearch.trim()) return true;
                const q = docSearch.toLowerCase();
                return (
                  block.heading.toLowerCase().includes(q) ||
                  block.clauseId.toLowerCase().includes(q) ||
                  block.paragraphs.some((p) => p.toLowerCase().includes(q))
                );
              }).map((block) => {
                const isActive = focusedClauseId === block.clauseId;
                const isPulsing = pulsingClause === block.clauseId;
                const isHigh = block.highlightSeverity === 'high';
                const isMed = block.highlightSeverity === 'medium';

                return (
                  <div
                    key={block.clauseId}
                    ref={(el) => {
                      clauseRefs.current[block.clauseId] = el;
                    }}
                    onClick={() => setFocusedClauseId(block.clauseId)}
                    className={cn(
                      'relative rounded-lg p-3.5 transition-all cursor-pointer border',
                      isHigh
                        ? paperMode
                          ? 'bg-black/10 border-black/40'
                          : 'bg-[rgba(239,68,68,0.14)] border-[#FACC15]/45'
                        : isMed
                          ? paperMode
                            ? 'bg-black/5 border-black/25'
                            : 'bg-[rgba(245,158,11,0.14)] border-[#FACC15]/40'
                          : isActive
                            ? paperMode
                              ? 'bg-zinc-200/70 border-zinc-400'
                              : 'bg-[#142038] border-[#2B4068]'
                            : 'border-transparent hover:border-[#1F3050]',
                      isActive && !isHigh && !isMed && 'ring-1 ring-[#FACC15]/40',
                      isPulsing && 'animate-clause-pulse'
                    )}
                  >
                    {block.anchorNumber && (
                      <span
                        className={cn(
                          'absolute -left-2.5 top-3 w-5 h-5 rounded-full text-[10px] font-mono font-semibold flex items-center justify-center shadow-sm',
                          isHigh
                            ? 'bg-[#FACC15] text-[#080D1A]'
                            : 'bg-[#FACC15] text-[#080D1A]'
                        )}
                      >
                        {block.anchorNumber}
                      </span>
                    )}

                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <h3 className="font-semibold text-[1em]">
                        Section {block.sectionNumber} — {block.heading}
                      </h3>
                      <span className="font-mono text-[10px] opacity-60 shrink-0">
                        p.{block.page} · {block.clauseId}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {block.paragraphs.map((para, idx) => (
                        <p key={idx} className={paperMode ? 'text-[#1F3050]' : 'text-[#CBD5E1]'}>
                          {block.highlightedPhrase && para.includes(block.highlightedPhrase) ? (
                            <>
                              {para.split(block.highlightedPhrase)[0]}
                              <mark
                                className={cn(
                                  'px-1 py-0.5 rounded font-medium',
                                  isHigh
                                    ? 'bg-[rgba(239,68,68,0.14)] text-inherit'
                                    : 'bg-[rgba(255,255,255,0.24)] text-inherit'
                                )}
                              >
                                {block.highlightedPhrase}
                              </mark>
                              {para.split(block.highlightedPhrase)[1]}
                            </>
                          ) : (
                            para
                          )}
                        </p>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CENTRE COLUMN (~30%) — Extracted Information & Obligations */}
        <section className="lg:w-[30%] flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-[#1F3050] bg-[#0D1528]">
          <div className="shrink-0 h-10 px-2 border-b border-[#1F3050] flex items-center gap-1">
            {(
              [
                { id: 'terms', label: 'Key Terms' },
                { id: 'obligations', label: `Obligations (${contractObligations.length})` },
                { id: 'parties', label: 'Parties & Dates' },
              ] as { id: CenterTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setCenterTab(t.id)}
                className={cn(
                  'px-2.5 py-1.5 rounded-md text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                  centerTab === t.id
                    ? 'bg-[#142038] text-[#F8FAFC]'
                    : 'text-[#64748B] hover:text-[#F8FAFC]'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {centerTab === 'terms' && (
              <div className="divide-y divide-[#1F3050] border border-[#1F3050] rounded-xl bg-[#080D1A] overflow-hidden">
                {contract.keyTerms.map((term) => (
                  <div
                    key={term.id}
                    className={cn(
                      'px-3.5 py-3 transition-colors',
                      focusedClauseId === term.clauseId && 'bg-[rgba(16,185,129,0.12)]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-[#64748B]">{term.label}</span>
                      <button
                        onClick={() => jumpToClause(term.clauseId)}
                        className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[rgba(250,204,21,0.14)] text-[#FACC15] hover:bg-[rgba(239,68,68,0.22)] transition-colors cursor-pointer"
                      >
                        p.{term.page} {term.clauseId}
                      </button>
                    </div>
                    <div
                      className={cn(
                        'text-[13px] font-medium mt-1 tabular-nums',
                        term.highlight === 'high'
                          ? 'text-[#FACC15]'
                          : term.highlight === 'medium'
                            ? 'text-[#FACC15]'
                            : 'text-[#F8FAFC]'
                      )}
                    >
                      {term.value}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {centerTab === 'obligations' && (
              <div className="space-y-2.5">
                {contractObligations.map((obl) => (
                  <div
                    key={obl.id}
                    className="p-3 rounded-xl bg-[#080D1A] border border-[#1F3050] space-y-2"
                  >
                    <div className="flex items-start gap-2.5">
                      <button
                        onClick={() => toggleObligationVerified(obl.id)}
                        className={cn(
                          'mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors',
                          obl.verified
                            ? 'bg-[#10B981] border-[#10B981] text-[#FACC15]'
                            : 'border-[#2B4068] hover:border-[#FACC15]'
                        )}
                        aria-label="Verify obligation"
                      >
                        {obl.verified && <Check className="w-3 h-3 stroke-[3]" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] font-medium text-[#F8FAFC] leading-snug">
                          {obl.title}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                          <span>{obl.responsibleParty}</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">{obl.dueLabel}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-[#1F3050]">
                      <button
                        onClick={() => jumpToClause(obl.clauseId)}
                        className="font-mono text-[10px] text-[#FACC15] hover:underline cursor-pointer"
                      >
                        Jump to p.{obl.page} {obl.clauseId}
                      </button>
                      <span className={cn('text-[10px] font-medium px-1.5 py-0.5 rounded', obl.verified ? 'text-[#34D399] bg-[rgba(16,185,129,0.12)]' : 'text-[#94A3B8] bg-[#142038]')}>
                        {obl.verified ? 'Verified' : 'Pending'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {centerTab === 'parties' && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-[#080D1A] border border-[#1F3050] space-y-2">
                  <div className="text-[11px] font-medium text-[#64748B]">Customer Entity</div>
                  <div className="text-[13px] font-semibold text-[#F8FAFC]">Acme Corporation</div>
                  <div className="text-[12px] text-[#94A3B8]">Delaware Corp · San Francisco, CA</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#080D1A] border border-[#1F3050] space-y-2">
                  <div className="text-[11px] font-medium text-[#64748B]">Counterparty Entity</div>
                  <div className="text-[13px] font-semibold text-[#F8FAFC]">{contract.counterparty}</div>
                  <div className="text-[12px] text-[#94A3B8]">Primary Owner: {contract.owner}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#080D1A] border border-[#1F3050] grid grid-cols-2 gap-3 text-[12px]">
                  <div>
                    <div className="text-[#64748B] text-[11px]">Effective</div>
                    <div className="text-[#F8FAFC] font-mono mt-0.5 tabular-nums">{contract.effectiveDate}</div>
                  </div>
                  <div>
                    <div className="text-[#64748B] text-[11px]">Expiration</div>
                    <div className="text-[#F8FAFC] font-mono mt-0.5 tabular-nums">{contract.expiryDate}</div>
                  </div>
                  <div>
                    <div className="text-[#64748B] text-[11px]">Annual Value</div>
                    <div className="text-[#F8FAFC] font-mono mt-0.5 tabular-nums">{contract.annualValueLabel}</div>
                  </div>
                  <div>
                    <div className="text-[#64748B] text-[11px]">Confidentiality</div>
                    <div className="text-[#F8FAFC] mt-0.5">{contract.confidentiality}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN (~28%) — AI Insights, Citations & Review Flags */}
        <section className="lg:w-[28%] flex flex-col min-h-0 bg-[#080D1A]">
          <div className="shrink-0 h-10 px-3 bg-[#0D1528] border-b border-[#1F3050] flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: 'all', label: `All (${contractFlags.length})` },
                { id: 'high', label: `High (${highCount})` },
                { id: 'medium', label: `Medium (${medCount})` },
                { id: 'reviewed', label: `Reviewed (${revCount})` },
              ] as { id: FlagFilter; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setFlagFilter(f.id)}
                className={cn(
                  'px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors',
                  flagFilter === f.id
                    ? 'bg-[rgba(250,204,21,0.14)] text-[#FACC15]'
                    : 'text-[#64748B] hover:text-[#F8FAFC]'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {filteredFlags.map((flag) => (
              <div
                key={flag.id}
                className={cn(
                  'p-3.5 rounded-xl bg-[#0D1528] border transition-colors space-y-2.5',
                  focusedClauseId === flag.clauseId
                    ? 'border-[#FACC15]/60'
                    : 'border-[#1F3050]'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'text-[10px] font-semibold px-2 py-0.5 rounded uppercase tracking-wide',
                      getRiskBadgeClasses(flag.severity)
                    )}
                  >
                    {flag.severity} Risk
                  </span>
                  <span className="font-mono text-[10px] text-[#34D399]">
                    {flag.confidence}% Verified
                  </span>
                </div>

                <h3 className="text-[13px] font-semibold text-[#F8FAFC] leading-snug">
                  {flag.title}
                </h3>
                <p className="text-[12px] text-[#94A3B8] leading-relaxed">{flag.impact}</p>

                <div className="p-2.5 rounded-lg bg-[#080D1A] border border-[#1F3050]">
                  <div className="text-[10px] font-medium text-[#64748B] mb-0.5">
                    Recommended Action
                  </div>
                  <p className="text-[11px] text-[#F8FAFC] leading-relaxed">{flag.recommendation}</p>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    onClick={() => jumpToClause(flag.clauseId)}
                    className="font-mono text-[11px] px-2 py-0.5 rounded bg-[rgba(250,204,21,0.14)] text-[#FACC15] hover:bg-[rgba(239,68,68,0.22)] cursor-pointer"
                  >
                    [Page {flag.page}, {flag.clauseId}]
                  </button>
                  {flag.status !== 'open' && (
                    <span className="text-[10px] font-mono text-[#94A3B8] capitalize">
                      {flag.status}
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-[#1F3050] flex items-center gap-1.5">
                  <button
                    onClick={() => updateFlagStatus(flag.id, 'approved')}
                    className={cn(
                      'flex-1 inline-flex items-center justify-center gap-1 h-7 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap',
                      flag.status === 'approved'
                        ? 'bg-[rgba(16,185,129,0.12)] border-[#10B981]/40 text-[#34D399]'
                        : 'bg-[#080D1A] border-[#1F3050] text-[#F8FAFC] hover:border-[#2B4068]'
                    )}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    Approve Flag
                  </button>
                  <button
                    onClick={() => updateFlagStatus(flag.id, 'escalated')}
                    className={cn(
                      'flex-1 inline-flex items-center justify-center gap-1 h-7 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap',
                      flag.status === 'escalated'
                        ? 'bg-[rgba(239,68,68,0.14)] border-[#FACC15]/40 text-[#FACC15]'
                        : 'bg-[#080D1A] border-[#1F3050] text-[#F8FAFC] hover:border-[#2B4068]'
                    )}
                  >
                    <Flag className="w-3 h-3" />
                    Escalate
                  </button>
                  <button
                    onClick={() =>
                      openAssistant(
                        contract.id,
                        `Explain the commercial impact of ${flag.title} at ${flag.clauseId} and suggest exact counter-redline wording.`
                      )
                    }
                    className="h-7 px-2.5 rounded-md text-[11px] font-medium bg-[#142038] hover:bg-[#1F3050] text-[#FACC15] cursor-pointer whitespace-nowrap"
                  >
                    Ask AI
                  </button>
                </div>
              </div>
            ))}

            {/* Secondary Card: Executive Stakeholder Summary */}
            <div className="p-3.5 rounded-xl bg-[#0D1528] border border-[#1F3050] space-y-2">
              <div className="text-[12px] font-semibold text-[#F8FAFC]">
                Executive Stakeholder Summary
              </div>
              <p className="text-[12px] text-[#94A3B8] leading-relaxed">{contract.summary}</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
