# Current deployment guide

Use [the v0.4 instructions](docs/START-v0.4.md) for an existing KuNars environment. The historical setup below documents the original v0.3 installation.

# KuNars v0.3 — deployment guide

**Status: implementation candidate, not deployed or live-tested.** Built on the supplied v0.2 source. The offline environment could transpile TypeScript/TSX syntax but could not install npm packages, so the full type check and production build are still required. The database migration has not been run against Supabase. Do not open the community publicly until the verification checklist passes.

## 1. Preserve your working site

- Save a copy of KuNars-v0.2.zip and note the current successful Cloudflare deployment/commit SHA. Do not delete the Supabase project or its Auth users.
- If possible create a GitHub branch `v0.3-test` and use a Cloudflare preview deployment before updating `main`. For preview OAuth, separately allow that precise preview origin/redirect in the relevant settings; do not use broad wildcard production redirects. The preview can use a separate test Supabase project (preferred), not real student data.
- Keep `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Cloudflare's build environment as before. No OAuth Client Secret, service-role key, personal access token or .env file should be uploaded. Production database secrets remain server-side.

## 2. Add the database schema

1. Open your existing KuNars Supabase project, SQL Editor, New query.
2. Open `supabase/001_v03.sql` from this ZIP. Copy the **whole** SQL file into the query, then Run. It creates new `kn_` tables, RPC functions and access policies in a transaction; it does not modify existing authentication tables. It is designed to run **once**. If an error appears, stop and investigate; do not blindly rerun pieces. If successful, the new tables should appear in Table Editor.
3. In Authentication → Users, find your own account. Copy its UUID (not the email or API key). In a new SQL query, replace the placeholder with your actual UUID and run:

```sql
insert into public.kn_roles (user_id, role)
values ('YOUR-AUTH-USER-UUID'::uuid, 'super_admin')
on conflict (user_id) do update set role = excluded.role;
```

This privately authorizes your account; it does not publish your identity. Other users default to `student`. You may bootstrap the role before creating your public profile. Choose a pseudonym rather than your real name. Do not give anyone your Supabase owner credentials.

## 3. Upload source files to GitHub

Extract the ZIP. Upload the **contents**, not the outer archive or a nested `KuNars-v0.3` folder. Keep the existing repository. Replace the corresponding files at the root and in `src/`. Add `public/` (including `avatars/`) and `supabase/`; retain any existing unrelated files or `landing/` folder. The original Google image is included. `README.md`, `DEPLOYMENT.md`, `TESTING.md`, `CHANGELOG.md` are documentation; `supabase/` is the migration, not browser code. Do not upload node_modules or build output. If using the GitHub web interface, ensure directory paths are preserved, and use one commit for the change if possible. Avoid deleting the current deployment first.

Expected root:

```
index.html
package.json
package-lock.json
tsconfig.json
src/main.tsx
src/styles.css
src/google-g.png
src/appearance.tsx
src/workspace.tsx
public/logo.svg
public/avatars/*.svg
supabase/001_v03.sql
README.md
DEPLOYMENT.md
TESTING.md
CHANGELOG.md
```

## 4. Build and verify

Cloudflare Pages: React (Vite), root = repository root, build command `npm run check && npm run build`, output = `dist`. Node 22 recommended. Existing environment variables stay unchanged. When installing locally, run `npm ci`, then `npm run check`, then `npm run build`. Review any errors before proceeding. The npm lockfile is retained from v0.2 with version metadata updated; no new dependencies were introduced.

If you commit to `main` Cloudflare automatically deploys. Check the build log, then open the live URL. Sign in, create your pseudonymous profile, and open Management. Follow TESTING.md with at least two controlled accounts. Do not invite students until access rules and moderation are verified. No real student/patient information in test records.

## 5. Updating About and adding team members

Sign in as super admin → Management → About page editor → Publish changes. Published changes are read from Supabase; no GitHub commit is needed. The draft is local to the current editor until publication; do not navigate away before publishing. The About page contains organization-only text, and its content can be read anonymously through the API. The current app navigation displays it after sign-in.

Super admin can assign a role to another student who has created a profile: confirm their identity separately, then enter their exact username and select the role. Student removes elevated permissions. Admin can publish About and moderate; moderator handles reports; editor is reserved for future learning content. There is no full Auth user-administration UI or password access. Database access checks take effect even if a stale browser still shows a menu. Refresh the browser to update menu permissions.

## 6. Rollback

If Cloudflare build or live checks fail, use the previous successful production deployment (rollback in Cloudflare if offered), or revert the Git commit. The previous application ignores the new tables; leave them in place so any new data is preserved. Do not drop tables, delete Auth users, or rotate keys just to undo a UI release. If a security issue appears, take the community out of service promptly and revoke affected privileges through reviewed SQL. Keep separate database exports before major migrations; free-tier backup options may be limited.

## 7. Before public launch

The community is text-only; no DMs, media uploads, location fields, real-name requirement or public emails. Use pseudonyms; publish community rules and privacy notices, define moderation coverage, incident response, data retention and account-deletion procedures. The interface does not automatically detect identifying information or harmful content. Human moderation, spam protection, legal/privacy review, and load testing are still required. Avoid copying publisher question banks or posting patient identifiers. Do not expose administrative identifiers in public posts. Use guardian support where required for contracts or payments.
