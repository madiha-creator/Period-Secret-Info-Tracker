import { timingSafeEqual } from 'node:crypto';
import { all, body, clean, find, handle, hash, json, redis, save } from '../../../lib/server.js';

async function allowed(req) {
  const real = process.env.DOCTOR_KEY;
  const given = req.headers.get('x-doctor-key') || '';
  if (real && timingSafeEqual(Buffer.from(hash(given)), Buffer.from(hash(real)))) return true;
  return false;
}
const strip = ({ owner, ...rest }) => rest;

export const GET = handle(async (req) => {
  if (!(await allowed(req))) return json({ error: 'Wrong key' }, 401);
  return json({ questions: (await all('questions')).map(strip), posts: (await all('posts')).map(strip) });
});

export const POST = handle(async (req) => {
  if (!(await allowed(req))) return json({ error: 'Wrong key' }, 401);
  const { action, id, answer } = await body(req);
  if (action === 'answer') {
    const q = await find('questions', id);
    if (q) await save('questions', { ...q, answer: clean(answer, 2000) });
  } else if (action === 'approve') {
    const p = await find('posts', id);
    if (p) await save('posts', { ...p, approved: true, reported: false });
  } else if (action === 'remove') {
    await redis('HDEL', 'posts', String(id));
  }
  return json({ ok: true });
});
