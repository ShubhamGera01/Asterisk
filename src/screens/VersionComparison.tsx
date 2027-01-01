import React, { useMemo, useState } from 'react';
import { AlertTriangle, Download, GitCompare } from 'lucide-react';
import { NORTHSTAR_DIFF_SEGMENTS } from '../data/mockData';
import { useWorkspace } from '../context/WorkspaceContext';
import { cn, downloadTextFile, getRiskBadgeClasses } from '../lib/utils';

type DiffFilter = 'all' | 'high' | 'added' | 'removed';

export const VersionComparison: React.FC = () => {
  const { openAnalysis, showToast } = useWorkspace();
  const [baseVersion, setBaseVersion] = useState('v1.0 · Jan 15, 2025');
  const [compareVersion, setCompareVersion] = useState('v2.0 · Dec 18, 2026');
  const [filter, setFilter] = useState<DiffFilter>('all');

  const counts = useMemo(
    () => ({
      all: NORTHSTAR_DIFF_SEGMENTS.length,
      high: NORTHSTAR_DIFF_SEGMENTS.filter((d) => d.riskImpact === 'High').length,
      added: NORTHSTAR_DIFF_SEGMENTS.filter((d) => d.changeType === 'added').length,
      removed: NORTHSTAR_DIFF_SEGMENTS.filter((d) => d.changeType === 'removed').length,
    }),
    []
  );

  const visible = useMemo(() => {
    return NORTHSTAR_DIFF_SEGMENTS.filter((d) => {
      if (filter === 'high') return d.riskImpact === 'High';
      if (filter === 'added') return d.changeType === 'added';
      if (filter === 'removed') return d.changeType === 'removed';
      return true;
    });
  }, [filter]);

  const exportRedline = () => {
    const md = [
      `# Redline Report: Northstar Cloud Corp — MSA`,
      `**Base:** ${baseVersion}  ↔  **Compare:** ${compareVersion}`,
      ``,
      `## AI Business Impact Summary (3 Material Risk Escalations)`,
      `- Termination notice increased \`30d → 90d\``,
      `- Annual price cap increased \`3% → 8%\``,
      `- Evergreen 12-month auto-renewal added`,
      ``,
      `## Detailed Changes`,
      ...NORTHSTAR_DIFF_SEGMENTS.map(
        (d) => `### ${d.section} ${d.heading} (${d.riskImpact})\n- **v1.0:** ${d.leftText}\n- **v2.0:** ${d.rightText}\n- *AI Note:* ${d.riskNote}`
      ),
    ].join('\n\n');
    downloadTextFile('northstar-msa-redline-v1-to-v2.md', md);
    showToast('Exported redline report (.md).', 'success');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-5">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight text-[#F8FAFC]">
            Contract Version Comparison
          </h1>
          <p className="text-[13px] text-[#94A3B8] mt-0.5">
            Northstar Cloud Corp — Master Services Agreement synchronized redline diff.
          </p>
        </div>

        <button
          onClick={exportRedline}
          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] text-[#080D1A] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Export Redline Report
        </button>
      </div>

      {/* Version Selector + Delta Pills */}
      <div className="p-3.5 rounded-xl bg-[#0D1528] border border-[#1F3050] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={baseVersion}
            onChange={(e) => setBaseVersion(e.target.value)}
            aria-label="Base version"
            className="h-8 px-3 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[12px] font-mono text-[#F8FAFC] cursor-pointer focus:outline-none"
          >
            <option>v1.0 · Jan 15, 2025</option>
            <option>v1.1 · Jun 04, 2025</option>
          </select>
          <GitCompare className="w-4 h-4 text-[#64748B]" />
          <select
            value={compareVersion}
            onChange={(e) => setCompareVersion(e.target.value)}
            aria-label="Compare version"
            className="h-8 px-3 rounded-lg bg-[#080D1A] border border-[#FACC15]/40 text-[12px] font-mono text-[#FACC15] cursor-pointer focus:outline-none"
          >
            <option>v2.0 · Dec 18, 2026</option>
            <option>v2.0 Draft · Dec 02, 2026</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All Changes: ${counts.all}` },
              { id: 'high', label: `High-Risk Shifts: ${counts.high}` },
              { id: 'added', label: `Added: ${counts.added}` },
              { id: 'removed', label: `Removed: ${counts.removed}` },
            ] as { id: DiffFilter; label: string }[]
          ).map((pill) => (
            <button
              key={pill.id}
              onClick={() => setFilter(pill.id)}
              className={cn(
                'px-2.5 py-1 rounded-md text-[11px] font-mono cursor-pointer transition-colors border whitespace-nowrap',
                filter === pill.id
                  ? pill.id === 'high'
                    ? 'bg-[rgba(239,68,68,0.14)] border-[#FACC15]/40 text-[#FACC15]'
                    : 'bg-[rgba(250,204,21,0.14)] border-[#FACC15]/40 text-[#FACC15]'
                  : 'bg-[#080D1A] border-[#1F3050] text-[#94A3B8] hover:text-[#F8FAFC]'
              )}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* AI Business Impact Summary Banner */}
      <div className="rounded-xl bg-[rgba(239,68,68,0.10)] border border-[#EF4444]/35 p-4">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-[#F87171]">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          AI Business Impact Summary — 3 Material Risk Escalations Detected
        </div>
        <div className="mt-2.5 grid grid-cols-1 md:grid-cols-3 gap-3 text-[12px] text-[#F8FAFC]">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] shrink-0" />
            <span>
              Termination notice increased{' '}
              <span className="font-mono text-[#FBBF24]">30d → 90d</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] shrink-0" />
            <span>
              Annual price cap increased{' '}
              <span className="font-mono text-[#FBBF24]">3% → 8%</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] shrink-0" />
            <span>Evergreen 12-month auto-renewal added</span>
          </div>
        </div>
      </div>

      {/* Synchronized Side-by-Side Diff Viewer */}
      <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] overflow-hidden">
        <div className="grid grid-cols-12 border-b border-[#1F3050] bg-[#080D1A] text-[11px] font-mono text-[#64748B]">
          <div className="col-span-5 px-4 py-2.5 border-r border-[#1F3050]">
            BASE · {baseVersion}
          </div>
          <div className="col-span-5 px-4 py-2.5 border-r border-[#1F3050]">
            COMPARE · {compareVersion}
          </div>
          <div className="col-span-2 px-3 py-2.5">AI Risk Signal</div>
        </div>

        <div className="divide-y divide-[#1F3050]">
          {visible.map((seg) => (
            <div
              key={seg.id}
              className="grid grid-cols-1 lg:grid-cols-12 text-[12px] hover:bg-[#142038]/40 transition-colors"
            >
              {/* Left (v1.0) */}
              <div className="lg:col-span-5 flex border-b lg:border-b-0 lg:border-r border-[#1F3050]">
                <div className="w-14 shrink-0 px-2 py-3 text-right font-mono text-[10px] text-[#64748B] bg-[#080D1A] border-r border-[#1F3050] select-none">
                  <div>{seg.section}</div>
                  <div className="opacity-60">L{seg.leftLine}</div>
                </div>
                <div
                  className={cn(
                    'flex-1 p-3 leading-relaxed',
                    seg.changeType === 'removed' || seg.changeType === 'modified'
                      ? 'bg-[rgba(239,68,68,0.14)]'
                      : ''
                  )}
                >
                  <div className="text-[11px] font-semibold text-[#94A3B8] mb-1">{seg.heading}</div>
                  <p
                    className={cn(
                      seg.changeType === 'removed'
                        ? 'text-[#F87171] line-through'
                        : seg.changeType === 'modified'
                          ? 'text-[#CBD5E1] line-through decoration-[#EF4444]/70'
                          : 'text-[#64748B]'
                    )}
                  >
                    {seg.leftText}
                  </p>
                </div>
              </div>

              {/* Right (v2.0) */}
              <div className="lg:col-span-5 flex border-b lg:border-b-0 lg:border-r border-[#1F3050]">
                <div className="w-14 shrink-0 px-2 py-3 text-right font-mono text-[10px] text-[#64748B] bg-[#080D1A] border-r border-[#1F3050] select-none">
                  <div>{seg.section}</div>
                  <div className="opacity-60">L{seg.rightLine}</div>
                </div>
                <div
                  className={cn(
                    'flex-1 p-3 leading-relaxed',
                    seg.changeType === 'added'
                      ? 'bg-[rgba(16,185,129,0.10)]'
                      : seg.changeType === 'modified'
                        ? 'bg-[rgba(245,158,11,0.08)]'
                        : ''
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold text-[#F8FAFC]">{seg.heading}</span>
                    {seg.deltaBadge && (
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[rgba(245,158,11,0.14)] text-[#FBBF24]">
                        {seg.deltaBadge}
                      </span>
                    )}
                  </div>
                  <p
                    className={cn(
                      seg.changeType === 'added'
                        ? 'text-[#34D399]'
                        : seg.changeType === 'removed'
                          ? 'text-[#64748B] italic'
                          : 'text-[#F8FAFC]'
                    )}
                  >
                    {seg.rightText}
                  </p>
                </div>
              </div>

              {/* Inline Right-Margin AI Risk Note */}
              <div className="lg:col-span-2 p-3 flex flex-col justify-between gap-2 bg-[#0D1528]">
                <div className="space-y-1.5">
                  <span
                    className={cn(
                      'inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded',
                      seg.riskImpact === 'Neutral'
                        ? 'bg-[#142038] text-[#94A3B8]'
                        : getRiskBadgeClasses(seg.riskImpact)
                    )}
                  >
                    {seg.riskImpact}
                  </span>
                  <p className="text-[11px] text-[#94A3B8] leading-snug">{seg.riskNote}</p>
                </div>
                <button
                  onClick={() => openAnalysis('northstar-msa', seg.section)}
                  className="text-left font-mono text-[10px] text-[#FACC15] hover:underline cursor-pointer"
                >
                  Inspect {seg.section} →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
