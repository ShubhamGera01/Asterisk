import React, { useState } from 'react';
import {
  Bell,
  Building2,
  Plug,
  Save,
  Shield,
  Sliders,
  Users,
  Webhook,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { cn } from '../lib/utils';
import { WorkspaceSettings } from '../types';

type SettingsTab =
  | 'organization'
  | 'policies'
  | 'alerts'
  | 'integrations'
  | 'team'
  | 'audit';

const TABS: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'organization', label: 'Organization', icon: Building2 },
  { id: 'policies', label: 'AI & Risk Policies', icon: Sliders },
  { id: 'alerts', label: 'Alert Thresholds', icon: Bell },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'team', label: 'Team & Roles (RBAC)', icon: Users },
  { id: 'audit', label: 'Security & Audit Log', icon: Shield },
];

const INTEGRATIONS_META: {
  key: keyof WorkspaceSettings['integrations'];
  name: string;
  desc: string;
}[] = [
  { key: 'slack', name: 'Slack', desc: 'Send renewal alerts and escalation flags to #legal-ops.' },
  { key: 'docusign', name: 'DocuSign', desc: 'Auto-ingest executed agreements and redline packets.' },
  { key: 'googleDrive', name: 'Google Drive', desc: 'Watch shared contract repositories for new versions.' },
  { key: 'salesforce', name: 'Salesforce', desc: 'Sync counterparty account values and renewal dates.' },
  { key: 'teams', name: 'Microsoft Teams', desc: 'Deliver weekly obligation digests to counsel channels.' },
];

const TEAM_MEMBERS = [
  { name: 'Sarah Chen', role: 'Head of Ops', access: 'Admin', email: 's.chen@acmecorp.com' },
  { name: 'David Park', role: 'Procurement Lead', access: 'Editor', email: 'd.park@acmecorp.com' },
  { name: 'Elena Rostova', role: 'Privacy Counsel', access: 'Approver', email: 'e.rostova@acmecorp.com' },
  { name: 'Marcus Vance', role: 'Commercial Analyst', access: 'Viewer', email: 'm.vance@acmecorp.com' },
];

export const SettingsScreen: React.FC = () => {
  const { settings, updateSettings, auditLogs, showToast } = useWorkspace();
  const [activeTab, setActiveTab] = useState<SettingsTab>('policies');
  const [draft, setDraft] = useState<WorkspaceSettings>(settings);

  const saveDraft = (note?: string) => {
    updateSettings(draft, note);
  };

  const toggleIntegration = (key: keyof WorkspaceSettings['integrations'], label: string) => {
    const next = {
      ...draft,
      integrations: {
        ...draft.integrations,
        [key]: !draft.integrations[key],
      },
    };
    setDraft(next);
    updateSettings(next, `${next.integrations[key] ? 'Connected' : 'Disconnected'} ${label} integration`);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight text-[#F8FAFC]">Settings</h1>
          <p className="text-[13px] text-[#94A3B8] mt-0.5">
            Configure organization defaults, alert thresholds, AI grounding policies, and audit trails.
          </p>
        </div>

        <button
          onClick={() => saveDraft('Saved workspace configuration')}
          className="inline-flex items-center gap-1.5 h-8 px-4 rounded-lg bg-[#FACC15] hover:bg-[#EAB308] text-[#080D1A] text-[12px] font-semibold cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          Save Changes
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Inner Tab Menu */}
        <nav className="lg:col-span-3 rounded-xl bg-[#0D1528] border border-[#1F3050] p-2 space-y-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'w-full flex items-center gap-2.5 h-9 px-3 rounded-lg text-[13px] font-medium transition-colors cursor-pointer',
                  isActive
                    ? 'bg-[#142038] text-[#FACC15]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#142038]/60'
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Settings Panel */}
        <div className="lg:col-span-9 space-y-5">
          {activeTab === 'organization' && (
            <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] p-5 space-y-4">
              <h2 className="text-[15px] font-semibold text-[#F8FAFC]">Organization Profile</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-medium text-[#94A3B8] mb-1.5">
                    Organization Name
                  </label>
                  <input
                    value={draft.organizationName}
                    onChange={(e) => setDraft({ ...draft, organizationName: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[13px] text-[#F8FAFC] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#94A3B8] mb-1.5">
                    Primary Legal Domain
                  </label>
                  <input
                    value={draft.workspaceDomain}
                    onChange={(e) => setDraft({ ...draft, workspaceDomain: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[13px] font-mono text-[#F8FAFC] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[12px] font-medium text-[#94A3B8] mb-1.5">
                    Workspace Owner
                  </label>
                  <input
                    value={draft.primaryOwner}
                    onChange={(e) => setDraft({ ...draft, primaryOwner: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[13px] text-[#F8FAFC] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'alerts' && (
            <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] p-5 space-y-4">
              <div>
                <h2 className="text-[15px] font-semibold text-[#F8FAFC]">Pre-Renewal Alert Thresholds</h2>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Trigger automated opt-out notifications across Email and Slack prior to contract lock-in.
                </p>
              </div>
              <div className="overflow-x-auto border border-[#1F3050] rounded-lg">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-[#080D1A] border-b border-[#1F3050] text-[11px] text-[#64748B]">
                      <th className="py-2.5 px-4">Threshold Window</th>
                      <th className="py-2.5 px-4 text-center">Email</th>
                      <th className="py-2.5 px-4 text-center">Slack (#legal-ops)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1F3050]">
                    {(
                      [
                        { key: 'd90', label: '90 days before renewal' },
                        { key: 'd60', label: '60 days before renewal' },
                        { key: 'd30', label: '30 days before renewal' },
                        { key: 'd14', label: '14 days before renewal (Urgent)' },
                      ] as const
                    ).map((row) => (
                      <tr key={row.key}>
                        <td className="py-3 px-4 font-medium text-[#F8FAFC]">{row.label}</td>
                        <td className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={draft.alertThresholds[row.key].email}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                alertThresholds: {
                                  ...draft.alertThresholds,
                                  [row.key]: {
                                    ...draft.alertThresholds[row.key],
                                    email: e.target.checked,
                                  },
                                },
                              })
                            }
                            className="accent-[#FACC15] w-4 h-4 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={draft.alertThresholds[row.key].slack}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                alertThresholds: {
                                  ...draft.alertThresholds,
                                  [row.key]: {
                                    ...draft.alertThresholds[row.key],
                                    slack: e.target.checked,
                                  },
                                },
                              })
                            }
                            className="accent-[#FACC15] w-4 h-4 cursor-pointer"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'policies' && (
            <div className="space-y-5">
              <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] p-5 space-y-5">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#F8FAFC]">AI Extraction Rules</h2>
                  <p className="text-[12px] text-[#64748B] mt-0.5">
                    Control citation verification strictness, risk scoring weights, and auto-flag triggers.
                  </p>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#94A3B8] mb-1.5">
                    Grounding Strictness
                  </label>
                  <select
                    value={draft.groundingStrictness}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        groundingStrictness: e.target.value as WorkspaceSettings['groundingStrictness'],
                      })
                    }
                    className="w-full sm:w-80 h-9 px-3 rounded-lg bg-[#080D1A] border border-[#1F3050] text-[13px] text-[#F8FAFC] focus:outline-none cursor-pointer"
                  >
                    <option>Strict Citations Required</option>
                    <option>Balanced Verification</option>
                    <option>Exploratory</option>
                  </select>
                </div>

                <div className="space-y-4 pt-2 border-t border-[#1F3050]">
                  <div className="text-[12px] font-medium text-[#F8FAFC]">Risk Scoring Weights</div>
                  {(
                    [
                      { key: 'renewalSensitivity', label: 'Renewal & Opt-Out Sensitivity' },
                      { key: 'liabilityWeight', label: 'Limitation of Liability Weight' },
                      { key: 'priceEscalationWeight', label: 'Price Escalation Impact' },
                    ] as const
                  ).map((slider) => (
                    <div key={slider.key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="text-[#94A3B8]">{slider.label}</span>
                        <span className="font-mono text-[#FACC15] tabular-nums">
                          {draft.riskWeights[slider.key]}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={100}
                        value={draft.riskWeights[slider.key]}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            riskWeights: {
                              ...draft.riskWeights,
                              [slider.key]: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-[#FACC15] cursor-pointer"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-3 pt-2 border-t border-[#1F3050]">
                  <div className="text-[12px] font-medium text-[#F8FAFC]">Auto-Flag Criteria</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        { key: 'evergreenRenewal', label: 'Evergreen Renewal Clauses' },
                        { key: 'uncappedLiability', label: 'Uncapped Liability' },
                        { key: 'indemnityShift', label: 'Indemnity Shift' },
                        { key: 'priceEscalationOver5', label: 'Price Escalation > 5%' },
                      ] as const
                    ).map((item) => {
                      const enabled = draft.autoFlags[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              autoFlags: { ...draft.autoFlags, [item.key]: !enabled },
                            })
                          }
                          className={cn(
                            'flex items-center justify-between p-3 rounded-lg border text-left transition-colors cursor-pointer',
                            enabled
                              ? 'bg-[rgba(16,185,129,0.12)] border-[#FACC15]/40 text-[#F8FAFC]'
                              : 'bg-[#080D1A] border-[#1F3050] text-[#94A3B8]'
                          )}
                        >
                          <span className="text-[12px] font-medium">{item.label}</span>
                          <span className={cn('text-[10px] font-mono', enabled ? 'text-[#FACC15]' : 'text-[#64748B]')}>
                            {enabled ? 'ON' : 'OFF'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'integrations' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {INTEGRATIONS_META.map((item) => {
                  const connected = draft.integrations[item.key];
                  return (
                    <div
                      key={item.key}
                      className="p-4 rounded-xl bg-[#0D1528] border border-[#1F3050] flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold text-[#F8FAFC]">{item.name}</span>
                          <span
                            className={cn(
                              'text-[10px] font-medium px-2 py-0.5 rounded',
                              connected
                                ? 'text-[#34D399] bg-[rgba(16,185,129,0.12)]'
                                : 'text-[#94A3B8] bg-[#142038]'
                            )}
                          >
                            {connected ? 'Connected' : 'Disconnected'}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#64748B] mt-1.5">{item.desc}</p>
                      </div>
                      <button
                        onClick={() => toggleIntegration(item.key, item.name)}
                        className="self-start h-7 px-3 rounded-md border border-[#1F3050] bg-[#080D1A] hover:border-[#2B4068] text-[11px] font-medium text-[#F8FAFC] cursor-pointer"
                      >
                        Configure
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Clean Empty Webhook State Box */}
              <div className="rounded-xl bg-[#0D1528] border border-dashed border-[#2B4068] p-6 text-center space-y-2">
                <Webhook className="w-5 h-5 text-[#64748B] mx-auto" />
                <div className="text-[13px] font-semibold text-[#F8FAFC]">
                  No outbound webhooks configured
                </div>
                <p className="text-[12px] text-[#64748B] max-w-md mx-auto">
                  Stream signed contract events, flag escalations, and renewal cutoffs to your internal SIEM or procurement ERP.
                </p>
                <button
                  onClick={() => showToast('Webhook endpoint builder opened (preview).', 'info')}
                  className="mt-1 inline-flex items-center h-8 px-3 rounded-lg bg-[#142038] border border-[#1F3050] hover:border-[#2B4068] text-[12px] text-[#FACC15] font-medium cursor-pointer"
                >
                  + Add Webhook Endpoint
                </button>
              </div>
            </div>
          )}

          {activeTab === 'team' && (
            <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#1F3050] flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-[#F8FAFC]">Team & Roles (RBAC)</h2>
                <span className="font-mono text-[11px] text-[#64748B]">4 active seats</span>
              </div>
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#080D1A] border-b border-[#1F3050] text-[11px] text-[#64748B]">
                    <th className="py-2.5 px-5">Member</th>
                    <th className="py-2.5 px-3">Title</th>
                    <th className="py-2.5 px-5 text-right">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F3050]">
                  {TEAM_MEMBERS.map((m) => (
                    <tr key={m.email}>
                      <td className="py-3 px-5">
                        <div className="font-medium text-[#F8FAFC]">{m.name}</div>
                        <div className="font-mono text-[11px] text-[#64748B]">{m.email}</div>
                      </td>
                      <td className="py-3 px-3 text-[#94A3B8]">{m.role}</td>
                      <td className="py-3 px-5 text-right">
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#142038] border border-[#1F3050] text-[#F8FAFC]">
                          {m.access}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Always-visible compact Audit Log preview table at bottom */}
          <div className="rounded-xl bg-[#0D1528] border border-[#1F3050] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#1F3050] flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-[#F8FAFC]">Security & Audit Log</h2>
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                {auditLogs.length} events
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="bg-[#080D1A] border-b border-[#1F3050] text-[11px] text-[#64748B]">
                    <th className="py-2.5 px-5">Timestamp</th>
                    <th className="py-2.5 px-3">Actor</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-5 text-right">Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F3050]">
                  {auditLogs.slice(0, activeTab === 'audit' ? 20 : 5).map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-5 font-mono text-[11px] text-[#64748B] whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-[#F8FAFC] whitespace-nowrap">
                        {log.actor}
                      </td>
                      <td className="py-2.5 px-3 text-[#94A3B8]">{log.action}</td>
                      <td className="py-2.5 px-5 text-right font-mono text-[11px] text-[#94A3B8] whitespace-nowrap">
                        {log.target}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
