import { createHash, randomUUID } from 'node:crypto';

export const id = () => randomUUID();
export const hash = (s) => createHash('sha256').update(s).digest('hex');

export async function redis(...cmd) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('Database not configured');
  const res = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(cmd), cache: 'no-store' });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(data.error || 'Database error');
  return data.result;
}

export async function all(key) {
  const flat = (await redis('HGETALL', key)) || [];
  const out = [];
  for (let i = 0; i < flat.length; i += 2) out.push(JSON.parse(flat[i + 1]));
  return out.sort((a, b) => b.at - a.at);
}
export const save = (key, item) => redis('HSET', key, item.id, JSON.stringify(item));
export async function find(key, itemId) {
  const raw = await redis('HGET', key, String(itemId));
  return raw ? JSON.parse(raw) : null;
}

// The browser holds a random secret; only its hash is stored.
export function owner(req) {
  const t = req.headers.get('x-guest') || '';
  return /^[a-f0-9-]{36}$/.test(t) ? hash(t) : null;
}

// IP is hashed and forgotten after an hour; used only to stop spam.
export async function limited(req, name, max) {
  const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0];
  const key = `rl:${name}:${hash(ip + (process.env.DOCTOR_KEY || ''))}`;
  const n = await redis('INCR', key);
  if (n === 1) await redis('EXPIRE', key, 3600);
  return n > max;
}

export const json = (data, status = 200) => Response.json(data, { status });
export const handle = (fn) => async (req) => {
  try { return await fn(req); }
  catch (e) { console.error(e.message); return json({ error: 'Something went wrong. Try again.' }, 500); }
};
export const body = (req) => req.json().catch(() => ({}));
export const clean = (t, max = 600) => String(t || '').trim().slice(0, max);
