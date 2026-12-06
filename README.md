# KuNars v0.4

Student accounts, a text-only nursing community, subject study prompts and a private online notebook for Filipino nursing students. React, TypeScript and Vite run on Cloudflare Pages. Supabase retains account and community data. Pages Functions handle private notes in the Productivity D1 database.

Start with [the v0.4 release guide](docs/START-v0.4.md). The guide covers staging setup, verification and rollback. [Test instructions](TESTING.md) and [changelog](CHANGELOG.md) are included.

For local frontend development, use Node 22.13+ or 24, install with `npm ci`, then run `npm run dev`. Vite alone serves the frontend. The Notes API requires the Pages runtime and D1. Build with `npm run check` and `npm run build`.
