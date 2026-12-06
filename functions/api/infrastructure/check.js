// v0.3.2 staging-only connectivity probe. No student records are read or written.
// Never trust a user ID supplied by the browser. Verify the Supabase access token.
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
});
export async function onRequest({ request, env }) {
  if (env.KN_INFRA_CHECK !== 'enabled') return json({ error: 'Not found' }, 404);
  if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
  const match = /^Bearer ([^\s]+)$/i.exec(request.headers.get('Authorization') || '');
  if (!match || match[1].length > 8192) return json({ error: 'Authentication required' }, 401);
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !env.KN_ACADEMIC || !env.KN_PRODUCTIVITY) return json({ error: 'Staging configuration incomplete' }, 503);
  try {
    const origin = new URL(url);
    if (origin.protocol !== 'https:' || !/^[a-z0-9]+\.supabase\.co$/.test(origin.hostname) || origin.port || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) return json({ error: 'Staging configuration invalid' }, 503);
    const auth = await fetch(new URL('/auth/v1/user', origin), {
      headers: { apikey: key, Authorization: `Bearer ${match[1]}` }, redirect: 'manual', signal: AbortSignal.timeout(8000)
    });
    if (auth.status === 401 || auth.status === 403) return json({ error: 'Authentication required' }, 401);
    // Never follow redirects with authentication headers.
    if (!auth.ok) return json({ error: 'Identity service unavailable' }, 503);
    const user = await auth.json();
    if (typeof user.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id)) return json({ error: 'Authentication required' }, 401);
    const [academic, productivity] = await Promise.all([
      env.KN_ACADEMIC.prepare('SELECT version FROM kn_infra_meta WHERE id = 1').first(),
      env.KN_PRODUCTIVITY.prepare('SELECT version FROM kn_infra_meta WHERE id = 1').first()
    ]);
    if (academic?.version !== 'academic-1' || productivity?.version !== 'productivity-1') return json({ error: 'Database initialization incomplete or bindings swapped' }, 503);
    return json({ ok: true, auth: 'verified', academic: 'connected', productivity: 'connected' });
  } catch { return json({ error: 'Infrastructure unavailable' }, 503); }
}
