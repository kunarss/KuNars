import { validMap, limits } from '../src/concept-map-logic.mjs';
// Pages Functions only. The browser supplies a session token, never an owner ID.
const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const fields = 'id, title, body, revision, updated_at';
const reply = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Authorization',
    },
  });
class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
async function identify(request, env) {
  const bearer = request.headers.get('Authorization') || '';
  if (bearer.length > 8200 || !/^Bearer [^\s]+$/i.test(bearer))
    throw new Problem(401, 'Sign in to open your concept maps.');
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
async function payload(request) {
  if (!request.headers.get('Content-Type')?.startsWith('application/json'))
    throw new Problem(415, 'Send JSON.');
  const reader = request.body?.getReader();
  if (!reader) throw new Problem(400, 'Missing map data.');
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 350000) {
      await reader.cancel();
      throw new Problem(413, 'Map is too large.');
    }
    chunks.push(value);
  }
  try {
    const data = JSON.parse(await new Blob(chunks).text());
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {
    /* malformed or incomplete JSON */
  }
  throw new Problem(400, 'Invalid map data.');
}
export async function conceptMaps({ request, env, params = {} }) {
  try {
    const owner = await identify(request, env);
    const db = env.KN_PRODUCTIVITY;
    if (!db) throw new Error('Missing productivity binding');
    const id = params.id;
    if (id !== undefined && !uuid.test(id))
      throw new Problem(404, 'Map unavailable.');
    const method = request.method;
    const read = (key) =>
      db
        .prepare(
          'SELECT ' + fields + ' FROM kn_concept_maps WHERE owner_id=? AND id=?'
        )
        .bind(owner, key)
        .first();
    if (method === 'GET') {
      if (!id) {
        const list = await db
          .prepare(
            'SELECT id,title,revision,updated_at FROM kn_concept_maps WHERE owner_id=? ORDER BY updated_at DESC,id LIMIT 101'
          )
          .bind(owner)
          .all();
        return reply({ maps: list.results });
      }
      const row = await read(id);
      if (!row) throw new Problem(404, 'Map unavailable.');
      return reply(row);
    }
    if (!(id ? ['PATCH', 'DELETE'] : ['POST']).includes(method))
      throw new Problem(405, 'Method unavailable.');
    const data = await payload(request);
    if (id && (!Number.isSafeInteger(data.revision) || data.revision < 1))
      throw new Problem(400, 'Missing map revision.');
    const stamp = new Date().toISOString();
    if (method !== 'DELETE') {
      if (
        typeof data.title !== 'string' ||
        !data.title.trim() ||
        data.title.length > 120 ||
        typeof data.body !== 'string' ||
        data.body.length > limits.body ||
        /\0/.test(data.title + data.body)
      )
        throw new Problem(
          400,
          'Invalid map title or size.'
        );
      let nodes;
      try { nodes = JSON.parse(data.body); } catch { throw new Problem(400, 'Invalid map structure.'); }
      if (!validMap(nodes) || nodes.find(n=>n.parent===null).title.trim() !== data.title.trim())
        throw new Problem(400, 'Invalid map structure or title.');
      const title = data.title.trim();
      if (!id) {
        if (!uuid.test(data.id)) throw new Problem(400, 'Invalid map ID.');
        const created = await db
          .prepare(
            'INSERT INTO kn_concept_maps(owner_id,id,title,body,updated_at) SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM kn_concept_maps WHERE owner_id=?) < 100 ON CONFLICT(owner_id,id) DO NOTHING RETURNING ' +
              fields
          )
          .bind(owner, data.id, title, data.body, stamp, owner)
          .first();
        if (created) return reply(created, 201);
        const existing = await read(data.id);
        if (existing?.title === title && existing.body === data.body)
          return reply(existing);
        if (existing)
          throw new Problem(
            409,
            'This map already exists with different content.'
          );
        throw new Problem(
          429,
          'Your library holds 100 maps. Export and remove an old map to make room.'
        );
      }
      const updated = await db
        .prepare(
          'UPDATE kn_concept_maps SET title=?,body=?,updated_at=?,revision=revision+1 WHERE owner_id=? AND id=? AND revision=? RETURNING ' +
            fields
        )
        .bind(title, data.body, stamp, owner, id, data.revision)
        .first();
      if (updated) return reply(updated);
      const current = await read(id);
      if (
        current?.revision === data.revision + 1 &&
        current.title === title &&
        current.body === data.body
      )
        return reply(current);
      if (!current) throw new Problem(404, 'Map unavailable.');
    } else {
      const removed = await db
        .prepare(
          'DELETE FROM kn_concept_maps WHERE owner_id=? AND id=? AND revision=? RETURNING id'
        )
        .bind(owner, id, data.revision)
        .first();
      if (removed) return reply({ deleted: true });
      if (!(await read(id))) throw new Problem(404, 'Map unavailable.');
    }
    throw new Problem(
      409,
      'This map changed on another device. Your draft is still here.'
    );
  } catch (e) {
    if (
      String(e?.message).includes('kn_concept_maps_busy') ||
      String(e?.cause?.message).includes('kn_concept_maps_busy')
    )
      return reply(
        {
          error:
            'Too many saves this minute. Please retry shortly.',
        },
        429
      );
    return e instanceof Problem
      ? reply({ error: e.message }, e.status)
      : reply(
          { error: 'Concept Maps are temporarily unavailable. Please retry.' },
          503
        );
  }
}
