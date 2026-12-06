# KuNars v1.0 alpha.1 — Preview only

Base: uploaded KuNars-main.zip, commit b0b03161b5542b2ccabb93fb97e8da777e9c7f81 (v0.4.0). This is an incremental integration of the approved Design A, not the finished v1.0. No production changes were made.

## What's new

- Forest/sage/paper palette, borderless rounded surfaces, light/dark/comfort support, mobile bottom navigation and desktop sidebar, reduced-motion support.
- Approved K mark, favicon and regenerated manifest icons.
- Study Studio: planner, one-level concept map, self-entered score graph, Feynman worksheet, active recall with concealed answer, flashcard creation/flip, example spaced schedule, topic interleaving, and private four-option quiz creator and scoring.
- Study Studio drafts are session-only. They can be exported as text or opened in private Notes; this invokes the existing owner-checked Notes service and its autosave. Confirm the Saved status; exports are not reimportable as structured decks. Leaving Studio prompts before discarding drafts. No browser storage of study drafts is added.
- Plain-text note formatting shortcuts; existing conflict detection, autosave, title search, export, and deletion are retained.
- Existing login, community, profiles, moderation, About editor and API handlers unchanged except for presentation and navigation integrations. Existing migration files unchanged.

## Preview installation (Codespaces or PC with Node 22)

1. Verify the current main branch is still commit b0b0316 or review newer changes. Create branch `v1.0-development` from main. Do not merge this alpha into main. In a clean checkout, upload the release ZIP at the repository root.
2. In a Codespaces terminal:

```sh
git branch --show-current
mv KuNars-v1.0-alpha.1.zip /tmp/KuNars-v1.0-alpha.1.zip
unzip -o /tmp/KuNars-v1.0-alpha.1.zip
npm ci
npm run check
npm test
npm run build
git status --short
```

Stop if any command fails. The archive is a full source snapshot, so compare newer edits before extracting. Never commit secrets, node_modules or dist. Once all checks succeed, inspect `git diff --stat` and `git diff`, then commit and push only `v1.0-development`:

```sh
git add .
git commit -m "Integrate Design A and Study Studio alpha"
git push -u origin v1.0-development
```

3. Use only Cloudflare Preview. Existing staging variables and D1 bindings apply. No new migration is needed for this alpha, provided the v0.4 notes migration was already applied to staging. If Notes fails, verify that `002_private_notes.sql` was applied to `kunars-productivity-staging` (not production). Add the correct staging OAuth redirect origin if needed. Do not change production credentials.

## Acceptance checks

- Two staging users: verify account switching, Google and email login, recovery, existing community posts, Pulse, comments, report/block and About permissions.
- Study Studio: test creating/completing a planner task, entering graph values, mapping branches, Feynman text, active recall answer visibility, adding/flipping cards, review date intervals, mixed-topic sequence, and quiz score. Export; reopen in Notes; confirm Saved; sign in as a different student and verify the note is absent. Check unsaved-draft navigation warnings.
- Notes: create, edit, export, delete; verify simultaneous revision conflicts still behave as in v0.4. Verify narrow mobile layout, keyboard focus, light/dark/comfort, text size, reduced motion.
- Verify original staging infrastructure probe remains healthy. Do not use actual patient or student private information in testing.

## Tested here

9 automated tests passed (existing mock infrastructure and SQLite-backed notes tests plus four study-logic tests). All TS/TSX files were parsed by TypeScript transpileModule without syntax errors. npm dependencies could not be fetched in this environment; full TypeScript typecheck, Vite build, React runtime tests and actual deployment have NOT been completed. Do not publish this alpha until these checks pass.

## Remaining v1.0 work

Campus directory for NCR/CALABARZON (verified institutions; optional private course/year/section; opt-in coarse affiliation), senior/junior mentorship safeguards, structured persistent study documents, public mock exam creator with content review, shared flashcards, private journal, advanced notes organization, planner synchronization, KuPoints, reviewed policy pages and admin publishing, licensed Filipino fonts, offline PWA/service worker, production D1 separation and testing. Policy drafts supplied in docs are not published or legal advice. This alpha deliberately avoids new schemas and backend changes.
