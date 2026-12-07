## Alpha.2 · Reviewer Creator
Study Studio now features Concept Maps and a private in-browser reviewer builder with multi-section PDF and HTML export. Other study tools are marked Coming soon. See docs/REVIEWER-UPDATE.md.

# v0.4.0 · 6 December 2026

Built from 715e518 on v0.3.2-infra. Added the Folded K identity, responsive application navigation, six subject study prompts, member discussion sharing and labeled Pulses. Added the private D1 notebook with autosave, ownership enforcement, revision checks, rate limits, export and deletion. Existing Supabase accounts, roles and community records retain their identifiers. See docs/START-v0.4.md for the environment and migration steps.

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

## 1.0.0-alpha.1 — Design A / Study Studio (Preview only)
- Integrated approved K assets, curved UI and nine session-only personal learning tools.
- Reuse existing private Notes for text output; retain existing community and backend.
- Added study-logic tests and policy drafts. Full build/deployment verification pending.

## 1.0.0-alpha.1.1 — Subject catalog and KuTalk local foundation
- Adds 45 provisional CHED-based subjects with year and search filters.
- Adds opt-in local KuTalk question-draft preview. No network queue, matching, or chat.
- No database or auth changes.
