'use client';
import { useEffect, useState } from 'react';
import { QUESTIONS, check } from '../lib/symptoms.js';
import { isUrgent, URGENT_REPLY } from '../lib/safety.js';
import { CLINICS } from '../lib/clinics.js';
import { answerFromData } from '../lib/answers.js';
import { predictNext, moodPattern, cycleLengths, todayIso } from '../lib/predict.js';
import model from '../lib/model.js';

async function api(path, data, method = 'GET', body) {
  try {
    const res = await fetch(path, { method, headers: { 'x-guest': data.guest, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    const out = await res.json();
    return res.ok ? { out } : { error: out.error };
  } catch { return { error: 'You are offline.' }; }
}

const MOODS = ['Happy', 'Calm', 'Tired', 'Angry', 'Crying', 'Anxious'];

export function Tracker({ data, update }) {
  function add(e) {
    e.preventDefault();
    const date = new FormData(e.target).get('date');
    update({ ...data, periods: [...new Set([...data.periods, date])].sort() });
  }
  function log(e) {
    e.preventDefault();
    const entry = Object.fromEntries(new FormData(e.target));
    e.target.reset();
    update({ ...data, logs: [{ ...entry, iso: entry.iso || todayIso() }, ...data.logs].sort((x, y) => (y.iso || '').localeCompare(x.iso || '')) });
  }
  return (
    <section>
      <h2>Period dates</h2>
      {data.periods.length > 0 && <div className="ring">Day {Math.max(1, Math.floor((Date.now() - new Date(data.periods.at(-1) + 'T00:00')) / 86400000) + 1)}</div>}
      <p>Saved only on this phone.</p>
      <form onSubmit={add}><input type="date" name="date" required /><button>Add start date</button></form>
      <ul>{data.periods.map((d) => <li key={d}>{d} <button onClick={() => update({ ...data, periods: data.periods.filter((x) => x !== d) })}>Remove</button></li>)}</ul>
      <h2>Mood, pain, medicine</h2>
      <form onSubmit={log}>
        <input type="date" name="iso" defaultValue={todayIso()} max={todayIso()} required />
        <select name="mood"><option value="">Mood</option>{MOODS.map((m) => <option key={m}>{m}</option>)}</select>
        <input className="wide" name="pain" placeholder="Pain" />
        <input className="wide" name="medicine" placeholder="Medicine" />
        <button>Save</button>
      </form>
      {data.logs.map((l, i) => <div className="card" key={i}>{l.iso || l.date}: {[l.mood, l.pain, l.medicine].filter(Boolean).join(' · ')}</div>)}
    </section>
  );
}

export function Checker() {
  const [a, setA] = useState({});
  const [result, setResult] = useState(null);
  function tick(q, v) {
    const list = a[q.id] || [];
    setA({ ...a, [q.id]: q.multi ? (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]) : v });
    setResult(null);
  }
  return (
    <section>
      <h2>Symptom checker</h2>
      <p>This is a guide, not a diagnosis.</p>
      {QUESTIONS.map((q) => (
        <div key={q.id}><h3>{q.label}</h3>
          {q.options.map(([v, label]) => <button className="chip" key={v} aria-pressed={q.multi ? !!a[q.id]?.includes(v) : a[q.id] === v} onClick={() => tick(q, v)}>{label}</button>)}
        </div>
      ))}
      <p><button onClick={() => setResult(check(a))}>See guidance</button></p>
      {result && <div className="card" role="alert"><h3>{result.title}</h3><ul>{result.points.map((p) => <li key={p}>{p}</li>)}</ul></div>}
    </section>
  );
}

export function Chat({ data }) {
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  async function send(e) {
    e.preventDefault();
    const content = new FormData(e.target).get('text');
    e.target.reset();
    const next = [...messages, { role: 'user', content }];
    setMessages(next); setBusy(true);
    let reply = { content: URGENT_REPLY, tag: 'Safety message' };
    if (!isUrgent(content)) {
      const local = answerFromData(content);                       // 1) research data, answered on this phone
      if (local) reply = { content: local, tag: 'Research data' };
      else {                                                       // 2) AI, always tagged
        const { out } = await api('/api/chat', data, 'POST', { messages: next.map(({ role, content }) => ({ role, content })) });
        reply = out?.reply ? { content: out.reply, tag: 'AI generated' }
          : { content: 'Didi could not reach the AI right now. Try the Check tab, or send your question in the Doctor tab. If it is urgent, open the Emergency tab.', tag: 'Info' };
      }
    }
    setMessages([...next, { role: 'assistant', ...reply }]); setBusy(false);
  }
  return (
    <section>
      <h2>Ask Didi</h2>
      <p>Didi checks research data first. If the data does not cover your question, an AI answers and the reply is marked "AI generated". Only AI questions leave your phone, and they go to an AI company, so never write your name or number. Didi is not a doctor.</p>
      {messages.map((m, i) => <div className={`bub ${m.role === 'user' ? 'me' : 'ai'}`} key={i}><b>{m.role === 'user' ? 'You' : 'Didi'}:</b>{m.tag && <span className="src">{m.tag}</span>} {m.content}</div>)}
      <form onSubmit={send}><textarea name="text" required maxLength="600" /><button disabled={busy}>{busy ? 'Wait...' : 'Send'}</button></form>
    </section>
  );
}

export function Ask({ data }) {
  const [list, setList] = useState([]);
  const [note, setNote] = useState('');
  const load = () => api('/api/ask', data).then((r) => r.out ? setList(r.out) : setNote(r.error));
  useEffect(() => { load(); }, []);
  async function send(e) {
    e.preventDefault();
    const form = e.target;
    const { error } = await api('/api/ask', data, 'POST', Object.fromEntries(new FormData(form)));
    setNote(error || 'Sent. Come back later to see the answer.');
    if (!error) { form.reset(); load(); }
  }
  return (
    <section>
      <h2>Ask a doctor</h2>
      <p>The doctor sees only your age group and question. Replies are not instant. For emergencies, use the Emergency tab.</p>
      <form onSubmit={send}>
        <select name="age">{['Under 13', '13-17', '18-24', '25+'].map((x) => <option key={x}>{x}</option>)}</select>
        <textarea name="text" required maxLength="600" /><button>Send</button>
      </form>
      <p role="status">{note}</p>
      {list.map((q) => <div className="card" key={q.id}><p>{q.text}</p><p><b>{q.answer || 'Waiting for answer'}</b></p></div>)}
    </section>
  );
}

export function Community({ data }) {
  const [posts, setPosts] = useState([]);
  const [note, setNote] = useState('');
  useEffect(() => { api('/api/posts', data).then((r) => r.out ? setPosts(r.out) : setNote(r.error)); }, []);
  async function send(e) {
    e.preventDefault();
    const form = e.target;
    const { error } = await api('/api/posts', data, 'POST', { text: new FormData(form).get('text') });
    setNote(error || 'Sent. It will appear after a moderator checks it.');
    if (!error) form.reset();
  }
  async function report(id) {
    const { error } = await api('/api/posts', data, 'PATCH', { id });
    if (error) return setNote(error);
    setPosts(posts.filter((p) => p.id !== id)); setNote('Reported. Thank you.');
  }
  return (
    <section>
      <h2>Nameless Talk</h2>
      <form onSubmit={send}><textarea name="text" required maxLength="600" placeholder="Share your experience. No names or numbers." /><button>Post</button></form>
      <p role="status">{note}</p>
      {posts.map((p) => <div className="card" key={p.id}><p>{p.text}</p><button onClick={() => report(p.id)}>Report</button></div>)}
    </section>
  );
}

export function Family() {
  return (
    <section>
      <h2>For Mum and teachers: what a girl needs during periods</h2>
      <ul>
        <li>Clean pads or clean cloth, and a private place to change.</li>
        <li>Talk calmly. Periods are normal; no shame and no lectures.</li>
        <li>Rest, food and water, and a warm compress for cramps.</li>
        <li>Take her to a doctor if pain stops daily life, bleeding is very heavy or lasts over 7 days, or periods stop.</li>
      </ul>
    </section>
  );
}

export function Emergency() {
  return (
    <section>
      <h2>Emergency</h2>
      <p>Very heavy bleeding, fainting or severe pain: tell an adult at home now and go to a doctor or hospital.</p>
      <p><a href="tel:1122">Call Rescue 1122</a><br /><a href="tel:115">Call Edhi 115</a></p>
      {Object.entries(CLINICS).map(([city, list]) => (
        <div key={city}><h3>{city}</h3>
          {list.length ? <ul>{list.map((c) => <li key={c.name}>{c.name}, {c.address}, <a href={`tel:${c.phone}`}>{c.phone}</a></li>)}</ul> : <p>Clinic list coming soon.</p>}
        </div>
      ))}
    </section>
  );
}

export function Insights({ data }) {
  const p = predictNext(data.periods);
  const mood = moodPattern(data.periods, data.logs);
  const lens = cycleLengths(data.periods).slice(-8);
  const max = Math.max(45, ...lens);
  const fmt = (iso) => new Date(iso + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return (
    <section>
      <h2>Insights</h2>
      <p>Worked out on this phone from your own dates. Nothing is sent anywhere.</p>
      <p><a href="/data-science">Explore the synthetic model lab</a></p>
      {!p && <p>Add the start date of your last period in the Tracker tab.</p>}
      {p && <div className="card">
        <h3>Next period</h3>
        <p><b>Around {fmt(p.from)} to {fmt(p.to)}</b></p>
        <p>{p.overdue > 0 ? `This is ${p.overdue} day(s) past the range. Open the Check tab, and ask a doctor if it goes on.` : p.daysUntil >= 0 ? `About ${p.daysUntil} day(s) from now.` : 'It may start any day now.'}</p>
        {p.n < 3 && <p>Based on {p.n} cycle(s) of yours plus a general average. It gets better as you add more dates.</p>}
        {p.irregular && <p>Some of your cycles were shorter than 21 or longer than 45 days. Worth showing a doctor.</p>}
      </div>}
      {lens.length > 0 && <div className="card"><h3>Your cycle lengths (days)</h3>
        <svg viewBox="0 0 320 90" width="100%" role="img" aria-label={`Cycle lengths: ${lens.join(', ')}`}>
          {lens.map((x, i) => <g key={i}><rect x={i * 40 + 6} y={70 - (x / max) * 60} width="28" height={(x / max) * 60} fill="currentColor" /><text x={i * 40 + 20} y="84" fontSize="10" textAnchor="middle" fill="currentColor">{x}</text></g>)}
        </svg></div>}
      <div className="card">
        <h3>Your mood pattern</h3>
        {mood.now?.top ? <p>Today is day {mood.cycleDay} of your cycle. At this point you have mostly logged <b>{mood.now.top}</b> ({mood.now.share}% of {mood.now.total} logs).</p>
          : <p>Log your mood on a few days in each part of the cycle (the Tracker tab). After about 3 logs per part, your pattern shows here.</p>}
        <ul>{mood.rows.filter((r) => r.top).map((r) => <li key={r.label}>{r.label}: mostly {r.top}</li>)}</ul>
      </div>
      <p><small>This is an estimate, not medical advice. How it was built: {model.source}; on this data the method was off by about {model.backtestMae['Own average + population (shrunk)']} days on average. See the data-science folder.</small></p>
    </section>
  );
}
