import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithCustomToken,
  signOut,
} from 'firebase/auth';
import { useAuth, useClerk } from '@clerk/react';
import { setClerkTokenGetter } from '../lib/api';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_CONTRACTS,
  INITIAL_OBLIGATIONS,
  INITIAL_RISK_FLAGS,
  INITIAL_SETTINGS,
  INITIAL_THREADS,
} from '../data/mockData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { formatShortTime, formatUtcTimestamp, sanitizeId } from '../lib/utils';
import {
  AssistantThread,
  AuditLogEntry,
  ChatMessage,
  ContractRecord,
  FlagReviewStatus,
  ObligationItem,
  RiskFlag,
  ScreenId,
  WorkspaceSettings,
} from '../types';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'info' | 'success' | 'warning';
}

interface WorkspaceContextValue {
  user: User | null;
  authReady: boolean;
  isSyncing: boolean;
  syncStatusLabel: string;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;

  activeScreen: ScreenId;
  setActiveScreen: (screen: ScreenId) => void;
  activeContractId: string;
  setActiveContractId: (id: string) => void;
  focusedClauseId: string | null;
  setFocusedClauseId: (clauseId: string | null) => void;
  assistantScope: string;
  setAssistantScope: (scope: string) => void;
  assistantPrefill: string | null;
  clearAssistantPrefill: () => void;

  contracts: ContractRecord[];
  riskFlags: RiskFlag[];
  obligations: ObligationItem[];
  threads: AssistantThread[];
  auditLogs: AuditLogEntry[];
  settings: WorkspaceSettings;

  pendingUrgentObligationsCount: number;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;

  openAnalysis: (contractId: string, clauseId?: string | null) => void;
  openCompare: (contractId: string) => void;
  openAssistant: (scope?: string, prefillPrompt?: string | null) => void;

  updateFlagStatus: (flagId: string, status: FlagReviewStatus) => Promise<void>;
  toggleObligationComplete: (obligationId: string) => Promise<void>;
  toggleObligationReminder: (obligationId: string) => Promise<void>;
  toggleObligationVerified: (obligationId: string) => Promise<void>;
  addUploadedContract: (contract: ContractRecord) => Promise<void>;
  upsertThread: (thread: AssistantThread) => Promise<void>;
  updateSettings: (next: WorkspaceSettings, note?: string) => Promise<void>;
  appendAuditLog: (action: string, target: string, category: AuditLogEntry['category']) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { userId: clerkUserId, getToken } = useAuth();
  const { openSignIn, signOut: clerkSignOut } = useClerk();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [activeScreen, setActiveScreen] = useState<ScreenId>('overview');
  const [activeContractId, setActiveContractId] = useState<string>('northstar-msa');
  const [focusedClauseId, setFocusedClauseId] = useState<string | null>('§4.2');
  const [assistantScope, setAssistantScope] = useState<string>('all');
  const [assistantPrefill, setAssistantPrefill] = useState<string | null>(null);

  const [contracts, setContracts] = useState<ContractRecord[]>(INITIAL_CONTRACTS);
  const [riskFlags, setRiskFlags] = useState<RiskFlag[]>(INITIAL_RISK_FLAGS);
  const [obligations, setObligations] = useState<ObligationItem[]>(INITIAL_OBLIGATIONS);
  const [threads, setThreads] = useState<AssistantThread[]>(INITIAL_THREADS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [settings, setSettings] = useState<WorkspaceSettings>(INITIAL_SETTINGS);

  const [commandOpen, setCommandOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = String(Date.now());
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  // Keep Firebase Auth synchronized with the verified Clerk identity.
  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      if (!cancelled) {
        setUser(nextUser);
        setAuthReady(true);
      }
    });
    return () => { cancelled = true; unsubscribe(); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const syncFirebaseIdentity = async () => {
      if (!clerkUserId) {
        if (auth.currentUser) await signOut(auth);
        setAuthReady(true);
        return;
      }
      try {
        const clerkToken = await getToken();
        if (!clerkToken) throw new Error('Unable to obtain a Clerk session token.');
        const response = await fetch('/api/auth/firebase-token', {
          method: 'POST',
          headers: { Authorization: `Bearer ${clerkToken}` },
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || typeof payload.firebaseToken !== 'string') {
          throw new Error(payload.error || 'Unable to initialize your secure workspace.');
        }
        if (!cancelled) await signInWithCustomToken(auth, payload.firebaseToken);
      } catch (error) {
        console.error('Clerk/Firebase session bridge failed:', error);
        if (!cancelled) showToast('Unable to connect your secure workspace. Please sign in again.', 'warning');
      }
    };
    void syncFirebaseIdentity();
    return () => { cancelled = true; };
  }, [clerkUserId, getToken, showToast]);

  useEffect(() => {
    setClerkTokenGetter(() => getToken());
    return () => setClerkTokenGetter(null);
  }, [getToken]);

  // One-time guarded seed + live Firestore listeners once signed in
  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid) {
      return;
    }

    let cancelled = false;
    const unsubscribers: (() => void)[] = [];

    const setupCloudWorkspace = async () => {
      setIsSyncing(true);
      const userDocRef = doc(db, 'users', uid);

      try {
        const snap = await getDoc(userDocRef);
        const alreadySeeded = snap.exists() && snap.data()?.seeded === true;

        if (!alreadySeeded && !cancelled) {
          const batch = writeBatch(db);
          batch.set(userDocRef, {
            ownerId: uid,
            displayName: (user.displayName || 'Sarah Chen').slice(0, 120),
            organizationName: INITIAL_SETTINGS.organizationName,
            seeded: true,
            settingsJson: JSON.stringify(INITIAL_SETTINGS),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          // Bounded seed: 5 contracts, 7 risk flags, 9 obligations, 2 threads, 5 audit logs (all <= 10)
          for (const c of INITIAL_CONTRACTS) {
            batch.set(doc(db, 'users', uid, 'contracts', c.id), {
              ownerId: uid,
              id: c.id,
              title: c.title,
              counterparty: c.counterparty,
              shortName: c.shortName,
              type: c.type,
              version: c.version,
              annualValue: c.annualValue,
              annualValueLabel: c.annualValueLabel,
              effectiveDate: c.effectiveDate,
              expiryDate: c.expiryDate,
              renewalDays: c.renewalDays ?? -1,
              autoRenewal: c.autoRenewal,
              riskScore: c.riskScore,
              riskLevel: c.riskLevel,
              status: c.status,
              owner: c.owner,
              ownerInitials: c.ownerInitials,
              confidentiality: c.confidentiality,
              summary: c.summary,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const f of INITIAL_RISK_FLAGS) {
            batch.set(doc(db, 'users', uid, 'riskFlags', f.id), {
              ownerId: uid,
              id: f.id,
              contractId: f.contractId,
              clauseId: f.clauseId,
              page: f.page,
              severity: f.severity,
              title: f.title,
              impact: f.impact,
              recommendation: f.recommendation,
              confidence: f.confidence,
              status: f.status,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const o of INITIAL_OBLIGATIONS) {
            batch.set(doc(db, 'users', uid, 'obligations', o.id), {
              ownerId: uid,
              id: o.id,
              contractId: o.contractId,
              title: o.title,
              counterparty: o.counterparty,
              category: o.category,
              responsibleParty: o.responsibleParty,
              owner: o.owner,
              dueDate: o.dueDate,
              clauseId: o.clauseId,
              priority: o.priority,
              status: o.status,
              reminderEnabled: o.reminderEnabled,
              verified: Boolean(o.verified),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const t of INITIAL_THREADS) {
            batch.set(doc(db, 'users', uid, 'threads', t.id), {
              ownerId: uid,
              id: t.id,
              title: t.title,
              scope: t.scope,
              messages: t.messages.slice(0, 40),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          for (const log of INITIAL_AUDIT_LOGS) {
            batch.set(doc(db, 'users', uid, 'auditLogs', log.id), {
              ownerId: uid,
              id: log.id,
              timestamp: log.timestamp,
              actor: log.actor,
              actorRole: log.actorRole,
              action: log.action,
              target: log.target,
              category: log.category,
              createdAt: serverTimestamp(),
            });
          }

          await batch.commit();
        } else if (snap.exists() && snap.data()?.settingsJson) {
          try {
            const parsed = JSON.parse(String(snap.data()?.settingsJson));
            setSettings({ ...INITIAL_SETTINGS, ...parsed });
          } catch {
            // Keep default settings if stored JSON cannot be parsed
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Cloud workspace init error:', err);
          showToast('Cloud sync encountered a permission or network issue.', 'warning');
          try {
            handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
          } catch {
            // Logged in structured format
          }
        }
      } finally {
        if (!cancelled) setIsSyncing(false);
      }

      if (cancelled) return;

      // Subscribe to owner-scoped subcollections with strict bounds and ownerId filter
      const contractsRef = query(
        collection(db, 'users', uid, 'contracts'),
        where('ownerId', '==', uid),
        limit(50)
      );
      unsubscribers.push(
        onSnapshot(
          contractsRef,
          (snapshot) => {
            if (snapshot.empty) return;
            const byId = new Map(INITIAL_CONTRACTS.map((c) => [c.id, c]));
            const merged: ContractRecord[] = snapshot.docs.map((d) => {
              const data = d.data();
              const base = byId.get(d.id);
              return {
                id: d.id,
                title: String(data.title ?? base?.title ?? 'Agreement'),
                counterparty: String(data.counterparty ?? base?.counterparty ?? 'Counterparty'),
                shortName: String(data.shortName ?? base?.shortName ?? 'Contract'),
                type: (data.type ?? base?.type ?? 'SaaS') as ContractRecord['type'],
                version: String(data.version ?? base?.version ?? 'v1.0'),
                availableVersions: base?.availableVersions ?? [String(data.version ?? 'v1.0')],
                annualValue: Number(data.annualValue ?? base?.annualValue ?? 0),
                annualValueLabel: String(data.annualValueLabel ?? base?.annualValueLabel ?? '$0'),
                effectiveDate: String(data.effectiveDate ?? base?.effectiveDate ?? 'Jan 01, 2027'),
                expiryDate: String(data.expiryDate ?? base?.expiryDate ?? 'Dec 31, 2027'),
                renewalDays:
                  typeof data.renewalDays === 'number' && data.renewalDays >= 0
                    ? data.renewalDays
                    : base?.renewalDays ?? null,
                autoRenewal: Boolean(data.autoRenewal ?? base?.autoRenewal ?? false),
                riskScore: Number(data.riskScore ?? base?.riskScore ?? 35),
                riskLevel: (data.riskLevel ?? base?.riskLevel ?? 'Medium') as ContractRecord['riskLevel'],
                status: (data.status ?? base?.status ?? 'In Review') as ContractRecord['status'],
                owner: String(data.owner ?? base?.owner ?? 'Sarah Chen'),
                ownerInitials: String(data.ownerInitials ?? base?.ownerInitials ?? 'SC'),
                confidentiality: (data.confidentiality ?? base?.confidentiality ?? 'Confidential') as ContractRecord['confidentiality'],
                summary: String(data.summary ?? base?.summary ?? ''),
                keyTerms: base?.keyTerms ?? INITIAL_CONTRACTS[0].keyTerms,
              };
            });
            setContracts(merged);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, `users/${uid}/contracts`);
          }
        )
      );

      const flagsRef = query(
        collection(db, 'users', uid, 'riskFlags'),
        where('ownerId', '==', uid),
        limit(50)
      );
      unsubscribers.push(
        onSnapshot(
          flagsRef,
          (snapshot) => {
            if (snapshot.empty) return;
            const byId = new Map(INITIAL_RISK_FLAGS.map((f) => [f.id, f]));
            const nextFlags: RiskFlag[] = snapshot.docs.map((d) => {
              const data = d.data();
              const base = byId.get(d.id);
              return {
                id: d.id,
                contractId: String(data.contractId ?? base?.contractId ?? 'northstar-msa'),
                clauseId: String(data.clauseId ?? base?.clauseId ?? '§4.2'),
                page: Number(data.page ?? base?.page ?? 4),
                severity: (data.severity ?? base?.severity ?? 'Medium') as RiskFlag['severity'],
                title: String(data.title ?? base?.title ?? 'Clause Review Flag'),
                impact: String(data.impact ?? base?.impact ?? ''),
                recommendation: String(data.recommendation ?? base?.recommendation ?? ''),
                confidence: Number(data.confidence ?? base?.confidence ?? 95),
                status: (data.status ?? base?.status ?? 'open') as FlagReviewStatus,
                anchorNumber: base?.anchorNumber,
              };
            });
            setRiskFlags(nextFlags);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, `users/${uid}/riskFlags`);
          }
        )
      );

      const oblRef = query(
        collection(db, 'users', uid, 'obligations'),
        where('ownerId', '==', uid),
        limit(50)
      );
      unsubscribers.push(
        onSnapshot(
          oblRef,
          (snapshot) => {
            if (snapshot.empty) return;
            const byId = new Map(INITIAL_OBLIGATIONS.map((o) => [o.id, o]));
            const nextObl: ObligationItem[] = snapshot.docs.map((d) => {
              const data = d.data();
              const base = byId.get(d.id);
              return {
                id: d.id,
                contractId: String(data.contractId ?? base?.contractId ?? 'northstar-msa'),
                contractShortName: base?.contractShortName ?? 'Contract',
                title: String(data.title ?? base?.title ?? 'Obligation'),
                counterparty: String(data.counterparty ?? base?.counterparty ?? 'Counterparty'),
                category: (data.category ?? base?.category ?? 'Compliance') as ObligationItem['category'],
                responsibleParty: (data.responsibleParty ?? base?.responsibleParty ?? 'Acme Corp') as ObligationItem['responsibleParty'],
                owner: String(data.owner ?? base?.owner ?? 'Sarah Chen'),
                ownerInitials: base?.ownerInitials ?? 'SC',
                dueDate: String(data.dueDate ?? base?.dueDate ?? '2027-01-31'),
                dueLabel: base?.dueLabel ?? String(data.dueDate ?? 'Jan 31, 2027'),
                daysDelta: base?.daysDelta ?? 15,
                clauseId: String(data.clauseId ?? base?.clauseId ?? '§4.2'),
                page: base?.page ?? 4,
                priority: (data.priority ?? base?.priority ?? 'Medium') as ObligationItem['priority'],
                status: (data.status ?? base?.status ?? 'pending') as ObligationItem['status'],
                reminderEnabled: Boolean(data.reminderEnabled ?? base?.reminderEnabled ?? false),
                verified: Boolean(data.verified ?? base?.verified ?? false),
              };
            });
            setObligations(nextObl);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, `users/${uid}/obligations`);
          }
        )
      );

      const threadsRef = query(
        collection(db, 'users', uid, 'threads'),
        where('ownerId', '==', uid),
        limit(25)
      );
      unsubscribers.push(
        onSnapshot(
          threadsRef,
          (snapshot) => {
            if (snapshot.empty) return;
            const loaded: AssistantThread[] = snapshot.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                title: String(data.title ?? 'Conversation'),
                scope: String(data.scope ?? 'all'),
                updatedAt: 'Synced',
                messages: Array.isArray(data.messages) ? (data.messages as ChatMessage[]) : [],
              };
            });
            setThreads(loaded);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, `users/${uid}/threads`);
          }
        )
      );

      const auditRef = query(
        collection(db, 'users', uid, 'auditLogs'),
        where('ownerId', '==', uid),
        limit(25)
      );
      unsubscribers.push(
        onSnapshot(
          auditRef,
          (snapshot) => {
            if (snapshot.empty) return;
            const loaded: AuditLogEntry[] = snapshot.docs
              .map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  timestamp: String(data.timestamp ?? ''),
                  actor: String(data.actor ?? 'User'),
                  actorRole: String(data.actorRole ?? 'Member'),
                  action: String(data.action ?? ''),
                  target: String(data.target ?? ''),
                  category: (data.category ?? 'Policy') as AuditLogEntry['category'],
                };
              })
              .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
            setAuditLogs(loaded);
          },
          (error) => {
            handleFirestoreError(error, OperationType.LIST, `users/${uid}/auditLogs`);
          }
        )
      );
    };

    setupCloudWorkspace();

    return () => {
      cancelled = true;
      unsubscribers.forEach((fn) => fn());
    };
  }, [authReady, user, showToast]);

  const appendAuditLog = useCallback(
    async (action: string, target: string, category: AuditLogEntry['category']) => {
      const id = sanitizeId(`aud-${Date.now()}-${Math.floor(Math.random() * 999)}`);
      const entry: AuditLogEntry = {
        id,
        timestamp: formatUtcTimestamp(),
        actor: user?.displayName || 'Sarah Chen',
        actorRole: user ? 'Authenticated User' : 'Head of Ops',
        action: action.slice(0, 240),
        target: target.slice(0, 160),
        category,
      };
      setAuditLogs((prev) => [entry, ...prev].slice(0, 30));

      if (user?.uid) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'auditLogs', id), {
            ownerId: user.uid,
            ...entry,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/auditLogs/${id}`);
        }
      }
    },
    [user]
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      await openSignIn();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled.';
      showToast(msg.includes('closed') ? 'Sign-in window closed.' : 'Unable to open sign-in.', 'warning');
    }
  }, [openSignIn, showToast]);

  const signOutUser = useCallback(async () => {
    await clerkSignOut();
    await signOut(auth);
    showToast('Signed out — browsing local preview workspace.', 'info');
  }, [clerkSignOut, showToast]);

  const openAnalysis = useCallback((contractId: string, clauseId?: string | null) => {
    setActiveContractId(contractId);
    setFocusedClauseId(clauseId ?? '§4.2');
    setActiveScreen('analysis');
  }, []);

  const openCompare = useCallback((contractId: string) => {
    setActiveContractId(contractId);
    setActiveScreen('compare');
  }, []);

  const openAssistant = useCallback((scope = 'all', prefillPrompt: string | null = null) => {
    setAssistantScope(scope);
    if (prefillPrompt) setAssistantPrefill(prefillPrompt);
    setActiveScreen('assistant');
  }, []);

  const clearAssistantPrefill = useCallback(() => {
    setAssistantPrefill(null);
  }, []);

  const updateFlagStatus = useCallback(
    async (flagId: string, status: FlagReviewStatus) => {
      const flag = riskFlags.find((f) => f.id === flagId);
      setRiskFlags((prev) => prev.map((f) => (f.id === flagId ? { ...f, status } : f)));
      showToast(
        status === 'approved'
          ? `Risk flag approved (${flag?.clauseId ?? flagId}).`
          : status === 'escalated'
            ? `Risk flag escalated to Commercial Counsel.`
            : `Flag marked reviewed.`,
        status === 'escalated' ? 'warning' : 'success'
      );

      if (user?.uid) {
        try {
          await updateDoc(doc(db, 'users', user.uid, 'riskFlags', flagId), {
            status,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/riskFlags/${flagId}`);
        }
      }
      await appendAuditLog(
        `Set risk flag status to ${status}`,
        `${flag?.clauseId ?? flagId}`,
        'Risk Review'
      );
    },
    [riskFlags, user, showToast, appendAuditLog]
  );

  const toggleObligationComplete = useCallback(
    async (obligationId: string) => {
      const target = obligations.find((o) => o.id === obligationId);
      if (!target) return;
      const nextStatus: ObligationItem['status'] = target.status === 'completed' ? 'pending' : 'completed';
      setObligations((prev) =>
        prev.map((o) => (o.id === obligationId ? { ...o, status: nextStatus } : o))
      );
      showToast(
        nextStatus === 'completed'
          ? 'Obligation marked complete.'
          : 'Obligation reopened.',
        'success'
      );
      if (user?.uid) {
        try {
          await updateDoc(doc(db, 'users', user.uid, 'obligations', obligationId), {
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/obligations/${obligationId}`);
        }
      }
      await appendAuditLog(
        `Marked obligation ${nextStatus}`,
        `${target.contractShortName} · ${target.clauseId}`,
        'Obligation'
      );
    },
    [obligations, user, showToast, appendAuditLog]
  );

  const toggleObligationReminder = useCallback(
    async (obligationId: string) => {
      const target = obligations.find((o) => o.id === obligationId);
      if (!target) return;
      const next = !target.reminderEnabled;
      setObligations((prev) =>
        prev.map((o) => (o.id === obligationId ? { ...o, reminderEnabled: next } : o))
      );
      showToast(next ? 'Automated renewal reminder enabled.' : 'Reminder muted.', 'info');
      if (user?.uid) {
        try {
          await updateDoc(doc(db, 'users', user.uid, 'obligations', obligationId), {
            reminderEnabled: next,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/obligations/${obligationId}`);
        }
      }
    },
    [obligations, user, showToast]
  );

  const toggleObligationVerified = useCallback(
    async (obligationId: string) => {
      const target = obligations.find((o) => o.id === obligationId);
      if (!target) return;
      const next = !target.verified;
      setObligations((prev) =>
        prev.map((o) => (o.id === obligationId ? { ...o, verified: next } : o))
      );
      if (user?.uid) {
        try {
          await updateDoc(doc(db, 'users', user.uid, 'obligations', obligationId), {
            verified: next,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/obligations/${obligationId}`);
        }
      }
    },
    [obligations, user]
  );

  const addUploadedContract = useCallback(
    async (contract: ContractRecord) => {
      const id = sanitizeId(contract.id);
      const normalized = { ...contract, id };
      setContracts((prev) => [normalized, ...prev]);

      if (user?.uid) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'contracts', id), {
            ownerId: user.uid,
            id,
            title: normalized.title.slice(0, 200),
            counterparty: normalized.counterparty.slice(0, 160),
            shortName: normalized.shortName.slice(0, 60),
            type: normalized.type,
            version: normalized.version.slice(0, 24),
            annualValue: normalized.annualValue,
            annualValueLabel: normalized.annualValueLabel.slice(0, 40),
            effectiveDate: normalized.effectiveDate.slice(0, 40),
            expiryDate: normalized.expiryDate.slice(0, 40),
            renewalDays: normalized.renewalDays ?? -1,
            autoRenewal: normalized.autoRenewal,
            riskScore: normalized.riskScore,
            riskLevel: normalized.riskLevel,
            status: normalized.status,
            owner: normalized.owner.slice(0, 80),
            ownerInitials: normalized.ownerInitials.slice(0, 8),
            confidentiality: normalized.confidentiality,
            summary: normalized.summary.slice(0, 1000),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/contracts/${id}`);
        }
      }

      await appendAuditLog(
        `Uploaded and extracted ${normalized.version}`,
        `${normalized.counterparty} — ${normalized.title}`,
        'Upload'
      );
    },
    [user, appendAuditLog]
  );

  const upsertThread = useCallback(
    async (thread: AssistantThread) => {
      const id = sanitizeId(thread.id);
      const safeMessages = thread.messages.slice(-30).map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content.slice(0, 8000),
        timestamp: m.timestamp || formatShortTime(),
        citations: Array.isArray(m.citations) ? m.citations.slice(0, 12) : [],
      }));
      const cleanThread: AssistantThread = {
        ...thread,
        id,
        title: thread.title.slice(0, 140),
        messages: safeMessages,
      };
      const existsAlready = threads.some((t) => t.id === id);
      setThreads((prev) => {
        const exists = prev.some((t) => t.id === id);
        return exists
          ? prev.map((t) => (t.id === id ? cleanThread : t))
          : [cleanThread, ...prev];
      });

      if (user?.uid) {
        const threadDocRef = doc(db, 'users', user.uid, 'threads', id);
        try {
          if (existsAlready) {
            await updateDoc(threadDocRef, {
              title: cleanThread.title,
              scope: cleanThread.scope.slice(0, 128),
              messages: safeMessages,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(threadDocRef, {
              ownerId: user.uid,
              id,
              title: cleanThread.title,
              scope: cleanThread.scope.slice(0, 128),
              messages: safeMessages,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(
            err,
            existsAlready ? OperationType.UPDATE : OperationType.CREATE,
            `users/${user.uid}/threads/${id}`
          );
        }
      }
    },
    [threads, user]
  );

  const updateSettings = useCallback(
    async (next: WorkspaceSettings, note = 'Updated workspace policy settings') => {
      setSettings(next);
      showToast('Settings saved.', 'success');
      if (user?.uid) {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            organizationName: next.organizationName.slice(0, 160),
            settingsJson: JSON.stringify(next).slice(0, 12000),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
        }
      }
      await appendAuditLog(note, 'Workspace Settings', 'Policy');
    },
    [user, showToast, appendAuditLog]
  );

  const pendingUrgentObligationsCount = useMemo(
    () => obligations.filter((o) => o.status === 'pending' && o.daysDelta <= 30).length,
    [obligations]
  );

  const syncStatusLabel = useMemo(() => {
    if (!authReady) return 'Checking session';
    if (isSyncing) return 'Syncing';
    if (user) return 'Cloud synced';
    return 'Preview mode';
  }, [authReady, isSyncing, user]);

  const value: WorkspaceContextValue = {
    user,
    authReady,
    isSyncing,
    syncStatusLabel,
    signInWithGoogle,
    signOutUser,
    activeScreen,
    setActiveScreen,
    activeContractId,
    setActiveContractId,
    focusedClauseId,
    setFocusedClauseId,
    assistantScope,
    setAssistantScope,
    assistantPrefill,
    clearAssistantPrefill,
    contracts,
    riskFlags,
    obligations,
    threads,
    auditLogs,
    settings,
    pendingUrgentObligationsCount,
    commandOpen,
    setCommandOpen,
    toast,
    showToast,
    openAnalysis,
    openCompare,
    openAssistant,
    updateFlagStatus,
    toggleObligationComplete,
    toggleObligationReminder,
    toggleObligationVerified,
    addUploadedContract,
    upsertThread,
    updateSettings,
    appendAuditLog,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
