# KuNars v0.3

An independent nursing study notebook for Filipino nursing students. React, TypeScript, Vite and Supabase. This source bundle is a release candidate, not a deployed service. See DEPLOYMENT.md first, then TESTING.md. Do not publish real student data or secrets. The founder's name is intentionally omitted from the public interface.

Local setup: set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in an untracked `.env.local`, run `npm ci`, `npm run check`, `npm run dev`. Run the migration in a test Supabase project first. For production `npm run build` outputs `dist`.
