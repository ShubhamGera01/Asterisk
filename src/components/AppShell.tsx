import React, { useEffect, useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  FileText,
  GitCompare,
  LayoutDashboard,
  ListChecks,
  LogIn,
  LogOut,
  MessageSquareText,
  Plus,
  Search,
  Settings,
  Upload,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { cn, getRiskBadgeClasses } from '../lib/utils';
import { ScreenId } from '../types';
import { CommandPalette } from './CommandPalette';

const SCREEN_TITLES: Record<ScreenId, { section: string; label: string }> = {
  overview: { section: 'Workspace', label: 'Overview Dashboard' },
  contracts: { section: 'Repository', label: 'Contracts' },
  upload: { section: 'Ingestion', label: 'Upload Contract' },
  analysis: { section: 'Review', label: 'AI Analysis' },
  obligations: { section: 'Operations', label: 'Obligations' },
  compare: { section: 'Review', label: 'Compare Versions' },
  assistant: { section: 'Intelligence', label: 'AI Assistant' },
  settings: { section: 'Workspace', label: 'Settings' },
};

const NAV_ITEMS: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'contracts', label: 'Contracts', icon: FileText },
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'analysis', label: 'AI Analysis', icon: FileSearch },
  { id: 'obligations', label: 'Obligations', icon: ListChecks },
  { id: 'compare', label: 'Compare Versions', icon: GitCompare },
  { id: 'assistant', label: 'AI Assistant', icon: MessageSquareText },
];

function AsteriskLogo({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="20" height="20" rx="5" fill="#2563EB" fillOpacity="0.22" stroke="#3B82F6" strokeWidth="1.5" />
        <path d="M12 6.8V17.2M7.5 9.4L16.5 14.6M16.5 9.4L7.5 14.6" stroke="#FACC15" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      {!collapsed && (
        <span className="text-[15px] font-semibold tracking-tight text-[#F8FAFC] whitespace-nowrap truncate">
          Asterisk
        </span>
      )}
    </div>
  );
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeScreen,
    setActiveScreen,
    activeContractId,
    contracts,
    obligations,
    pendingUrgentObligationsCount,
    setCommandOpen,
    openAnalysis,
    user,
    syncStatusLabel,
    signInWithGoogle,
    signOutUser,
    toast,
  } = useWorkspace();

  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const activeContract = contracts.find((c) => c.id === activeContractId);
  const screenMeta = SCREEN_TITLES[activeScreen];

  const urgentNotifications = obligations
    .filter((o) => o.status === 'pending' && o.daysDelta <= 30)
    .slice(0, 4);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
      }
      if (e.key === 'Escape') {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandOpen]);

  const urgentBadgeCount = pendingUrgentObligationsCount || 0;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#080D1A] text-[#F8FAFC]">
      {/* Left Collapsible Sidebar */}
      <aside
        className={cn(
          'flex flex-col shrink-0 bg-[#0D1528] border-r border-[#1F3050] transition-[width] duration-150 select-none z-20',
          collapsed ? 'w-[68px]' : 'w-[240px]'
        )}
      >
        {/* Brand Row */}
        <div className="h-[56px] px-4 flex items-center justify-between border-b border-[#1F3050]">
          <button
            onClick={() => setActiveScreen('overview')}
            className="text-left focus-visible:outline-none cursor-pointer"
            title="Asterisk Overview"
          >
            <AsteriskLogo collapsed={collapsed} />
          </button>
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="p-1 rounded-md text-[#64748B] hover:text-[#F8FAFC] hover:bg-[#142038] transition-colors cursor-pointer"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveScreen(item.id)}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'relative w-full flex items-center gap-2.5 h-9 px-3 rounded-lg text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                  isActive
                    ? 'bg-[#142038] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#142038]/60'
                )}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[#FACC15]"
                    aria-hidden="true"
                  />
                )}
                <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-[#FACC15]' : 'text-[#64748B]')} />
                {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
                {!collapsed && item.id === 'analysis' && (
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[rgba(250,204,21,0.14)] text-[#FACC15] shrink-0">
                    Active
                  </span>
                )}
                {!collapsed && item.id === 'obligations' && (
                  <span className="font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded bg-[#1F3050] text-[#F8FAFC] shrink-0">
                    {urgentBadgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Settings + Profile */}
        <div className="p-2 border-t border-[#1F3050] space-y-2">
          <button
            onClick={() => setActiveScreen('settings')}
            title={collapsed ? 'Settings' : undefined}
            className={cn(
              'relative w-full flex items-center gap-2.5 h-9 px-3 rounded-lg text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap',
              activeScreen === 'settings'
                ? 'bg-[#142038] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#142038]/60'
            )}
          >
            {activeScreen === 'settings' && (
              <span
                className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[#FACC15]"
                aria-hidden="true"
              />
            )}
            <Settings
              className={cn('w-4 h-4 shrink-0', activeScreen === 'settings' ? 'text-[#FACC15]' : 'text-[#64748B]')}
            />
            {!collapsed && <span>Settings</span>}
          </button>

          <div className={cn('rounded-lg bg-[#142038] border border-[#1F3050]', collapsed ? 'p-2' : 'p-2.5')}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-md bg-[#FACC15] text-[#080D1A] font-semibold text-xs flex items-center justify-center shrink-0">
                {user?.displayName
                  ? user.displayName
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()
                  : 'SC'}
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-semibold text-[#F8FAFC] truncate">
                    Acme Corp Legal Ops
                  </div>
                  <div className="text-[11px] text-[#94A3B8] truncate">
                    {user?.displayName || 'Sarah Chen'} · {user ? 'Synced' : 'Head of Ops'}
                  </div>
                </div>
              )}
            </div>

            {!collapsed && (
              <div className="mt-2 pt-2 border-t border-[#1F3050] flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono text-[#64748B] truncate">{syncStatusLabel}</span>
                {user ? (
                  <button
                    onClick={signOutUser}
                    className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-3 h-3" />
                    Sign out
                  </button>
                ) : (
                  <button
                    onClick={signInWithGoogle}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FACC15] hover:text-[#E4E4E7] cursor-pointer whitespace-nowrap"
                  >
                    <LogIn className="w-3 h-3" />
                    Sign in
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Utility Bar (56px) */}
        <header className="h-[56px] shrink-0 bg-[#0D1528] border-b border-[#1F3050] px-4 lg:px-6 flex items-center justify-between gap-4 z-10">
          {/* Dynamic Breadcrumb */}
          <div className="flex items-center gap-2 text-[13px] min-w-0">
            <span className="text-[#64748B] hidden sm:inline whitespace-nowrap">{screenMeta.section}</span>
            <span className="text-[#2B4068] hidden sm:inline">/</span>
            <span className="font-medium text-[#F8FAFC] whitespace-nowrap truncate">{screenMeta.label}</span>
            {(activeScreen === 'analysis' || activeScreen === 'compare') && activeContract && (
              <>
                <span className="text-[#2B4068] hidden md:inline">/</span>
                <span className="text-[#94A3B8] font-mono text-[12px] hidden md:inline truncate">
                  {activeContract.shortName} {activeContract.version}
                </span>
              </>
            )}
          </div>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setCommandOpen(true)}
              className="hidden md:flex items-center justify-between gap-6 h-8 w-[240px] lg:w-[280px] px-3 rounded-lg bg-[#080D1A] border border-[#1F3050] hover:border-[#2B4068] text-[12px] text-[#64748B] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                <span>Search contracts, clauses...</span>
              </span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#142038] text-[#94A3B8] border border-[#1F3050] shrink-0">
                ⌘K
              </kbd>
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative w-8 h-8 rounded-lg flex items-center justify-center border border-[#1F3050] bg-[#080D1A] hover:border-[#2B4068] text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {urgentNotifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#FACC15]" />
                )}
              </button>

              {notifOpen && (
                <div
                  className="absolute right-0 mt-2 w-[320px] rounded-xl bg-[#0D1528] border border-[#1F3050] shadow-[0_8px_24px_rgba(0,0,0,0.45)] z-50 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-[#1F3050] flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-[#F8FAFC]">Renewal & Risk Alerts</span>
                    <span className="font-mono text-[11px] text-[#FACC15]">{urgentNotifications.length} due</span>
                  </div>
                  <div className="divide-y divide-[#1F3050] max-h-72 overflow-y-auto">
                    {urgentNotifications.length === 0 ? (
                      <div className="p-4 text-[12px] text-[#64748B] text-center">No urgent alerts pending.</div>
                    ) : (
                      urgentNotifications.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setNotifOpen(false);
                            openAnalysis(item.contractId, item.clauseId);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-[#142038] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-[12px] font-medium text-[#F8FAFC] truncate">{item.counterparty}</span>
                            <span className={cn('text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0', getRiskBadgeClasses(item.priority))}>
                              {item.daysDelta < 0 ? `${Math.abs(item.daysDelta)}d overdue` : `${item.daysDelta}d left`}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#94A3B8] line-clamp-1">{item.title}</p>
                          <span className="font-mono text-[10px] text-[#64748B] mt-1 inline-block">{item.clauseId}</span>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="px-4 py-2 border-t border-[#1F3050] bg-[#080D1A]">
                    <button
                      onClick={() => {
                        setNotifOpen(false);
                        setActiveScreen('obligations');
                      }}
                      className="text-[11px] font-medium text-[#FACC15] hover:text-[#E4E4E7] cursor-pointer"
                    >
                      View all obligations →
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setActiveScreen('upload')}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] text-[#080D1A] text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              Upload Contract
            </button>
          </div>
        </header>

        {/* Scrollable Screen Viewport */}
        <main
          className={cn(
            'flex-1 min-h-0 bg-[#080D1A]',
            activeScreen === 'analysis' || activeScreen === 'assistant'
              ? 'overflow-hidden'
              : 'overflow-y-auto'
          )}
        >
          {children}
        </main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#142038] border border-[#2B4068] shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center gap-2.5 text-[12px] text-[#F8FAFC]"
        >
          <span
            className={cn(
              'w-1.5 h-1.5 rounded-full shrink-0',
              toast.tone === 'success'
                ? 'bg-[#10B981]'
                : toast.tone === 'warning'
                  ? 'bg-[#FACC15]'
                  : 'bg-[#FACC15]'
            )}
          />
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
};
