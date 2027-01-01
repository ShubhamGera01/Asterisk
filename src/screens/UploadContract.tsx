import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileUp,
  Loader2,
  Lock,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { RECENT_UPLOADS } from '../data/mockData';
import { useWorkspace } from '../context/WorkspaceContext';
import { cn, sanitizeId } from '../lib/utils';
import { AgreementType, ContractRecord } from '../types';

interface PipelineStep {
  id: number;
  label: string;
  detail: string;
}

const PIPELINE_STEPS: PipelineStep[] = [
  { id: 1, label: 'File Upload Complete', detail: 'SHA-256 verified · 4.2 MB encrypted payload' },
  { id: 2, label: 'Layout OCR Complete', detail: '18 pages indexed · tables & schedules parsed' },
  { id: 3, label: 'Clause Segmentation Complete', detail: '42 numbered legal sections identified' },
  { id: 4, label: 'Extracting Obligations', detail: 'Mapping notice windows, SLAs & payment caps' },
  { id: 5, label: 'Risk Flag Scoring', detail: 'Comparing against Acme Corp legal playbook' },
  { id: 6, label: 'Citation Verification', detail: 'Anchoring page numbers and verbatim spans' },
];

export const UploadContract: React.FC = () => {
  const { addUploadedContract, openAnalysis, showToast } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: string }>({
    name: 'Northstar_MSA_v2.0.pdf',
    size: '4.2 MB',
  });
  const [attachAsNewVersion, setAttachAsNewVersion] = useState(true);
  const [parentContract, setParentContract] = useState('Northstar Cloud Corp — MSA v1.0');
  const [agreementType, setAgreementType] = useState<AgreementType>('SaaS');
  const [counterparty, setCounterparty] = useState('Northstar Cloud Corp');
  const [owner, setOwner] = useState('Sarah Chen');
  const [effectiveDate, setEffectiveDate] = useState('2026-01-15');
  const [confidentiality, setConfidentiality] = useState<ContractRecord['confidentiality']>('Highly Confidential');

  // Default realistic live mid-pipeline state (step 4 active)
  const [activeStepIndex, setActiveStepIndex] = useState<number>(3);
  const [isRunning, setIsRunning] = useState(false);
  const [completed, setCompleted] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const f = files[0];
    const ext = f.name.split('.').pop()?.toLowerCase();
    if (ext && !['pdf', 'docx', 'doc'].includes(ext)) {
      showToast('Please select a PDF or DOCX contract file.', 'warning');
      return;
    }
    if (f.size > 50 * 1024 * 1024) {
      showToast('Maximum file size is 50 MB.', 'warning');
      return;
    }
    const mb = (f.size / (1024 * 1024)).toFixed(2);
    setSelectedFile({ name: f.name, size: `${mb} MB` });
    showToast(`Staged ${f.name} for AI extraction.`, 'success');
  };

  const handleStartAnalysis = () => {
    if (isRunning) return;
    setIsRunning(true);
    setCompleted(false);
    setActiveStepIndex(3);

    const advance = (step: number) => {
      window.setTimeout(async () => {
        if (step < PIPELINE_STEPS.length) {
          setActiveStepIndex(step);
          advance(step + 1);
        } else {
          setActiveStepIndex(PIPELINE_STEPS.length);
          setIsRunning(false);
          setCompleted(true);

          if (!attachAsNewVersion && counterparty.trim()) {
            const newId = sanitizeId(`${counterparty.toLowerCase()}-${Date.now().toString().slice(-4)}`);
            await addUploadedContract({
              id: newId,
              title: `${agreementType} Master Agreement`,
              counterparty: counterparty.trim(),
              shortName: counterparty.trim().split(' ')[0] || 'Agreement',
              type: agreementType,
              version: 'v1.0',
              availableVersions: ['v1.0'],
              annualValue: 240000,
              annualValueLabel: '$240,000/yr',
              effectiveDate: effectiveDate || 'Jan 15, 2026',
              expiryDate: 'Jan 14, 2028',
              renewalDays: 90,
              autoRenewal: true,
              riskScore: 54,
              riskLevel: 'Medium',
              status: 'In Review',
              owner: owner || 'Sarah Chen',
              ownerInitials: (owner || 'SC')
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase(),
              confidentiality,
              summary: `Newly uploaded ${agreementType} agreement from ${counterparty}. Initial automated extraction completed and flagged standard notice and renewal review terms.`,
              keyTerms: [
                { id: `${newId}-1`, label: 'Parties', value: `Acme Corp vs. ${counterparty}`, clauseId: '§1.1', page: 1 },
                { id: `${newId}-2`, label: 'Effective Date', value: effectiveDate || 'Jan 15, 2026', clauseId: '§1.2', page: 1 },
                { id: `${newId}-3`, label: 'Renewal Term', value: '12-mo Evergreen · 90-day opt-out', clauseId: '§4.2', page: 4, highlight: 'high' },
              ],
            });
            showToast(`Added ${counterparty} to repository — opening analysis.`, 'success');
            window.setTimeout(() => openAnalysis(newId, '§4.2'), 450);
          } else {
            showToast('Extraction complete — opening Northstar MSA v2.0.', 'success');
            window.setTimeout(() => openAnalysis('northstar-msa', '§4.2'), 450);
          }
        }
      }, 650);
    };

    advance(4);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
      <div>
        <h1 className="text-[20px] font-semibold tracking-tight text-[#F8FAFC]">
          Upload Contract
        </h1>
        <p className="text-[13px] text-[#94A3B8] mt-0.5">
          Ingest a new agreement or attach a redlined version to extract terms, obligations, and cited risk flags.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 60% — Dropzone & Metadata Form */}
        <div className="lg:col-span-7 space-y-5">
          {/* Drag and Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              'rounded-xl border border-dashed p-8 text-center transition-colors cursor-pointer',
              dragActive
                ? 'border-[#FACC15] bg-[rgba(16,185,129,0.12)]'
                : 'border-[#2B4068] bg-[#0D1528] hover:border-[#FACC15]/60 hover:bg-[rgba(59,130,246,0.05)]'
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <div className="w-11 h-11 rounded-lg bg-[#142038] border border-[#1F3050] mx-auto flex items-center justify-center text-[#FACC15]">
              <FileUp className="w-5 h-5" />
            </div>
            <div className="mt-4 text-[14px] font-medium text-[#F8FAFC]">
              Drop your contract PDF or DOCX here, or click to browse
            </div>
            <p className="mt-1 text-[12px] text-[#64748B]">
              Supports PDF, DOCX up to 50 MB · OCR automatically enabled for scanned amendments
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#142038] border border-[#1F3050] text-[12px]">
              <span className="font-mono text-[#F8FAFC]">{selectedFile.name}</span>
              <span className="text-[#64748B] font-mono">· {selectedFile.size}</span>
              <span className="text-[#34D399] font-medium">Ready</span>
            </div>
          </div>

          {/* Metadata Form Card */}
          <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] p-5 space-y-5">
            {/* Attach as new version toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1F3050]">
              <div>
                <div className="text-[13px] font-medium text-[#F8FAFC]">
                  Attach as new version of existing contract
                </div>
                <div className="text-[12px] text-[#64748B] mt-0.5">
                  Automatically triggers side-by-side redline comparison after extraction.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={attachAsNewVersion}
                onClick={() => setAttachAsNewVersion((v) => !v)}
                className={cn(
                  'w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0',
                  attachAsNewVersion ? 'bg-[#FACC15]' : 'bg-[#1F3050]'
                )}
              >
                <span
                  className={cn(
                    'block w-4 h-4 rounded-full bg-[#080D1A] transition-transform',
                    attachAsNewVersion ? 'translate-x-5' : 'translate-x-0'
                  )}
                />
              </button>
            </div>

            {attachAsNewVersion && (
              <div>
                <label className="block text-[12px] font-medium text-[#94A3B8] mb-1.5">
                  Target Parent Agreement
                </label>
                <select
                  value={parentContract}
                  onChange={(e) => setParentContract(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[13px] text-[#F8FAFC] focus:border-[#2B4068] focus:outline-none"
                >
                  <option>Northstar Cloud Corp — MSA v1.0</option>
                  <option>Helios Analytics Inc. — DPA v1.1</option>
                  <option>Apex BioSystems — Enterprise SaaS v2.0</option>
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-medium text-[#94A3B8] mb-1.5">
                  Agreement Type
                </label>
                <select
                  value={agreementType}
                  onChange={(e) => setAgreementType(e.target.value as AgreementType)}
                  className="w-full h-9 px-3 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[13px] text-[#F8FAFC] focus:outline-none"
                >
                  <option value="SaaS">SaaS</option>
                  <option value="Vendor">Vendor</option>
                  <option value="DPA">DPA</option>
                  <option value="NDA">NDA</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#94A3B8] mb-1.5">
                  Counterparty
                </label>
                <input
                  value={counterparty}
                  onChange={(e) => setCounterparty(e.target.value)}
                  placeholder="Legal entity name"
                  className="w-full h-9 px-3 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[13px] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#2B4068] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#94A3B8] mb-1.5">
                  Internal Owner
                </label>
                <input
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[13px] text-[#F8FAFC] focus:border-[#2B4068] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#94A3B8] mb-1.5">
                  Effective Date
                </label>
                <input
                  type="date"
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[13px] text-[#F8FAFC] font-mono focus:border-[#2B4068] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#94A3B8] mb-1.5">
                Confidentiality Tag
              </label>
              <div className="flex flex-wrap gap-2">
                {(['Standard', 'Confidential', 'Highly Confidential'] as const).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setConfidentiality(tag)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer',
                      confidentiality === tag
                        ? 'bg-[rgba(250,204,21,0.14)] border-[#FACC15]/50 text-[#FACC15]'
                        : 'bg-[#080D1A] border-[#1F3050] text-[#94A3B8] hover:text-[#F8FAFC]'
                    )}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
                <Lock className="w-3.5 h-3.5 text-[#34D399]" />
                <span>Encrypted ingestion · Zero external model training</span>
              </div>
              <button
                onClick={handleStartAnalysis}
                disabled={isRunning}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] disabled:opacity-60 text-[#080D1A] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Running Extraction...
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Start AI Analysis
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right 40% — Extraction Pipeline Status */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] p-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#1F3050]">
              <div className="min-w-0">
                <h2 className="text-[14px] font-semibold text-[#F8FAFC]">
                  AI Extraction Pipeline Status
                </h2>
                <p className="font-mono text-[11px] text-[#94A3B8] mt-0.5 truncate">
                  {selectedFile.name}
                </p>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[rgba(250,204,21,0.14)] text-[#FACC15] shrink-0">
                {completed ? 'Complete' : isRunning ? 'Running' : 'Active'}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {PIPELINE_STEPS.map((step, idx) => {
                const isDone = idx < activeStepIndex;
                const isCurrent = idx === activeStepIndex && !completed;
                return (
                  <div key={step.id} className="flex items-start gap-3">
                    <div className="mt-0.5 shrink-0">
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                      ) : isCurrent ? (
                        <Loader2 className="w-4 h-4 text-[#FACC15] animate-spin" />
                      ) : (
                        <Clock className="w-4 h-4 text-[#2B4068]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            'text-[13px] font-medium',
                            isDone
                              ? 'text-[#F8FAFC]'
                              : isCurrent
                                ? 'text-[#FACC15]'
                                : 'text-[#64748B]'
                          )}
                        >
                          {step.id}. {step.label}
                        </span>
                        <span className="font-mono text-[10px] text-[#64748B]">
                          {isDone ? 'Done' : isCurrent ? 'In progress' : 'Queued'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] mt-0.5">{step.detail}</p>
                      {isCurrent && (
                        <div className="mt-2 h-1.5 w-full rounded-full bg-[#1F3050] overflow-hidden relative">
                          <div className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-[#FACC15] animate-progress-indeterminate" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Uploads Queue */}
          <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] overflow-hidden">
            <div className="px-5 py-3 border-b border-[#1F3050] text-[13px] font-semibold text-[#F8FAFC]">
              Recent Uploads Queue
            </div>
            <div className="divide-y divide-[#1F3050]">
              {RECENT_UPLOADS.map((u) => (
                <div key={u.file} className="px-5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-mono text-[12px] text-[#F8FAFC] truncate">{u.file}</div>
                    <div className="text-[11px] text-[#64748B]">{u.size} · {u.time}</div>
                  </div>
                  <span
                    className={cn(
                      'text-[10px] font-medium px-2 py-0.5 rounded shrink-0',
                      u.status === 'Extracting'
                        ? 'text-[#FACC15] bg-[rgba(250,204,21,0.14)]'
                        : 'text-[#34D399] bg-[rgba(16,185,129,0.12)]'
                    )}
                  >
                    {u.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] p-4 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[#94A3B8] leading-relaxed">
              <strong className="text-[#F8FAFC] font-medium">Privacy Guarantee:</strong> Synthetic/encrypted processing — zero external training. Extracted metadata is synced strictly to your isolated workspace.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
