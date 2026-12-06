# AsterDrive Firestore Security Specification

## 1. Data Invariants
- Every user profile under `/users/{userId}` can only be read, created, or updated by the verified authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true`), and listing `/users` is denied to prevent PII enumeration.
- Subcollections (`items`, `activities`, `collaborators`, `feedback`) under `/users/{userId}` require the parent `/users/{userId}` document to exist on creation, enforce `ownerId == request.auth.uid`, and reject unverified users.
- All timestamps (`createdAt`, `updatedAt`) must equal `request.time`; `createdAt`, `uid`, `id`, and `ownerId` are immutable after creation.
- All string fields and document IDs enforce bounded lengths and strict key allowlists (`hasAll` + `hasOnly`, and `affectedKeys().hasOnly(...)` on updates).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated read/write** on `/users/uid1/items/file_1` -> `PERMISSION_DENIED`.
2. **Unverified email write** (`email_verified: false`) on `/users/uid1/items/file_1` -> `PERMISSION_DENIED`.
3. **Cross-user access** (`uid2` reading/listing `/users/uid1/items`) -> `PERMISSION_DENIED`.
4. **PII enumeration** (`list` on `/users`) -> `PERMISSION_DENIED`.
5. **Identity spoofing** (`create` item with `ownerId: "victim_uid"`) -> `PERMISSION_DENIED`.
6. **Shadow/Ghost field injection** (`create` or `update` user profile with `isAdmin: true`) -> `PERMISSION_DENIED`.
7. **ID poisoning** (1.5KB junk document ID or invalid characters like `../foo`) -> `PERMISSION_DENIED`.
8. **Type poisoning** (`size: "100MB"` instead of integer or `starred: "yes"`) -> `PERMISSION_DENIED`.
9. **Oversized payload** (`name` > 255 chars or `message` > 2000 chars) -> `PERMISSION_DENIED`.
10. **Immutable field tampering** (`update` changing `ownerId`, `email`, `plan`, or `createdAt`) -> `PERMISSION_DENIED`.
11. **Client timestamp forgery** (`createdAt` or `updatedAt` != `request.time`) -> `PERMISSION_DENIED`.
12. **Orphaned subcollection write** (`create` item when parent `/users/{userId}` does not exist) -> `PERMISSION_DENIED`.
