const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
export class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export async function identify(request, env) {
  const bearer = request.headers.get('Authorization') || '';
  if (bearer.length > 8200 || !/^Bearer [^\s]+$/i.test(bearer))
    throw new Problem(401, 'Sign in to continue.');
  const origin = new URL(env.VITE_SUPABASE_URL);
  if (
    !/^https:\/\/[a-z0-9]+\.supabase\.co\/$/.test(origin.href) ||
    !env.VITE_SUPABASE_PUBLISHABLE_KEY
  )
    throw new Error('Identity configuration');
  const auth = await fetch(new URL('/auth/v1/user', origin), {
    headers: {
      Authorization: bearer,
      apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
    redirect: 'manual',
    signal: AbortSignal.timeout(8000),
  });
  if ([401, 403].includes(auth.status))
    throw new Problem(401, 'Your session expired. Sign in again.');
  if (!auth.ok) throw new Error('Identity service unavailable');
  const user = await auth.json();
  if (!uuid.test(user.id)) throw new Problem(401, 'Sign in again.');
  return user.id;
}
