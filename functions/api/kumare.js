import {identify} from '../../server/identity.js';
import {guide} from '../../src/kumare-guide.mjs';

const respond = (body, status = 200) => Response.json(body, {status, headers:{'Cache-Control':'private, no-store'}});
function limit(value, fallback) {
  const n = Number(value ?? fallback);
  return Number.isSafeInteger(n) && n >= 0 ? n : 0;
}
export async function onRequest({request,env}) {
  try {
    if (!['GET','POST'].includes(request.method)) return respond({},405);
    const owner = await identify(request,env);
    if (env.KUMARE_ENABLED !== 'true' || !env.AI) return respond({},503);
    const db = env.KN_PRODUCTIVITY;
    const day = new Date().toISOString().slice(0,10);
    const daily = limit(env.KUMARE_USER_LIMIT,3);
    const global = limit(env.KUMARE_GLOBAL_LIMIT,50);
    const used = async () => Number(await db.prepare('SELECT used FROM kumare_usage WHERE day=? AND owner=?').bind(day,owner).first('used') || 0);
    if(request.method === 'GET') return respond({remaining:Math.max(0,daily-await used())});
    if (!request.headers.get('Content-Type')?.startsWith('application/json')) return respond({},415);
    const reader = request.body?.getReader();
    if (!reader) return respond({},400);
    const chunks = [];
    let size = 0;
    while(true) {
      const {done,value} = await reader.read();
      if(done) break;
      size += value.length;
      if(size > 2048) { await reader.cancel(); return respond({},413); }
      chunks.push(value);
    }
    let input;
    try { input = JSON.parse(await new Blob(chunks).text()); } catch { return respond({},400); }
    const q = input?.question;
    if(typeof q !== 'string' || !q.trim() || q.length>300) return respond({},400);
    // D1 serializes the conditional reservation; simultaneous requests share both caps.
    const [,reservation] = await db.batch([
      db.prepare('DELETE FROM kumare_usage WHERE day < ?').bind(day),
      db.prepare(`INSERT INTO kumare_usage(day,owner,used)
        SELECT ?,?,1 WHERE (SELECT COALESCE(SUM(used),0) FROM kumare_usage WHERE day=?) < ?
        AND COALESCE((SELECT used FROM kumare_usage WHERE day=? AND owner=?),0) < ?
        ON CONFLICT(day,owner) DO UPDATE SET used=used+1`).bind(day,owner,day,global,day,owner,daily)
    ]);
    const remaining = Math.max(0,daily-await used());
    if(!reservation.meta.changes) return respond({remaining},429);
    const output = await env.AI.run('@cf/google/gemma-4-26b-a4b-it',{messages:[
      {role:'system',content:'You are KuMare, a friendly KuNars site guide for students including minors. Answer in the language of the question, including Taglish. Use only the guide below. One short sentence under 40 words. For unrelated or clinical questions offer navigation help only. Never request private details or invent links or features.\n'+guide},
      {role:'user',content:q.trim()}],max_completion_tokens:384,chat_template_kwargs:{enable_thinking:false}});
    const result = finalAnswer(output);
    if (!result) {
      const truncated = output?.choices?.[0]?.finish_reason === 'length';
      return respond({remaining,code:truncated?'output_truncated':'no_final_text'},503);
    }
    return respond({answer:result,remaining});
  } catch(error) { return respond({},error.status===401?401:503); }
}

export function finalAnswer(output) {
  for (const candidate of [output?.choices?.[0]?.message?.content, output?.response]) {
    const text = Array.isArray(candidate)
      ? candidate.filter(part => part?.type === 'text' && typeof part.text === 'string').map(part => part.text).join(' ')
      : candidate;
    if (typeof text !== 'string') continue;
    const visible = text.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, '').trim();
    if (visible) return visible;
  }
  return '';
}
