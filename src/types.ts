export type ScreenId =
  | 'overview'
  | 'contracts'
  | 'upload'
  | 'analysis'
  | 'obligations'
  | 'compare'
  | 'assistant'
  | 'settings';

export type AgreementType = 'SaaS' | 'Vendor' | 'DPA' | 'NDA';
export type RiskLevel = 'High' | 'Medium' | 'Low';
export type ContractStatus = 'Active' | 'In Review' | 'Renewal Window' | 'Executed';
export type FlagReviewStatus = 'open' | 'approved' | 'escalated' | 'reviewed';
export type ObligationCategory = 'Renewal' | 'Payment' | 'Compliance' | 'SLA' | 'Audit';
export type ResponsibleParty = 'Acme Corp' | 'Counterparty';
export type ObligationStatus = 'pending' | 'completed';

export interface ContractKeyTerm {
  id: string;
  label: string;
  value: string;
  clauseId: string;
  page: number;
  highlight?: 'high' | 'medium' | 'normal';
}

export interface ContractRecord {
  id: string;
  title: string;
  counterparty: string;
  shortName: string;
  type: AgreementType;
  version: string;
  availableVersions: string[];
  annualValue: number;
  annualValueLabel: string;
  effectiveDate: string;
  expiryDate: string;
  renewalDays: number | null;
  autoRenewal: boolean;
  riskScore: number;
  riskLevel: RiskLevel;
  status: ContractStatus;
  owner: string;
  ownerInitials: string;
  confidentiality: 'Confidential' | 'Highly Confidential' | 'Standard';
  summary: string;
  keyTerms: ContractKeyTerm[];
  updatedAt?: string;
}

export interface RiskFlag {
  id: string;
  contractId: string;
  clauseId: string;
  page: number;
  severity: RiskLevel;
  title: string;
  impact: string;
  recommendation: string;
  confidence: number;
  status: FlagReviewStatus;
  anchorNumber?: number;
}

export interface ObligationItem {
  id: string;
  contractId: string;
  contractShortName: string;
  title: string;
  counterparty: string;
  category: ObligationCategory;
  responsibleParty: ResponsibleParty;
  owner: string;
  ownerInitials: string;
  dueDate: string; // YYYY-MM-DD
  dueLabel: string;
  daysDelta: number; // negative = overdue
  clauseId: string;
  page: number;
  priority: RiskLevel;
  status: ObligationStatus;
  reminderEnabled: boolean;
  verified?: boolean;
}

export interface CitationSnippet {
  token: string; // e.g. "[Northstar · p.4 §4.2]"
  contractId: string;
  contractTitle: string;
  clauseId: string;
  page: number;
  sectionTitle: string;
  excerpt: string;
  riskLevel: RiskLevel;
  version: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citations?: string[];
  error?: boolean;
}

export interface AssistantThread {
  id: string;
  title: string;
  scope: string; // 'all' or contractId
  updatedAt: string;
  messages: ChatMessage[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  action: string;
  target: string;
  category: 'Upload' | 'Risk Review' | 'Obligation' | 'Policy' | 'AI Query' | 'Auth';
}

export interface WorkspaceSettings {
  organizationName: string;
  workspaceDomain: string;
  primaryOwner: string;
  alertThresholds: {
    d90: { email: boolean; slack: boolean };
    d60: { email: boolean; slack: boolean };
    d30: { email: boolean; slack: boolean };
    d14: { email: boolean; slack: boolean };
  };
  groundingStrictness: 'Strict Citations Required' | 'Balanced Verification' | 'Exploratory';
  riskWeights: {
    renewalSensitivity: number;
    liabilityWeight: number;
    priceEscalationWeight: number;
  };
  autoFlags: {
    evergreenRenewal: boolean;
    uncappedLiability: boolean;
    indemnityShift: boolean;
    priceEscalationOver5: boolean;
  };
  integrations: {
    slack: boolean;
    docusign: boolean;
    googleDrive: boolean;
    salesforce: boolean;
    teams: boolean;
  };
  webhooks: { id: string; url: string; event: string; active: boolean }[];
}

export interface DocumentClauseBlock {
  clauseId: string;
  sectionNumber: string;
  heading: string;
  page: number;
  paragraphs: string[];
  highlightSeverity?: 'high' | 'medium' | 'none';
  anchorNumber?: number;
  highlightedPhrase?: string;
}

export interface DiffSegment {
  id: string;
  section: string;
  heading: string;
  changeType: 'modified' | 'added' | 'removed' | 'unchanged';
  riskImpact: RiskLevel | 'Neutral';
  riskNote: string;
  leftLine: number;
  rightLine: number;
  leftText: string;
  rightText: string;
  deltaBadge?: string;
}
