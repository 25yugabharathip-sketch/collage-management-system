# Security Specification — College Event Management System

## 1. Data Invariants
1. **Role Integrity**: A newly created `/users/{uid}` profile MUST have `role == 'student'` and `uid == request.auth.uid`. Users cannot escalate their own role to `'admin'` or modify `uid` / `createdAt`.
2. **Verified Admin Boundary**: Admin authorization is strictly derived from either the bootstrapped verified admin email (`request.auth.token.email_verified == true && request.auth.token.email == '25yugabharathi.p@gmail.com'`) or existence of `/admins/{request.auth.uid}`.
3. **Public vs. Draft Event Isolation**: Unauthenticated users and students can only read `events` whose `status` is `'published'` or `'completed'`. Draft events are visible exclusively to admins.
4. **Deterministic Registration Uniqueness**: Every registration document ID MUST equal `eventId + '__' + studentUid`, structurally preventing duplicate active registrations for the same student and event.
5. **Relational & Atomic Seat Integrity**: A student can only create a registration for an existing `'published'` event when `registeredCount < maxParticipants`, and MUST atomically increment `events/{eventId}.registeredCount` in the same Firestore transaction (`getAfter`). Cancelling a registration atomically decrements `registeredCount`.
6. **PII Isolation**: User profiles (`/users/{uid}`) and registration records (`/registrations/{docId}`) contain PII (`email`, `phone`, `studentId`) and are strictly readable only by the owning student (`uid == request.auth.uid`) or an administrator.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Role Self-Escalation**: Student creates `/users/{uid}` with `role: "admin"`.
2. **Profile Impersonation**: Student A creates/updates `/users/{studentB_uid}`.
3. **Ghost Field Shadow Write on User**: Student updates `/users/{uid}` adding `{ isVerifiedAdmin: true }`.
4. **Spoofed Admin Email**: User with `email: "25yugabharathi.p@gmail.com"` and `email_verified: false` tries to create an event.
5. **Student Creating Event**: Student tries to write `/events/evt_hack` directly.
6. **Student Reading Draft Event**: Student queries or gets `/events/evt_draft` where `status == "draft"`.
7. **Orphaned Registration**: Student creates `/registrations/fake_event__uid` where `/events/fake_event` does not exist.
8. **Registration for Completed Event**: Student creates registration for an event with `status: "completed"`.
9. **Capacity Bypass**: Student creates registration when `registeredCount == maxParticipants`, or skips incrementing `events/{eventId}.registeredCount`.
10. **Other Student Registration Snooping**: Student A runs `get` or `list` on `/registrations` belonging to Student B.
11. **Registration Tampering**: Student updates `/registrations/{docId}` changing `status` to `"attended"` or modifying `studentUid`.
12. **Path/Resource Poisoning**: Client submits a 500-character document ID or omits `request.time` server timestamps.
