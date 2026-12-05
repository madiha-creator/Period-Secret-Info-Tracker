import { all, body, clean, find, handle, id, json, limited, owner, redis, save } from '../../../lib/server.js';
import { hasContactInfo } from '../../../lib/safety.js';

// Every post is hidden until a moderator approves it.
export const GET = handle(async () => {
  const posts = (await all('posts')).filter((p) => p.approved);
  return json(posts.slice(0, 50).map((p) => ({ id: p.id, text: p.text })));
});

export const POST = handle(async (req) => {
  const me = owner(req);
  if (!me) return json({ error: 'No guest ID' }, 401);
  const text = clean((await body(req)).text);
  if (!text) return json({ error: 'Write something first.' }, 400);
  if (hasContactInfo(text)) return json({ error: 'Remove phone numbers, links, emails or social media names.' }, 400);
  if (await limited(req, 'post', 5)) return json({ error: 'Too many posts. Try later.' }, 429);
  await save('posts', { id: id(), owner: me, text, approved: false, at: Date.now() });
  return json({ ok: true });
});

// Report: hides the post until a moderator checks it again.
export const PATCH = handle(async (req) => {
  if (!owner(req)) return json({ error: 'No guest ID' }, 401);
  if (await limited(req, 'report', 5)) return json({ error: 'Too many reports. Try later.' }, 429);
  const post = await find('posts', (await body(req)).id);
  if (post) await save('posts', { ...post, approved: false, reported: true });
  return json({ ok: true });
});
