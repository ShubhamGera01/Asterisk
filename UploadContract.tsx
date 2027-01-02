import React, { useRef, useState } from 'react';
import { FileUp, Loader2, Play } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

import { analyzeContract, ContractAnalysis } from '../lib/analyzeContract';
import { cn } from '../lib/utils';

const card = 'rounded-xl bg-[#0D1528] border border-[#1F3050] p-5';

export const UploadContract: React.FC = () => {
  const { showToast } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);


  const [apiKey, setApiKey] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<ContractAnalysis | null>(null);
  const [error, setError] = useState('');

  const handleFiles = (files: FileList | null) => {
    const f = files?.[0];
    if (!f || isRunning) return;
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      showToast('Please select a PDF file.', 'warning');
      return;
    }
    if (f.size > 50 * 1024 * 1024) {
      showToast('Maximum file size is 50 MB.', 'warning');
      return;
    }
    setFile(f);
    setResult(null);
    setError('');
  };

  const handleStart = async () => {
    if (!file || !apiKey.trim() || isRunning) return;
    setIsRunning(true);
    setResult(null);
    setError('');
    try {
      setResult(await analyzeContract(file, apiKey.trim()));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-6 py-6 space-y-5">
      <div>
        <h1 className="text-[20px] font-semibold tracking-tight text-[#F8FAFC]">Upload Contract</h1>
        <p className="text-[13px] text-[#94A3B8] mt-0.5">
          Upload a PDF agreement to extract its obligations and risks with page references.
        </p>
      </div>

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
          'rounded-xl border border-dashed p-8 text-center cursor-pointer bg-[#0D1528]',
          dragActive ? 'border-[#FACC15]' : 'border-[#2B4068]'
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <FileUp className="w-6 h-6 mx-auto text-[#FACC15]" />
        <div className="mt-3 text-[14px] font-medium text-[#F8FAFC]">
          Drop your contract PDF here, or click to browse
        </div>
        <p className="mt-1 text-[12px] text-[#64748B]">PDF up to 50 MB</p>
        {file && (
          <div className="mt-3 font-mono text-[12px] text-[#F8FAFC]">
            {file.name} · {(file.size / (1024 * 1024)).toFixed(2)} MB
          </div>
        )}
      </div>

      <div className={cn(card, 'space-y-3')}>
        <label htmlFor="gemini-key" className="block text-[12px] font-medium text-[#94A3B8]">
          Your Gemini API key (from Google AI Studio)
        </label>
        <input
          id="gemini-key"
          type="password"
          autoComplete="off"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          className="w-full h-9 px-3 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[13px] text-[#F8FAFC]"
        />
        <p className="text-[11px] text-[#64748B]">
          Your PDF and key are sent from this browser to Google's Gemini API. This page does not save them.
        </p>
        <button
          onClick={handleStart}
          disabled={!file || !apiKey.trim() || isRunning}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#FACC15] disabled:opacity-50 text-[#080D1A] text-[13px] font-semibold cursor-pointer"
        >
          {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          {isRunning ? 'Analysing…' : 'Start AI Analysis'}
        </button>
      </div>

      {error && (
        <div role="alert" className={cn(card, 'text-[13px] text-[#F87171]')}>
          {error}
        </div>
      )}

      {result && !result.isContract && (
        <div className={cn(card, 'text-[13px] text-[#F8FAFC]')}>
          This file does not look like an agreement. {result.summary}
        </div>
      )}

      {result?.isContract && (
        <div className="space-y-5 text-[13px] text-[#F8FAFC]">
          <div className={cn(card, 'space-y-2')}>
            <h2 className="font-semibold">Summary</h2>
            <p>{result.summary}</p>
            <p className="text-[#94A3B8]">Parties: {result.parties.join(', ') || 'Not stated'}</p>
          </div>

          <div className={cn(card, 'space-y-3')}>
            <h2 className="font-semibold">Obligations ({result.obligations.length})</h2>
            {result.obligations.map((o, i) => (
              <div key={i} className="border-t border-[#1F3050] pt-3">
                <p>
                  <strong>{o.party}:</strong> {o.duty}
                </p>
                <p className="text-[#94A3B8]">Deadline: {o.deadline} · Page {o.page}</p>
                <p className="text-[#64748B] italic">“{o.quote}”</p>
              </div>
            ))}
          </div>

          <div className={cn(card, 'space-y-3')}>
            <h2 className="font-semibold">Risks ({result.risks.length})</h2>
            {result.risks.map((r, i) => (
              <div key={i} className="border-t border-[#1F3050] pt-3">
                <p className="font-medium">
                  {r.severity} · {r.title}
                </p>
                <p className="text-[#94A3B8]">{r.reason} (Page {r.page})</p>
                <p className="text-[#64748B] italic">“{r.quote}”</p>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[#64748B]">
            AI output can be wrong. Check each item against the agreement. This is not legal advice.
          </p>
        </div>
      )}
    </div>
  );
};
