# KuNars alpha.1.1 — staging candidate

Baseline: recovered KuNars-v1.0-alpha.1.zip. Compare with current main before applying; do not overwrite newer changes. No database changes, new packages or secret keys.

## Scope
- 45 subject entries sourced from CHED CMO 15 s. 2017 Appendix B (sample curriculum). Names are concise display labels; year, semester and reference codes are CHED, not verified CvSU codes.
- CvSU program page confirms four-year BSN but does not publish complete current checklist. Verify with official CvSU prospectus before marking the catalog institution-specific.
- Expanded subject browser and search. Existing note action retained; independent study tools remain later roadmap items.
- KuTalk is a local question draft preview, not a working messaging or queue service. Nothing is sent or saved. For student safety, future shared help board should be moderated group Q&A with authenticated eligibility and no private anonymous stranger matching.

## Sources
- https://ched.gov.ph/wp-content/uploads/2017/10/CMO-15-s-2017.pdf (Appendix B)
- https://cvsu.edu.ph/con-academic-programs/

## Staging
1. Create a branch from current main. Compare changed files; apply this patch only where compatible.
2. Run npm ci, npm run check, npm test, npm run build.
3. Set VITE_KUTALK_PREVIEW=enabled for preview build only; leave absent in production. This flag controls the local UI, not security.
4. Check Home KuTalk entry, year/subject selection, draft validation, discard, and that no network request is made. Verify direct URL ?view=KuTalk stays unavailable when disabled. Check subject search, empty results, Notes navigation and existing login/community regression.
5. Keep feature in staging. No automatic production merge. To roll back, revert patch commit and remove preview variable.

## Next releases
- alpha.1.2: authenticated, supervised academic group question board with moderation and access controls; no private stranger matching.
- alpha.1.3: expiry, deletion policy and tests, reporting and moderation review before launch.
- alpha.2: resume performance roadmap. KuAI remains deferred.
