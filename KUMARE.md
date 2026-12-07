# KuMare staging setup
1. Upload the source to a preview branch based on the matching alpha.2-kuMare release. Review the diff against current GitHub changes before committing.
2. In Cloudflare D1 open the staging Productivity database, open Console and run databases/d1/004_kumare_usage.sql.
3. In Workers & Pages → kunars → Settings select Preview. Under Bindings add Workers AI named AI. Confirm KN_PRODUCTIVITY points to the staging database and the existing Supabase variables reference staging.
4. In Preview variables set KUMARE_ENABLED to true. Optional integer KUMARE_USER_LIMIT defaults to 3 and KUMARE_GLOBAL_LIMIT defaults to 50 per UTC day. Leave billing on Workers Free. Redeploy the preview after configuration.
5. Sign in, ask a Taglish navigation question, check the allowance, try the fourth request and test Settings with reduced motion. Close and reopen the site. Check another account has its own allowance. A reply beginning “Built-in guide” means the AI call did not succeed. Provider failures after reservation consume one allowance.
6. Disable AI by setting KUMARE_ENABLED to false and redeploying. To roll back the UI restore the previous deployment. The additive counter table can remain. Avoid enabling prompt logging or AI Gateway caching. KuNars stores only usage counts per account/day and purges older counts on the next request.
