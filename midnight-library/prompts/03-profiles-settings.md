# Prompt 03 — Profiles & Settings

Do:
1. Public profile `/u/[username]`: avatar, display name, bio, follower count, follow button, tabs (Stories, Reading lists placeholder-free: only show tabs that have data), report button.
2. `/settings`: edit profile (avatar upload to `avatars/{uid}/…`, client-side resize to 400px WebP, 1MB cap), username change (unique, 1 per 30 days; column `username_changed_at` already exists; do this in a Server Action with the service client), bio, mature toggle (≥18), email change, password change, reader defaults, **delete account** (confirm dialog; server action using service-role to delete auth user; cascade handles data).
3. Follow/unfollow server actions with optimistic UI.

Verify: upload avatar from phone-sized viewport, delete a test account fully, RLS prevents editing another profile (write a test).
