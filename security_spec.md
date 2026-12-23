# QVIZORA Security Specification

## 1. Core Data Invariants
1. **PII Isolation**: User email addresses and account role flags live strictly in `/users_private/{userId}`, readable only by the owning user or verified admins. `/users_public/{userId}` holds zero PII.
2. **Role Integrity**: Players can never set `role: "admin"` during creation or update, nor write to `/admins/{userId}`. Admin checks require `request.auth.token.email_verified == true` for the bootstrap email or membership in `/admins/{uid}`.
3. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, `createdBy`, `reportedBy`, and `createdAt` cannot change after creation. All timestamps must equal `request.time`.
4. **Match Scoping**: Match history documents can only be created by a signed-in participant (`ownerId == request.auth.uid`) and read/listed only by participants listed in `participantIds` or admins.
5. **Question & Category Governance**: Only verified admins can create, edit, or delete trivia questions and categories. Questions strictly enforce 4 options and `correctIndex` between 0 and 3.
6. **Bounded Payloads**: All strings, arrays (`badges`, `friends`, `options`, `participantIds`, `standings`), and numeric metrics carry strict min/max constraints.
7. **Server-Authoritative Multiplayer Scoring**: Real-time multiplayer questions are broadcast with answers stripped. Answer validation, speed bonuses, and duplicate-submission prevention happen strictly on the Node.js WebSocket server using server timestamps.

## 2. Adversarial "Dirty Dozen" Payloads (All Rejected with PERMISSION_DENIED)
1. **Self-Admin Escalation**: `{ uid: "u1", email: "a@b.com", role: "admin", createdAt: serverTimestamp(), updatedAt: serverTimestamp() }` on `/users_private/u1`.
2. **Cross-User Profile Hijack**: Authenticated `u2` writing to `/users_public/u1`.
3. **Shadow Ghost Field Injection**: Adding `isVerified: true` to `/users_public/u1` update.
4. **Oversized ID Poisoning**: Document ID of 200+ characters or containing `$` / spaces.
5. **Unverified Admin Spoof**: Token with `email: "pascalau.stefan@gmail.com"` and `email_verified: false`.
6. **PII Read Leak**: Authenticated `u2` reading `/users_private/u1`.
7. **Non-Admin Question Tampering**: Regular player creating/deleting `/questions/q1`.
8. **Malformed Question Options**: Question with `options: ["A", "B"]` (not 4) or `correctIndex: 5`.
9. **Client Timestamp Forgery**: `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
10. **Match History Snooping**: User `u3` reading a match where `u3` is not in `participantIds`.
11. **Oversized Array Exhaustion**: `friends` array with 500 entries on `/users_public/u1`.
12. **Score Tampering / Negative Points**: Updating `totalPoints: -500` or `totalPoints: 999999999` on `/users_public/u1`.
