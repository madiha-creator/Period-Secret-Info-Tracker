'use client';
import { useEffect, useState } from 'react';
import { QUESTIONS, check } from '../lib/symptoms.js';
import { isUrgent, URGENT_REPLY } from '../lib/safety.js';
import { CLINICS } from '../lib/clinics.js';

async function api(path, data, method = 'GET', body) {
  try {
    const res = await fetch(path, { method, headers: { 'x-guest': data.guest, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    const out = await res.json();
    return res.ok ? { out } : { error: out.error };
  } catch { return { error: 'You are offline.' }; }
}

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
    update({ ...data, logs: [{ ...entry, date: new Date().toLocaleDateString() }, ...data.logs] });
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
        <input className="wide" name="mood" placeholder="Mood" />
        <input className="wide" name="pain" placeholder="Pain" />
        <input className="wide" name="medicine" placeholder="Medicine" />
        <button>Save</button>
      </form>
      {data.logs.map((l, i) => <div className="card" key={i}>{l.date}: {[l.mood, l.pain, l.medicine].filter(Boolean).join(' · ')}</div>)}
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
    const { out, error } = await api('/api/chat', data, 'POST', { messages: next });
    const reply = out?.reply || (isUrgent(content) ? URGENT_REPLY : error);
    setMessages([...next, { role: 'assistant', content: reply }]); setBusy(false);
  }
  return (
    <section>
      <h2>Ask Didi (AI)</h2>
      <p>Didi is a computer, not a doctor. Messages are sent to an AI company, so do not write your name or number.</p>
      {messages.map((m, i) => <div className={`bub ${m.role === 'user' ? 'me' : 'ai'}`} key={i}><b>{m.role === 'user' ? 'You' : 'Didi'}:</b> {m.content}</div>)}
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
