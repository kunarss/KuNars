# KuNars v0.3.2 — Infrastructure starter (staging only)

This additive patch targets the working v0.3.1. It does not replace existing src files, especially the corrected workspace.tsx. It adds a read-only authenticated connectivity probe; it does not implement notes, exams, cross-database writes, data migration, performance upgrades, or new production services. No credentials in GitHub. Do not deploy the probe enabled in production.

## 1. Preserve production
Record the working main commit and Cloudflare deployment. Back up Supabase using supported export tools; protect backups as confidential. Create a branch `v0.3.2-infra` from working main. Upload these files with their directory paths. Keep current build command, output directory and all existing production settings. Do not rerun the production SQL migration.

## 2. Establish staging
Create a separate Supabase project if available under your plan. Run the existing supabase/001_v03.sql there once; do not copy real student data or passwords. Configure the exact preview URL for auth redirects and a separate OAuth client if using Google. Use disposable test accounts. In Pages Settings > Variables and Secrets, Preview environment ONLY, set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to the staging project's URL and public/publishable key. Production values remain as before. Set KN_INFRA_CHECK=enabled only in Preview. This flag enables only the diagnostic and is not an authorization mechanism. The code checks an actual Supabase access token for every request. Use the standard https://<project-ref>.supabase.co URL. Verify staging values are available both at build time and at runtime for Pages Functions.

## 3. Create two new D1 databases
In Cloudflare > Storage & databases > D1, create `kunars-academic-staging` and `kunars-productivity-staging`. Open each database's console, execute the corresponding SQL from databases/d1/ (not the Supabase SQL). Each creates one marker row only. In Workers & Pages > KuNars > Settings > Bindings, configure Preview-only D1 bindings: KN_ACADEMIC = academic staging database; KN_PRODUCTIVITY = productivity staging database. Redeploy the preview branch. If other preview branches share this environment, they will also inherit its bindings: use only test data. Do not bind a production database to preview.

## 4. Test
Open the exact preview deployment URL. Sign in with a test account; confirm the existing community works against staging. Open /api/infrastructure/check directly without an Authorization header: expect HTTP 401 JSON. Production should return 404 (or the old deployment's normal not-found behavior if the function is not deployed). To test authenticated connectivity, use the browser developer console on a computer after signing in on the preview. Run the snippet below only on your own verified preview origin; it locates the default Supabase session for that staging project, sends its token only to the same origin, and prints only the response. Never copy tokens into chat, screenshots or logs. If session persistence uses a custom key, adapt the snippet with your technical lead.

```js
const keys = Object.keys(localStorage).filter(k => /^sb-[a-z0-9]+-auth-token$/.test(k));
if (keys.length !== 1) throw Error('Expected one staging session; stop and inspect your test environment.');
const token = JSON.parse(localStorage.getItem(keys[0])).access_token;
if (!token) throw Error('Sign in to staging first');
const result = await fetch('/api/infrastructure/check', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
console.log(result.status, await result.json());
```

Expected 200: {"ok":true,"auth":"verified","academic":"connected","productivity":"connected"}. Test an invalid bearer token and expect 401. Test missing/swapped staging binding and expect 503; restore afterwards. If using a tablet without developer tools, defer the authenticated probe to a desktop test or add a staging-only test button in the next update. Do not mistake an anonymous 401 for a successful D1 connection.

## 5. Handoff and next work
Keep Supabase authoritative for identity, profiles, roles, posts, comments, moderation and other existing data. Keep D1 academic and productivity schemas separate but design only when requirements are clear. Use a server-derived verified user ID for all future per-user queries; never accept an arbitrary client owner_id as authority. Implement authorization for each endpoint, parameterized SQL, quotas, deletion/export, backups and offline conflict handling before real student data is stored. Cross-database records have no automatic foreign-key integrity; plan account deletion and recovery accordingly. Add preview and production D1 separately if and when ready. Reserve production bindings until load, privacy and authorization tests pass. Do not promise higher capacity without measurement. This patch makes no claims of a successful Cloudflare deployment or live integration.

## References
- https://developers.cloudflare.com/pages/functions/bindings/
- https://developers.cloudflare.com/d1/get-started/
- https://supabase.com/docs/reference/javascript/auth-getuser
