/**
 * Phase 0 Security Rules Verification Spec ("Dirty Dozen")
 *
 * Run against the Firestore Rules Emulator when @firebase/rules-unit-testing is available.
 * Documents the exact 12 adversarial payloads that firestore.rules must reject with PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; emailVerified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read of quests',
    operation: 'get',
    path: '/users/u1/quests/1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user read of private stats PII',
    operation: 'get',
    path: '/users/u1/private/stats',
    auth: { uid: 'u2', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified email write',
    operation: 'create',
    path: '/users/u1/quests/1',
    auth: { uid: 'u1', emailVerified: false },
    payload: { ownerId: 'u1', id: 1, title: 'Read 10 pages' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity spoofing via mismatched ownerId',
    operation: 'create',
    path: '/users/u1/quests/1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { ownerId: 'u2', id: 1, title: 'Spoofed quest' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection on create',
    operation: 'create',
    path: '/users/u1/quests/1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { ownerId: 'u1', id: 1, title: 'Shadow', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow field injection on update',
    operation: 'update',
    path: '/users/u1/quests/1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { cheatMode: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Document ID poisoning attack',
    operation: 'create',
    path: '/users/u1/quests/bad$id!attack',
    auth: { uid: 'u1', emailVerified: true },
    payload: { ownerId: 'u1', id: 1, title: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Oversized string DoS (>140 chars)',
    operation: 'create',
    path: '/users/u1/quests/1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { ownerId: 'u1', id: 1, title: 'A'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Invalid rank enum poisoning',
    operation: 'create',
    path: '/users/u1/quests/1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { ownerId: 'u1', id: 1, title: 'Bad rank', rank: 'SSS-Rank' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Forged client timestamp',
    operation: 'create',
    path: '/users/u1/quests/1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { ownerId: 'u1', id: 1, title: 'Old date', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Mutating immutable ownerId',
    operation: 'update',
    path: '/users/u1/quests/1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { ownerId: 'u2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Terminal reward unclaim attack',
    operation: 'update',
    path: '/users/u1/rewards/1',
    auth: { uid: 'u1', emailVerified: true },
    payload: { isClaimed: false },
    expected: 'PERMISSION_DENIED',
  },
];
