import { all, body, clean, handle, id, json, limited, owner, save } from '../../../lib/server.js';

const AGES = ['Under 13', '13-17', '18-24', '25+'];

export const GET = handle(async (req) => {
  const me = owner(req);
  if (!me) return json({ error: 'No guest ID' }, 401);
  const mine = (await all('questions')).filter((q) => q.owner === me);
  return json(mine.map(({ owner: _, ...q }) => q));
});

export const POST = handle(async (req) => {
  const me = owner(req);
  if (!me) return json({ error: 'No guest ID' }, 401);
  const b = await body(req);
  const text = clean(b.text);
  if (!text || !AGES.includes(b.age)) return json({ error: 'Choose an age group and write your question.' }, 400);
  if (await limited(req, 'ask', 5)) return json({ error: 'Too many requests. Try later.' }, 429);
  await save('questions', { id: id(), owner: me, age: b.age, text, answer: '', at: Date.now() });
  return json({ ok: true });
});
