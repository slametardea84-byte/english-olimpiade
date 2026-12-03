# Security Specification — Nusantara English Quest 3D

## 1. Data Invariants
1. Every document ID in `city_presence`, `duel_rooms`, and `teacher_broadcasts` must match `^[a-zA-Z0-9_-]+$` and be <= 128 characters.
2. `city_presence` contains zero PII (no email, phone, or credentials) and enforces strict field allowlists (`hasAll` + `hasOnly`), color hex regexes, bounded coordinates (`-250 <= x, z <= 250`), and enum allowlists for `hatStyle`, `companion`, `pose`, and `role`.
3. `users/{userId}` is strictly private to the authenticated owner (`request.auth.uid == userId` with verified email) or verified admin (`slametardea84@guru.smp.belajar.id`).
4. `teacher_broadcasts` mutations in Firestore require verified teacher admin authentication (`isAdmin()`).
5. `duel_rooms` prevents updating finished rooms (`existing().status != 'finished'`) and enforces valid field types and score bounds (`0 <= score <= 2000`).

## 2. Dirty Dozen Adversarial Payloads
1. Shadow field injection on `city_presence`: `{ ..., isAdmin: true }` -> DENIED (`hasOnly`).
2. Oversized string DoS on `city_presence.name`: 2000-char string -> DENIED (`size() <= 48`).
3. Out-of-bounds coordinates on `city_presence`: `x: 99999` -> DENIED (`x >= -250 && x <= 250`).
4. Invalid hex color injection on `shirtColor`: `"red; alert(1)"` -> DENIED (hex regex).
5. Invalid companion enum on `city_presence`: `"hacker_bot"` -> DENIED (enum check).
6. Reading another user's `/users/{otherUid}` document -> DENIED (`isOwner` check).
7. Unverified email trying to write `/users/{uid}` -> DENIED (`email_verified == true`).
8. Owner spoofing `/users/{uid}` with `uid: "otherUid"` -> DENIED (`uid == request.auth.uid`).
9. Modifying a finished duel room (`status == 'finished'`) -> DENIED (terminal state lock).
10. Non-admin writing to `/teacher_broadcasts/live` -> DENIED (`isAdmin()`).
11. Unauthenticated or non-admin reading `/admins/{uid}` -> DENIED.
12. Malicious doc ID `../../etc/passwd` -> DENIED (`isValidId()`).
