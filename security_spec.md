# ContractLens Security Specification (`security_spec.md`)

## 1. Data Invariants
1. Every document inside `/users/{userId}` and its subcollections (`contracts`, `riskFlags`, `obligations`, `threads`, `auditLogs`) MUST have `ownerId == userId == request.auth.uid`.
2. Write operations require an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`).
3. Every single-document target path variable (`userId`, `contractId`, `flagId`, `obligationId`, `threadId`, `logId`) MUST match `^[a-zA-Z0-9_\-]+$` and be `<= 128` chars.
4. `ownerId` and `createdAt` are strictly immutable after document creation.
5. `createdAt` and `updatedAt` MUST equal `request.time`.
6. Every string field carries an explicit `.size()` bound matching `firebase-blueprint.json`; `messages` arrays are capped at `<= 40` entries.
7. Every `allow update` validates incoming data with its `isValid*` helper AND restricts changed keys with `affectedKeys().hasOnly(...)`.
8. Audit logs are append-only (`allow update, delete: if false`).
9. Every `allow list` explicitly checks `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-Tenant Read**: User B executes `get /users/userA/contracts/northstar-msa` → DENIED.
2. **Cross-Tenant List**: User B runs `list /users/userA/obligations` → DENIED.
3. **Owner Spoofing on Create**: User A writes `{ ownerId: "userB", ... }` to `/users/userA/contracts/c1` → DENIED.
4. **Shadow Field Injection**: User A adds `{ isAdmin: true }` to `/users/userA` on create → DENIED (`hasOnly`).
5. **Unverified Email Write**: Auth token with `email_verified: false` writes contract → DENIED.
6. **ID Poisoning**: Creating `/users/userA/contracts/<200-char-junk>` → DENIED (`isValidId`).
7. **Immutable Timestamp Tamper**: Updating `createdAt` on `/users/userA/riskFlags/f1` → DENIED.
8. **Client-Spoofed updatedAt**: Updating obligation with hardcoded timestamp instead of `serverTimestamp()` → DENIED.
9. **Audit Log Tampering**: Updating or deleting `/users/userA/auditLogs/aud-1` → DENIED.
10. **Value Poisoning**: Updating riskFlag `status` to boolean `true` or 2KB string → DENIED (`isValidRiskFlag`).
11. **Unbounded Thread Array**: Saving assistant thread with `> 40` messages → DENIED.
12. **Type Confusion on Annual Value**: Creating contract with `annualValue: "100000"` (string) → DENIED (`is number`).
