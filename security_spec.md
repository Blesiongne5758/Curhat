# Security Specification — Lunea

## 1. Data Invariants
1. **Identity Integrity**: Every user-created document (`UserProfile`, `DiaryEntry`, `CommunityPost`, `PostComment`, `PetListing`, `AdoptionRequest`, `PodcastBroadcast`, `PodcastMessage`, `KaraokePlaylist`, `ModerationReport`) MUST bind its owner/author UID (`uid`, `authorId`, `ownerId`, `applicantId`, `hostId`, `reporterId`) strictly to `request.auth.uid` on create and keep it immutable on update.
2. **Verified Email Gate**: All mutations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Self-Role Escalation Prevention**: Users creating `/users/{userId}` MUST set `role == 'user'` (unless bootstrapped admin) and are forbidden from modifying `role` on update unless `isAdmin()`.
4. **PII Isolation**:
   - User email and private settings live in `/users/{userId}/private/info` readable/writable ONLY by the owner (`request.auth.uid == userId`) or `isAdmin()`.
   - Pet adoption applicant contact numbers live in `/pets/{petId}/adoptionRequests/{requestId}` readable ONLY by `applicantId`, the parent pet's `ownerId`, or `isAdmin()`.
5. **Private Diary Isolation**: `/diaries/{diaryId}` with `visibility == 'pribadi'` is strictly readable/listable ONLY by `authorId == request.auth.uid` or `isAdmin()`.
6. **Parent Integrity (Master Gate)**:
   - `/communityPosts/{postId}/comments/{commentId}` requires `exists(/databases/$(database)/documents/communityPosts/$(postId))` and `incoming().postId == postId`.
   - `/pets/{petId}/adoptionRequests/{requestId}` requires `exists(/databases/$(database)/documents/pets/$(petId))` and `incoming().petId == petId`.
   - `/podcasts/{podcastId}/messages/{messageId}` requires `exists(/databases/$(database)/documents/podcasts/$(podcastId))` and `incoming().podcastId == podcastId`.
7. **Temporal Integrity**: All `createdAt` and `updatedAt` fields MUST equal `request.time`, and `createdAt` is immutable on update.
8. **Terminal State Locking**: `AdoptionRequest` (`Disetujui`/`Ditolak`) and `ModerationReport` (`Selesai`) cannot be modified by non-admins once in a terminal status.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on User Create**: `{ uid: "u1", username: "a", displayName: "A", avatarId: "cat", kindnessPoints: 0, role: "user", isVerifiedAdmin: true, ... }` -> DENIED (`hasOnly` check).
2. **Self-Assigned Admin Role**: Creating `/users/u1` with `role: "admin"` -> DENIED.
3. **Unverified Email Spoofing**: Writing any doc with `email_verified: false` (even matching admin email) -> DENIED.
4. **Owner Spoofing on Diary**: Creating `/diaries/d1` with `authorId: "victim_uid"` while signed in as `"attacker_uid"` -> DENIED.
5. **Private Diary Scraping via List**: Listing `/diaries` without filtering out other users' `'pribadi'` entries -> DENIED (`allow list` checks `resource.data.authorId == request.auth.uid || resource.data.visibility == 'publik' || isAdmin()`).
6. **ID Poisoning**: Creating `/pets/<200-char-invalid-id!@#>` -> DENIED (`isValidId` regex & length check).
7. **Denial of Wallet Long String**: Creating diary with `content` > 2000 chars -> DENIED.
8. **Timestamp Forgery**: Creating diary with backdated `createdAt` != `request.time` -> DENIED.
9. **Immutable Field Tampering**: Updating `/pets/p1` to change `ownerId` -> DENIED.
10. **PII Leak on Adoption Request**: Non-owner, non-applicant user reading `/pets/p1/adoptionRequests/r1` -> DENIED.
11. **Orphaned Comment**: Creating `/communityPosts/nonexistent/comments/c1` -> DENIED (`exists()` check).
12. **Terminal State Override**: Non-admin modifying `/reports/r1` when `status == 'Selesai'` -> DENIED.
