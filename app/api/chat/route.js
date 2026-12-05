import { body, clean, handle, json, limited } from '../../../lib/server.js';
import { isUrgent, URGENT_REPLY } from '../../../lib/safety.js';

const SYSTEM = `You are "Didi", a kind older-sister style helper about periods and health for girls, who may be young.
Reply in simple English, in under 150 words. You are an AI, not a doctor: never diagnose and never give medicine doses.
For warning signs, tell her to see a doctor and tell a trusted adult. Never ask for name, phone, address, school or photos.
Never encourage her to hide a health problem from every adult. Politely refuse topics unrelated to health and wellbeing.`;

// Chats are not saved by this server.
export const POST = handle(async (req) => {
  const { messages } = await body(req);
  const history = (Array.isArray(messages) ? messages : []).slice(-8)
    .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: clean(m.content) }));
  const last = history.at(-1);
  if (!last?.content) return json({ error: 'Write a message.' }, 400);
  if (isUrgent(last.content)) return json({ reply: URGENT_REPLY });
  const { AI_API_URL, AI_API_KEY, AI_MODEL } = process.env;
  if (!AI_API_URL || !AI_API_KEY || !AI_MODEL) return json({ error: 'Didi AI is not set up yet.' }, 503);
  if (await limited(req, 'chat', 30)) return json({ error: 'Too many messages. Try later.' }, 429);
  const res = await fetch(AI_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${AI_API_KEY}` },
    body: JSON.stringify({ model: AI_MODEL, messages: [{ role: 'system', content: SYSTEM }, ...history] }),
  });
  if (!res.ok) return json({ error: 'Didi is busy. Try again.' }, 502);
  const data = await res.json();
  return json({ reply: data.choices?.[0]?.message?.content || 'Please try again.' });
});
