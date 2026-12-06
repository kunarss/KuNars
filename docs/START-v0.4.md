# KuNars v0.4 on your tablet

## Start here

The ZIP contains the complete application source. It builds on your v0.3.2-infra branch at commit 715e518. Your site has not been deployed by this handoff. Start from that branch so the corrected Cloudflare diagnostic and existing community joins are included. If it has newer edits, compare those edits before unpacking the release.

### 1. Give private notes their table

1. Download and extract the release ZIP on your tablet. Open databases/d1/002_private_notes.sql as text and copy its contents.
2. Open Cloudflare. Under Storage & databases → D1, choose **kunars-productivity-staging** and open **Console**. Confirm the database name at the top. This SQL belongs only in the Productivity D1 database.
3. Paste and run the SQL. It adds two tables, an index and two write-limit triggers. The migration can be run again. If the console requires separate commands, submit each of the three CREATE TABLE/INDEX statements individually, then each complete CREATE TRIGGER block through its final END. The v0.3 Supabase migration is already in place. If the dashboard splits a trigger at its internal semicolons, run the complete file instead with the authenticated Cloudflare CLI: npx wrangler d1 execute kunars-productivity-staging --remote --file databases/d1/002_private_notes.sql. Verify the staging database name at the prompt.
4. Run the read-only query below. It should return all four named objects.

```sql
SELECT type, name FROM sqlite_master
WHERE name IN ('kn_notes', 'kn_note_write_window', 'kn_note_created', 'kn_note_edited')
ORDER BY name;
```

### 2. Put the release on a development branch

Using a computer with Git is fine. For a tablet with Chrome, GitHub Codespaces offers a browser editor. Personal accounts have an included quota. Check GitHub **Settings → Billing & licensing** first. Use only remaining included usage, stop the codespace afterward and decline any paid upgrade.

1. On GitHub open **kunarss/KuNars**, select **v0.3.2-infra** and use the branch menu to create **v0.4-notes** from it.
2. With **v0.4-notes** selected, open **Code → Codespaces** and create a codespace on that branch. In its terminal run `git branch --show-current`. It should print `v0.4-notes`.
3. In the editor’s Explorer select the repository root and use **Upload…** in its context menu to upload the original **KuNars-v0.4.zip** as one file. A tablet long-press or a connected mouse can open the menu.
4. In the root terminal run the commands below. Moving the ZIP out of the repository keeps it out of the commit. The archive contains the application files directly at its root.

```sh
mv KuNars-v0.4.zip /tmp/KuNars-v0.4.zip
unzip -o /tmp/KuNars-v0.4.zip
npm ci
npm run check
npm run build
node --test tests/*.test.mjs
git status --short
```

5. After successful checks, confirm the current branch again. Stage and commit the extracted release and push **only this branch**. In a clean codespace on this branch:

```sh
git add .
git commit -m "Add KuNars v0.4 private notebook and responsive navigation"
git push origin HEAD:refs/heads/v0.4-notes
```

6. In Cloudflare → Workers & Pages → kunars → Deployments, open the new **Preview** for **v0.4-notes**. Check the commit and successful build. Keep the existing command `npm run build` and output directory `dist`. Codespaces can now be stopped.

### 3. Verify the release with staging accounts

Use the Preview URL. Preview should use the existing staging VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY and KN_PRODUCTIVITY binding pointing to kunars-productivity-staging. The existing diagnostic also uses KN_ACADEMIC and Preview-only KN_INFRA_CHECK. Supabase redirect allowlists are environment-specific; if the new branch preview uses a new origin, add the exact stable Preview root to **staging** Supabase Authentication → URL Configuration before trying Google or recovery. Keep production redirect settings separate.

- Open in a private tab. Confirm signup is the default. Test an existing staging login, Google, refresh, sign-out, email verification and recovery with a designated test mailbox.
- With student A, choose Workspace → New note. Type a title and body and wait for Saved. Reload and reopen. Edit and export the text file. On a phone, All notes returns to the list.
- In a separate browser session sign in as student B. A’s note must be absent. Never use personal notes or real clinical details in staging.
- Open the same note in two sessions of A. Save different edits from each. The second gets a conflict message. Save draft as a copy preserves the second draft. Verify both texts; delete a test note and reload.
- Use Academic → a subject → Start a subject note. In Community, ask a text question, tap Pulse twice, comment and share a link. Read the link as an allowed member, then check again after blocking or hiding the post. Test an old profile, About editing and staff-only permissions.
- Try dark and comfort modes, larger type, keyboard controls and the bottom bar on an Android phone. Disconnect briefly while editing; the page keeps the draft in memory and offers a manual save retry. Export text before closing a failed save. Full offline sync is a later release.

### 4. Later production promotion

Keep the test branch separate until you approve the exact commit. Before exposing private notes in production, back up the relevant data, rehearse recovery, create independent production D1 databases for the planned Academic and Productivity services, apply their marker migrations to their respective databases and run 002_private_notes.sql on **production Productivity** only. Bind KN_PRODUCTIVITY to production Productivity and use the production Supabase configuration. This release reads no Academic D1 student records. The staging diagnostic stays disabled in production. Verify the environment mapping and test with designated accounts.

With explicit production approval, merge the reviewed branch into main and verify the new Production deployment and kunars.pages.dev. A preview-only success does not verify production authentication or personal data isolation.

### Rollback and retention

Record the previous production deployment and Git commit first. For an app regression, roll back to that successful Production deployment in Pages and revert the release commit in Git before the next deployment. Keep the additive D1 migration and saved notes intact. Database restoration is a separate operation; review newer writes before choosing any restore point. A failed Preview can simply stay unmerged.

Each user can delete or export individual notes. For a verified full account deletion, also remove that account’s notes and write-counter row in the correct Productivity database before deleting its Supabase identity. D1 does not inherit Supabase deletion cascades. This version has no automatic cross-database erasure job. Set a privacy contact and an operator procedure before onboarding real students. Keep exports private.

## What ships

- Working signup-first auth, community posts/comments, shared avatars, preferences, About editor, blocks, reports and staff roles from the verified base.
- Folded K assets, theme-aware favicon and app manifest. Phone bottom bar and desktop sidebar. Public signup and credential names are preserved.
- Private online note creation, autosave, manual save, title lookup, date, conflict recovery, plain-text export and deletion. The note body stays in the editor memory until saved. No private response is marked cacheable.
- Six first-year subject entries with original study prompts and a direct action to create a subject note. Practice examinations and flashcards remain scheduled for v0.5.
- Members-only discussion links, share-sheet/clipboard support and Pulse/Pulsed using the existing reaction records. The data layer enforces visibility. The interface supports text only.
- Per-account limits of 100 notes, 120 title characters, 16,000 body characters and 45 successful writes per minute. Input validation also caps JSON request size. No paid dependency or media storage.

## Status and decisions · 6 December 2026

| Item | Status |
| --- | --- |
| Folded K, signup-first access, text-only community, online notes first | Approved scope; implemented in release source. |
| Local checks | TypeScript and Vite build passed. Five Node tests passed. Wrangler compiled the Pages Functions. Local Cloudflare runtime checks applied the D1 migration and exercised CRUD and owner isolation with synthetic tokens. |
| Browser checks | Desktop, tablet and phone viewports tested against the built application, simulated Supabase and real notes handlers with a local SQLite adapter. Checked signup landing, autosave/reopen, account isolation, conflict/copy, subject note creation and member link routing. |
| Privacy decisions | Note bodies stay outside community tables, HTML and shared links. No public endpoints for notes. Student attachments remain disabled. Online-only draft recovery preserves edits while the tab is open. |
| Pending on hosted Preview | Apply D1 migration, deploy branch, confirm genuine provider login, email flows, and two staging accounts against hosted Functions/D1. |
| Pending before Production | Database backup/restore rehearsal, verified account deletion workflow, separate production bindings and explicit approval. |

## File map

| Area | Changes |
| --- | --- |
| Frontend | Replace src/main.tsx, src/workspace.tsx and src/styles.css. Add src/notes.tsx, src/navigation.tsx and src/discussion-link.ts. |
| Assets | Replace public/logo.svg and index.html. Add public/brand/, public/manifest.webmanifest and public/_routes.json. |
| Private API | Add server/notes.js and functions/api/workspace/notes/index.js and [id].js. Keep the corrected infrastructure/check.js. |
| Data | Add databases/d1/002_private_notes.sql. Retain the existing D1 marker files and supabase/001_v03.sql. |
| Release | Update package metadata, README, release/test/changelog docs; add .gitignore and tests/notes.test.mjs. |
| Retain | Existing auth callback logic, src/appearance.tsx, ten avatar IDs, Google asset, landing archive and active account data. |

References: [Cloudflare D1](https://developers.cloudflare.com/d1/get-started/), [Pages preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/), [Pages rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/), [GitHub Codespaces billing](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces).
