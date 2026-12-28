/**
 * EDUVANTA Firestore Security Rules Test Specification
 * Run with @firebase/rules-unit-testing against the Firebase Local Emulator Suite:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  expected: 'PERMISSION_DENIED';
  payloadSummary: string;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  { id: 1, name: 'Self-Admin Registration', collection: 'users/attacker', operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'role: "ADMIN" by non-bootstrapped user' },
  { id: 2, name: 'Role Escalation Update', collection: 'users/student1', operation: 'update', expected: 'PERMISSION_DENIED', payloadSummary: 'changing role from STUDENT to ADMIN' },
  { id: 3, name: 'Shadow Field Injection', collection: 'students/s1', operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'extra unallowed key isScholarshipVerified: true' },
  { id: 4, name: 'Unverified Admin Spoof', collection: 'students', operation: 'list', expected: 'PERMISSION_DENIED', payloadSummary: 'matching admin email with email_verified: false' },
  { id: 5, name: 'ID Poisoning', collection: 'students/invalid$$$id', operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'document ID failing ^[a-zA-Z0-9_\\-]+$' },
  { id: 6, name: 'Client Timestamp Forgery', collection: 'announcements/a1', operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'createdAt != request.time' },
  { id: 7, name: 'Cross-Student Submission Spoof', collection: 'submissions/sub1', operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'ownerUid set to another student UID' },
  { id: 8, name: 'Parent Reading Unlinked Child', collection: 'students/otherChild', operation: 'get', expected: 'PERMISSION_DENIED', payloadSummary: 'parentUid does not match request.auth.uid' },
  { id: 9, name: 'Student Self-Grading', collection: 'submissions/sub1', operation: 'update', expected: 'PERMISSION_DENIED', payloadSummary: 'student modifying marksObtained / status: GRADED' },
  { id: 10, name: 'Blanket Message Snooping', collection: 'messages/mOther', operation: 'get', expected: 'PERMISSION_DENIED', payloadSummary: 'neither senderId nor recipientId matches auth UID' },
  { id: 11, name: 'Oversized String DoS', collection: 'announcements/a2', operation: 'create', expected: 'PERMISSION_DENIED', payloadSummary: 'body exceeding 2000 char boundary' },
  { id: 12, name: 'Teacher Fee Tampering', collection: 'payments/p1', operation: 'delete', expected: 'PERMISSION_DENIED', payloadSummary: 'non-admin role attempting payment deletion' },
];
