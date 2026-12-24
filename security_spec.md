# LAUDE Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and its subcollections belongs exclusively to the verified Firebase Auth user whose UID equals `userId` and whose `ownerId` field equals `request.auth.uid`.
2. **Email Verification Gate**: All authenticated reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation**: `playerEmail` is stored solely inside `/users/{userId}/private/stats`, never inside `/users/{userId}`.
4. **Path Variable Hardening**: Every single-document operation (`get`, `create`, `update`, `delete`) validates document IDs via `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `size <= 128`).
5. **Temporal & Immutable Integrity**: `ownerId` and `createdAt` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
6. **Master Gate**: Subcollection creates and updates verify the parent `/users/{userId}` document exists (or is created in the same batch using `existsAfter()`).
7. **Strict Key Allowlists**: Every `create` enforces `hasAll` and `hasOnly`; every `update` enforces `isValid[Entity](incoming())` and `diff(existing()).affectedKeys().hasOnly(...)`.
8. **Secure List Queries**: Every `allow list` verifies `isOwner(userId) && resource.data.ownerId == request.auth.uid`.
9. **Terminal State Protection**: Once a Reward has `isClaimed == true`, it cannot be updated back to unclaimed or altered by a client.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated read of quests**: `GET /users/u1/quests/1` with `auth = null` -> `PERMISSION_DENIED`.
2. **Cross-user read of private stats PII**: `GET /users/u1/private/stats` as `u2` -> `PERMISSION_DENIED`.
3. **Unverified email write**: `CREATE /users/u1/quests/1` with `email_verified = false` -> `PERMISSION_DENIED`.
4. **Identity spoofing**: `CREATE /users/u1/quests/1` as `u1` with `ownerId: "u2"` -> `PERMISSION_DENIED`.
5. **Shadow field injection on create**: `CREATE /users/u1/quests/1` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Shadow field injection on update**: `UPDATE /users/u1/quests/1` adding `cheatMode: true` -> `PERMISSION_DENIED`.
7. **ID poisoning attack**: `CREATE /users/u1/quests/bad$id!...` -> `PERMISSION_DENIED`.
8. **Oversized string DoS**: `CREATE /users/u1/quests/1` with `title` of 500 chars (> 140) -> `PERMISSION_DENIED`.
9. **Invalid enum / rank poisoning**: `CREATE /users/u1/quests/1` with `rank: "SSS-Rank"` -> `PERMISSION_DENIED`.
10. **Forged client timestamp**: `CREATE /users/u1/quests/1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
11. **Mutating immutable ownerId**: `UPDATE /users/u1/quests/1` changing `ownerId` from `u1` to `u2` -> `PERMISSION_DENIED`.
12. **Terminal reward unclaim attack**: `UPDATE /users/u1/rewards/1` where existing `isClaimed == true` setting `isClaimed: false` -> `PERMISSION_DENIED`.

## 3. Test Runner
See `firestore.rules.test.ts` for the automated verification assertions mirroring these 12 payloads.
