# EDUVANTA Security Specification (Payload-First TDD)

## 1. Data Invariants

1. **Identity & Privilege Escalation Prevention**: Non-admin users may never assign themselves `ADMIN` role on creation or change their own `role`/`active` status on update. Only the verified bootstrapped admin email (`jahnaviraoshodagudi@gmail.com` with `email_verified == true`) or records in `/admins/{uid}` / verified `ADMIN` role in `/users/{uid}` hold administrative privileges.
2. **PII Isolation**: `/users/{userId}`, `/students/{studentId}`, `/payments/{paymentId}`, and `/messages/{messageId}` strictly restrict reads and list queries to the owner, linked parent (`parentUid == request.auth.uid`), authorized teacher, or admin.
3. **Strict Schema Enforcement**: Every write (`create` and `update`) passes through a dedicated `isValid[Entity]` helper validating required keys (`hasAll`), permitted keys (`hasOnly`), field types, string `.size()` bounds, numeric bounds, and array `.size()` limits.
4. **Path Variable Hardening**: Every single-document target rule (`get`, `create`, `update`, `delete`) validates document IDs via `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars).
5. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on creation and remain immutable on update. `updatedAt` must equal `request.time` on both create and update. Owner fields (`ownerUid`, `studentId`, `senderId`, `authorId`, `teacherId`) cannot be spoofed or reassigned.
6. **Action-Based Updates**: Every `allow update` wraps `isValid[Entity](incoming())` and uses `affectedKeys().hasOnly([...])` to allowlist only mutable fields for each role/action.

## 2. The "Dirty Dozen" Attack Payloads

1. **Self-Admin Registration**: `{ uid: "attacker", email: "evil@test.com", name: "Evil", role: "ADMIN", active: true }` -> DENIED
2. **Role Escalation Update**: User updates own `/users/{uid}` with `{ role: "ADMIN" }` -> DENIED
3. **Shadow Field Injection**: Create student with extra field `{ isScholarshipVerified: true }` -> DENIED
4. **Unverified Admin Spoof**: Request with `email: "jahnaviraoshodagudi@gmail.com"` and `email_verified: false` -> DENIED
5. **ID Poisoning**: Create document at `/students/a_very_long_1500_char_invalid$$$id` -> DENIED
6. **Client Timestamp Forgery**: Create announcement with `createdAt: "2020-01-01T00:00:00Z"` -> DENIED
7. **Cross-Student Submission Spoof**: Student A writes submission with `ownerUid: "studentB"` -> DENIED
8. **Parent Reading Unlinked Child**: Parent reads `/students/{childOfOtherParent}` -> DENIED
9. **Student Self-Grading**: Student updates own submission `marksObtained: 100, status: "GRADED"` -> DENIED
10. **Blanket Message Snooping**: User reads `/messages/{msgBetweenOtherUsers}` -> DENIED
11. **Oversized String DoS**: Create announcement with `body` length > 2000 chars -> DENIED
12. **Teacher Fee Tampering**: Teacher deletes or edits `/payments/{paymentId}` -> DENIED
