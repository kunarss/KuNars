# KuNars alpha.2 · Reviewer Creator
Based on the supplied alpha.1.1 main snapshot e283e28dbf279e5c6400ef326c5461192c680138. The Study Studio landing page now offers Concept maps and Reviewer Creator. The other eight tool tiles are marked Coming soon. Existing map, note, profile, authentication and community services are retained.

## Upload on GitHub
1. In the repository branch menu create reviewer-alpha2 from the branch containing the supplied snapshot.
2. Extract the ZIP. On the new branch use Add file → Upload files. Upload only the changed paths listed below, preserving their directories. If main has newer edits, review the branch diff before merging.
3. Changed paths: src/studio.tsx, src/workspace.tsx, src/reviewer.tsx, src/reviewer.css, package.json, package-lock.json, CHANGELOG.md and docs/REVIEWER-UPDATE.md.
4. Commit to the new branch. Open its Cloudflare Pages preview and sign in. Use the same Pages build configuration and existing preview bindings. This update requires no SQL migration, additional bindings or paid service.
5. Open Study Studio → Reviewer Creator. Write a title and section, expand Comparison table and fill its rows. Add sections as needed. Choose Preview reviewer, then Print / Save PDF. On Android choose Save as PDF in the print destination menu. Download HTML creates a standalone offline reading copy.
6. Verify an existing concept map opens and saves in staging before merging. Revert the release commit if a rollback is needed.

Reviewer drafts exist only in the open page. Export before closing it. HTML and PDF exports are reading copies. Local checks: TypeScript, production build, 15 existing automated tests, and a phone-width Chromium interaction covering reviewer fields, a table, preview, HTML download and PDF rendering. Hosted authentication, Android system printing and deployment remain to be verified.
