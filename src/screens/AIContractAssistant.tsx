import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@clerk/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Loader2,
  Plus,
  RotateCcw,
  Send,
} from 'lucide-react';
import {
  buildPortfolioContext,
  CITATION_LIBRARY,
} from '../data/mockData';
import { useWorkspace } from '../context/WorkspaceContext';
import { cn, formatShortTime, getRiskBadgeClasses, sanitizeId } from '../lib/utils';
import { AssistantThread, ChatMessage } from '../types';

const SUGGESTED_PROMPTS = [
  'Which contracts auto-renew in the next 60 days?',
  'Compare liability caps across SaaS vendors',
  'What changed between Northstar v1.0 and v2.0?',
];

const CITATION_REGEX = /(\[[^\]]+·\s*p\.\d+\s*§[0-9.]+\])/g;

function extractCitations(text: string): string[] {
  const matches = text.match(CITATION_REGEX) || [];
  return Array.from(new Set(matches));
}

export const AIContractAssistant: React.FC = () => {
  const { getToken } = useAuth();
  const {
    contracts,
    riskFlags,
    obligations,
    threads,
    assistantScope,
    setAssistantScope,
    assistantPrefill,
    clearAssistantPrefill,
    upsertThread,
    openAnalysis,
    appendAuditLog,
  } = useWorkspace();

  const [activeThreadId, setActiveThreadId] = useState<string>(threads[0]?.id || 'thread-renewals');
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string>('');
  const [activeCitationToken, setActiveCitationToken] = useState<string>('[Northstar · p.4 §4.2]');

  const scrollRef = useRef<HTMLDivElement>(null);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? threads[0],
    [threads, activeThreadId]
  );

  const activeCitation = useMemo(
    () => CITATION_LIBRARY[activeCitationToken] ?? Object.values(CITATION_LIBRARY)[0],
    [activeCitationToken]
  );

  const scopeLabel = useMemo(() => {
    if (assistantScope === 'all') return 'All Repository (142)';
    const c = contracts.find((item) => item.id === assistantScope);
    return c ? `${c.counterparty} (${c.version})` : 'All Repository (142)';
  }, [assistantScope, contracts]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [activeThread?.messages.length, streamingText, isStreaming]);

  useEffect(() => {
    if (assistantPrefill) {
      setInput(assistantPrefill);
      clearAssistantPrefill();
    }
  }, [assistantPrefill, clearAssistantPrefill]);

  const createNewThread = () => {
    const id = sanitizeId(`thread-${Date.now()}`);
    const newThread: AssistantThread = {
      id,
      title: 'New Legal Analysis',
      scope: assistantScope,
      updatedAt: formatShortTime(),
      messages: [],
    };
    upsertThread(newThread);
    setActiveThreadId(id);
    setErrorMsg(null);
    setStreamingText('');
  };

  const sendMessage = async (promptOverride?: string) => {
    const promptText = (promptOverride ?? input).trim();
    if (!promptText || isStreaming) return;

    setInput('');
    setErrorMsg(null);
    setLastPrompt(promptText);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: promptText,
      timestamp: formatShortTime(),
    };

    let currentThread: AssistantThread = activeThread ?? {
      id: sanitizeId(`thread-${Date.now()}`),
      title: promptText.slice(0, 48),
      scope: assistantScope,
      updatedAt: formatShortTime(),
      messages: [],
    };

    const nextMessages = [...currentThread.messages, userMsg];
    currentThread = {
      ...currentThread,
      title: currentThread.messages.length === 0 ? promptText.slice(0, 48) : currentThread.title,
      scope: assistantScope,
      updatedAt: formatShortTime(),
      messages: nextMessages,
    };

    setActiveThreadId(currentThread.id);
    await upsertThread(currentThread);

    setIsStreaming(true);
    setStreamingText('');

    try {
      const portfolioContext = buildPortfolioContext(contracts, riskFlags, obligations);
      const sessionToken = await getToken();
      if (!sessionToken) throw new Error('Your session has expired. Please sign in again.');

      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          prompt: promptText,
          scope: assistantScope,
          scopeLabel,
          history: currentThread.messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          portfolioContext,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Assistant returned HTTP ${response.status}`);
      }

      if (!response.body) {
        throw new Error('No response stream received from AI endpoint.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const chunk of parts) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          const evt = JSON.parse(jsonStr);
          if (evt.type === 'delta' && evt.text) {
            accumulated += evt.text;
            setStreamingText(accumulated);
          } else if (evt.type === 'error') {
            throw new Error(evt.message || 'AI streaming error.');
          }
        }
      }

      if (!accumulated.trim()) {
        throw new Error('Empty response returned by AI assistant.');
      }

      const foundCitations = extractCitations(accumulated);
      if (foundCitations.length > 0 && CITATION_LIBRARY[foundCitations[0]]) {
        setActiveCitationToken(foundCitations[0]);
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: accumulated,
        timestamp: formatShortTime(),
        citations: foundCitations,
      };

      await upsertThread({
        ...currentThread,
        updatedAt: formatShortTime(),
        messages: [...nextMessages, assistantMsg],
      });

      await appendAuditLog(
        `Asked AI Assistant: "${promptText.slice(0, 60)}"`,
        scopeLabel,
        'AI Query'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to complete AI request.';
      setErrorMsg(msg);
    } finally {
      setIsStreaming(false);
      setStreamingText('');
    }
  };

  // Renders plain text children with clickable yellow inline citation pills
  const renderWithCitations = (children: React.ReactNode): React.ReactNode => {
    return React.Children.map(children, (child) => {
      if (typeof child !== 'string') return child;
      const parts = child.split(CITATION_REGEX);
      if (parts.length === 1) return child;
      return parts.map((part, idx) => {
        if (part.match(/^\[[^\]]+·\s*p\.\d+\s*§[0-9.]+\]$/)) {
          const isKnown = Boolean(CITATION_LIBRARY[part]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (isKnown) setActiveCitationToken(part);
              }}
              className={cn(
                'inline-flex items-center font-mono text-[11px] px-1.5 py-0.5 mx-0.5 rounded transition-colors align-baseline cursor-pointer',
                activeCitationToken === part
                  ? 'bg-[#FACC15] text-[#080D1A] font-medium'
                  : 'bg-[rgba(250,204,21,0.14)] text-[#FACC15] hover:bg-[rgba(250,204,21,0.24)]'
              )}
              title={isKnown ? 'Preview verbatim clause excerpt' : 'Citation reference'}
            >
              {part}
            </button>
          );
        }
        return part;
      });
    });
  };

  const markdownComponents = {
    p: ({ children }: { children?: React.ReactNode }) => (
      <p className="text-[13px] leading-relaxed text-[#E4E4E7] my-2">{renderWithCitations(children)}</p>
    ),
    li: ({ children }: { children?: React.ReactNode }) => (
      <li className="text-[13px] leading-relaxed text-[#E4E4E7] ml-4 list-disc my-1">
        {renderWithCitations(children)}
      </li>
    ),
    h3: ({ children }: { children?: React.ReactNode }) => (
      <h3 className="text-[13px] font-semibold text-[#F8FAFC] mt-3 mb-1.5">{children}</h3>
    ),
    table: ({ children }: { children?: React.ReactNode }) => (
      <div className="overflow-x-auto my-3 rounded-lg border border-[#1F3050]">
        <table className="w-full text-left border-collapse text-[12px]">{children}</table>
      </div>
    ),
    thead: ({ children }: { children?: React.ReactNode }) => (
      <thead className="bg-[#080D1A] border-b border-[#1F3050] text-[11px] text-[#64748B]">
        {children}
      </thead>
    ),
    th: ({ children }: { children?: React.ReactNode }) => (
      <th className="py-2 px-3 font-medium whitespace-nowrap">{children}</th>
    ),
    td: ({ children }: { children?: React.ReactNode }) => (
      <td className="py-2 px-3 border-t border-[#1F3050] text-[#E4E4E7] tabular-nums">
        {renderWithCitations(children)}
      </td>
    ),
    code: ({ children }: { children?: React.ReactNode }) => (
      <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#142038] text-[#FACC15]">
        {children}
      </code>
    ),
    strong: ({ children }: { children?: React.ReactNode }) => (
      <strong className="font-semibold text-[#F8FAFC]">{children}</strong>
    ),
  };

  return (
    <div className="h-full flex flex-col lg:flex-row overflow-hidden bg-[#080D1A]">
      {/* Left History & Scope Rail (240px) */}
      <aside className="lg:w-[240px] shrink-0 bg-[#0D1528] border-b lg:border-b-0 lg:border-r border-[#1F3050] flex flex-col">
        <div className="p-3 space-y-2.5 border-b border-[#1F3050]">
          <label className="block text-[11px] font-medium text-[#64748B]">Analysis Scope</label>
          <select
            value={assistantScope}
            onChange={(e) => setAssistantScope(e.target.value)}
            aria-label="Analysis scope"
            className="w-full h-8 px-2.5 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[12px] text-[#F8FAFC] focus:outline-none cursor-pointer"
          >
            <option value="all">All Repository (142)</option>
            {contracts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortName} {c.version}
              </option>
            ))}
          </select>

          <button
            onClick={createNewThread}
            className="w-full inline-flex items-center justify-center gap-1.5 h-8 rounded-lg bg-[#142038] border border-[#1F3050] hover:border-[#2B4068] text-[12px] font-medium text-[#F8FAFC] cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Thread
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          <div className="px-2 py-1 text-[10px] font-medium text-[#64748B] uppercase tracking-wider">
            Saved Conversations
          </div>
          {threads.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setActiveThreadId(t.id);
                setErrorMsg(null);
              }}
              className={cn(
                'w-full text-left px-2.5 py-2 rounded-lg transition-colors cursor-pointer',
                activeThread?.id === t.id
                  ? 'bg-[#142038] text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:bg-[#142038]/60 hover:text-[#F8FAFC]'
              )}
            >
              <div className="text-[12px] font-medium truncate">{t.title}</div>
              <div className="font-mono text-[10px] text-[#64748B] mt-0.5">{t.updatedAt}</div>
            </button>
          ))}
        </div>
      </aside>

      {/* Centre Chat Canvas */}
      <section className="flex-1 flex flex-col min-w-0 min-h-0">
        <div className="shrink-0 h-11 px-5 bg-[#0D1528] border-b border-[#1F3050] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[13px] font-semibold text-[#F8FAFC] truncate">
              {activeThread?.title || 'Asterisk AI Assistant'}
            </span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#142038] border border-[#1F3050] text-[#94A3B8] shrink-0">
              Scope: {scopeLabel}
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#64748B] hidden sm:inline">
            Grounded citations active
          </span>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {activeThread && activeThread.messages.length === 0 && !isStreaming && (
            <div className="max-w-2xl mx-auto py-8 space-y-5">
              <div>
                <h2 className="text-[18px] font-semibold text-[#F8FAFC]">
                  Query your contract portfolio with cited precision
                </h2>
                <p className="text-[13px] text-[#94A3B8] mt-1">
                  Responses pull verbatim sections from active MSAs, DPAs, Vendor agreements, and NDAs scoped to{' '}
                  <span className="text-[#F8FAFC] font-medium">{scopeLabel}</span>.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => sendMessage(prompt)}
                    className="text-left p-3.5 rounded-xl bg-[#0D1528] border border-[#1F3050] hover:border-[#FACC15]/50 hover:bg-[#142038] text-[13px] text-[#F8FAFC] transition-colors cursor-pointer flex items-center justify-between gap-3"
                  >
                    <span>{prompt}</span>
                    <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeThread?.messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                'max-w-3xl',
                msg.role === 'user' ? 'ml-auto' : 'mr-auto w-full'
              )}
            >
              {msg.role === 'user' ? (
                <div className="rounded-xl bg-[#142038] border border-[#1F3050] px-4 py-3 text-[13px] text-[#F8FAFC]">
                  <div className="text-[10px] font-mono text-[#64748B] mb-1">
                    You · {msg.timestamp}
                  </div>
                  {msg.content}
                </div>
              ) : (
                <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] px-5 py-4">
                  <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#1F3050]">
                    <span className="text-[11px] font-semibold text-[#FACC15]">
                      Asterisk AI
                    </span>
                    <span className="font-mono text-[10px] text-[#64748B]">{msg.timestamp}</span>
                  </div>
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                    {msg.content}
                  </ReactMarkdown>
                </div>
              )}
            </div>
          ))}

          {isStreaming && (
            <div className="max-w-3xl w-full rounded-xl bg-[#0D1528] border border-[#FACC15]/35 px-5 py-4">
              <div className="flex items-center gap-2 pb-2 mb-2 border-b border-[#1F3050]">
                <Loader2 className="w-3.5 h-3.5 text-[#FACC15] animate-spin" />
                <span className="text-[11px] font-semibold text-[#FACC15]">
                  {streamingText ? 'Asterisk AI · Streaming citations' : 'Searching repository clauses...'}
                </span>
              </div>
              {streamingText ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                  {streamingText}
                </ReactMarkdown>
              ) : (
                <div className="space-y-2 py-1">
                  <div className="h-3 w-3/4 rounded skeleton-shimmer" />
                  <div className="h-3 w-1/2 rounded skeleton-shimmer" />
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="max-w-3xl rounded-xl bg-[rgba(239,68,68,0.14)] border border-[#FACC15]/40 px-4 py-3 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                <div className="text-[12px] text-[#F8FAFC]">{errorMsg}</div>
              </div>
              {lastPrompt && (
                <button
                  onClick={() => sendMessage(lastPrompt)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#142038] border border-[#1F3050] text-[11px] text-[#F8FAFC] cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Retry
                </button>
              )}
            </div>
          )}

          {activeThread && activeThread.messages.length > 0 && !isStreaming && (
            <div className="max-w-3xl flex flex-wrap gap-2 pt-1">
              {SUGGESTED_PROMPTS.map((chip) => (
                <button
                  key={chip}
                  onClick={() => sendMessage(chip)}
                  className="px-2.5 py-1 rounded-lg bg-[#0D1528] border border-[#1F3050] hover:border-[#2B4068] text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Composer Footer */}
        <div className="shrink-0 p-4 border-t border-[#1F3050] bg-[#0D1528]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="max-w-3xl mx-auto flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isStreaming}
              placeholder={`Ask about ${scopeLabel} (e.g., renewal notice, price caps, liability)...`}
              className="flex-1 h-10 px-3.5 rounded-lg bg-[#080D1A] border border-[#1F3050] focus:border-[#FACC15]/60 text-[13px] text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isStreaming || !input.trim()}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] disabled:opacity-50 text-[#080D1A] text-[12px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
          <p className="max-w-3xl mx-auto mt-2 text-[11px] text-[#64748B] text-center">
            Decision support only — verify flagged clauses with legal counsel.
          </p>
        </div>
      </section>

      {/* Right Context Panel: Live Source Citation Preview (300px) */}
      <aside className="lg:w-[300px] shrink-0 bg-[#0D1528] border-t lg:border-t-0 lg:border-l border-[#1F3050] flex flex-col">
        <div className="h-11 px-4 border-b border-[#1F3050] flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5 text-[#FACC15]" />
          <span className="text-[12px] font-semibold text-[#F8FAFC]">Live Source Citation Preview</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeCitation && (
            <div className="rounded-xl bg-[#080D1A] border border-[#1F3050] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-[#FACC15]">{activeCitation.clauseId}</span>
                <span className={cn('text-[10px] font-medium px-1.5 py-0.5 rounded', getRiskBadgeClasses(activeCitation.riskLevel))}>
                  {activeCitation.riskLevel} Risk
                </span>
              </div>

              <div>
                <div className="text-[12px] font-semibold text-[#F8FAFC] leading-snug">
                  {activeCitation.contractTitle}
                </div>
                <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
                  Page {activeCitation.page} · {activeCitation.sectionTitle}
                </div>
              </div>

              <blockquote className="p-3 rounded-lg bg-[rgba(59,130,246,0.08)] border border-[#FACC15]/30 text-[12px] leading-relaxed text-[#E4E4E7]">
                &ldquo;{activeCitation.excerpt}&rdquo;
              </blockquote>

              <button
                onClick={() => openAnalysis(activeCitation.contractId, activeCitation.clauseId)}
                className="w-full inline-flex items-center justify-center gap-1.5 h-8 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] text-[#080D1A] text-[12px] font-semibold cursor-pointer transition-colors"
              >
                Open in AI Analysis →
              </button>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-[#64748B]">Cited Clauses in Library</div>
            <div className="space-y-1">
              {Object.values(CITATION_LIBRARY).map((snippet) => (
                <button
                  key={snippet.token}
                  onClick={() => setActiveCitationToken(snippet.token)}
                  className={cn(
                    'w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-mono transition-colors cursor-pointer truncate',
                    activeCitationToken === snippet.token
                      ? 'bg-[rgba(250,204,21,0.14)] text-[#FACC15]'
                      : 'text-[#94A3B8] hover:bg-[#142038]'
                  )}
                >
                  {snippet.token}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
