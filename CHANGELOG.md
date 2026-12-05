# Changelog

## 0.3.0 — implementation candidate
- Reused v0.2 notebook-style login and Supabase client, OAuth callback, email login/signup, password recovery, sessions and sign-out.
- Added authenticated Home, My Profile, student profile viewing, community, About, appearance and restricted Management screens.
- Added 10 shared SVG avatars (no upload), unique usernames and server-side 72-hour cooldown. Profiles contain no email.
- Added text posts, comments, likes, reports, blocking, basic posting limits, own-content deletion, moderation and report resolution.
- Added organization-only About publishing; role-based admin, moderator, editor and super admin permissions with audit entries for key admin actions.
- Added system/light/dark/eye comfort themes, warmth adjustment and reading font sizing; local device preferences.
- Added an additive Supabase migration, deployment and testing instructions.
- No new npm dependencies. Existing auth setup and account records are not reset.

### Limitations
Practice exams, flashcards, study resources, progress tracking, account management and content-editor learning tools remain future work. No live chat or media uploads. Feed loads on demand and is bounded, not realtime or an infinite archive. Admin report queue handles the first 50 unresolved reports; no independent content browser or automatic moderation yet. No cross-device preference sync. Full build, browser and database testing still outstanding; see TESTING.md.
