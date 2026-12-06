# v0.4 verification

Run npm run check, npm run build and node --test tests/*.test.mjs on Node 22.13+ or 24. Existing diagnostic tests use synthetic services. Notes tests use the actual request handlers with synthetic verified identities and SQLite. See docs/START-v0.4.md for browser, live staging and production gates. The following v0.3 checks still apply.

# v0.3 verification checklist

## Checks performed in the generation environment
- [x] Read supplied v0.2 source and retain its original authentication flows.
- [x] TypeScript transpilation/syntax check for main.tsx, appearance.tsx and workspace.tsx.
- [x] Ten standalone SVG avatars measured below 3 KB each.
- [x] New SQL is additive, wrapped in a transaction; explicit table privileges, RLS and RPC checks reviewed statically.
- [ ] Full TypeScript type check: blocked by unavailable npm dependencies (`vite/client` missing).
- [ ] Vite production build: not verified; dependency install failed.
- [ ] Live Supabase SQL execution and RLS verification: not performed.
- [ ] Browser, accessibility, responsive and load tests: not performed.

## Deployment smoke tests (test project/accounts recommended)
- [ ] Existing Google account signs in and reaches Home. No duplicate account; sign out and sign in again.
- [ ] Signup, email confirmation, password login, forgot password, recovery, refresh/session persistence and logout work. Confirm production SMTP and Google OAuth availability before public signup.
- [ ] Missing migration shows a retry screen, not an unexplained white page.
- [ ] New profile requires chosen pseudonym, unique handle and valid icon; real sign-in email not in public profile or profile API response.
- [ ] Another account sees profile and posts; logged-out request to profile API fails. Try a duplicate username with different capitalization; it must fail.
- [ ] Change username within 72 hours (including direct RPC): rejected; display name and icon can still change. After 72 hours verify handle changes once.
- [ ] Student posts text, chooses category, likes/unlikes, comments, opens other profiles, deletes own post/comment. Empty and oversized text rejected. Repeated posting triggers limit; note the simple rate limit is not hardened against deletion/reposting.
- [ ] Student A blocks B; both no longer see each other's normal profiles/posts/comments; unblock from My Profile. Moderator privileged API can review content for safety purposes. No private messaging.
- [ ] Report post/comment; duplicates rejected; moderator sees it, hides it, and resolves report. Hidden content is not returned to unrelated students. Verify explicit moderation actions and audit.
- [ ] Student cannot edit About, assign roles, hide others' content, read audit data, change author, spoof roles or set hidden flags using direct API calls. Role data is private to the account or super admin. Confirm anonymous users cannot access community tables.
- [ ] Admin can publish About, moderator cannot; published content persists after refresh and no founder name appears. Verify editor cannot publish or moderate.
- [ ] Super admin can assign role to a different profile; cannot change own role through UI/RPC. Revoke a test role and refresh; unauthorized RPCs must fail immediately.
- [ ] Theme mode follows device in System; manual light/dark override; eye comfort warmth adjusts background; reading font changes; preference persists after reload; keyboard focus visible, contrast legible, mobile navigation scrollable.
- [ ] Test Chrome/Android tablet and phone, desktop; slow network, expired sessions, empty feeds, errors, duplicate submits and keyboard navigation. Load-test a separate environment before advertising capacity.

Do not treat these unchecked items as passed. Never test with secret keys in a browser or expose them to students.
