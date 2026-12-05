import { all, handle, json, owner, redis } from '../../../lib/server.js';

export const DELETE = handle(async (req) => {
  const me = owner(req);
  if (!me) return json({ error: 'No guest ID' }, 401);
  for (const key of ['questions', 'posts']) {
    for (const item of await all(key)) if (item.owner === me) await redis('HDEL', key, item.id);
  }
  return json({ ok: true });
});
