'use client';
import { useState } from 'react';

export default function Doctor() {
  const [key, setKey] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const headers = { 'x-doctor-key': key, 'Content-Type': 'application/json' };
  async function load() {
    const res = await fetch('/api/doctor', { headers });
    const out = await res.json();
    if (res.ok) { setData(out); setError(''); } else setError(out.error);
  }
  async function act(body) {
    await fetch('/api/doctor', { method: 'POST', headers, body: JSON.stringify(body) });
    load();
  }
  return (
    <main>
      <h1>Doctor and moderator</h1>
      <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Key" />
      <button onClick={load}>Load</button><p role="alert">{error}</p>
      {data && <>
        <h2>Questions</h2>
        {data.questions.map((q) => (
          <form className="card" key={q.id} onSubmit={(e) => { e.preventDefault(); act({ action: 'answer', id: q.id, answer: new FormData(e.target).get('answer') }); }}>
            <p>{q.age}: {q.text}</p><textarea name="answer" defaultValue={q.answer} required /><button>Save answer</button>
          </form>
        ))}
        <h2>Posts</h2>
        {data.posts.map((p) => (
          <div className="card" key={p.id}>
            <p>{p.text}</p><p>{p.approved ? 'Visible' : p.reported ? 'Reported' : 'Waiting'}</p>
            <button onClick={() => act({ action: 'approve', id: p.id })}>Approve</button>
            <button onClick={() => act({ action: 'remove', id: p.id })}>Remove</button>
          </div>
        ))}
      </>}
    </main>
  );
}
