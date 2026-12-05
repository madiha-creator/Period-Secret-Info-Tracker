'use client';
import { useEffect, useRef, useState } from 'react';
import { open, seal } from '../lib/vault.js';
import { Tracker, Insights, Checker, Chat, Ask, Community, Family, Emergency } from './screens.js';

const TABS = { Tracker, Insights, Check: Checker, Didi: Chat, Doctor: Ask, Community, Family, Emergency };

const MAIN = ['Tracker', 'Insights', 'Check', 'Didi'];
const MORE = ['Doctor', 'Community', 'Family'];
const THEME = { Tracker: 'y', Insights: 'y', Check: 'b', Didi: 'k', Doctor: 'k', Community: 'b', Family: 'y', Emergency: 'r' };

function Keypad({ onDone, error }) {
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  async function press(n) {
    if (busy) return;
    const next = pin + n;
    setPin(next);
    if (next.length < 6) return;
    setBusy(true);
    await onDone(next);
    setPin(''); setBusy(false);
  }
  return (
    <main className="lock">
      <h1>Notes</h1>
      <div className="dots" aria-label={`${pin.length} of 6 digits`}>{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className={i < pin.length ? 'f' : ''} />)}</div>
      <div className="pad">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => <button key={n} onClick={() => press(n)}>{n}</button>)}
        <button aria-label="Erase" onClick={() => setPin(pin.slice(0, -1))}>⌫</button>
      </div>
      <p role="alert">{error}</p>
    </main>
  );
}

export default function Home() {
  const [box, setBox] = useState(undefined);
  const [session, setSession] = useState(null); // { pin, data } or { fake: true }
  const [tab, setTab] = useState('Tracker');
  const [error, setError] = useState('');
  const saving = useRef(Promise.resolve()); // saves run one after another, so quick taps never lose data

  useEffect(() => {
    setBox(localStorage.getItem('vault'));
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
    const lock = () => document.hidden && setSession(null);
    document.addEventListener('visibilitychange', lock);
    return () => document.removeEventListener('visibilitychange', lock);
  }, []);

  async function setup(e) {
    e.preventDefault();
    const { pin, fake } = Object.fromEntries(new FormData(e.target));
    if (pin === fake) return setError('The two PINs must be different.');
    const data = { guest: crypto.randomUUID(), code: 1000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 9000), periods: [], logs: [] };
    const sealed = await seal(pin, data);
    localStorage.setItem('vault', sealed);
    localStorage.setItem('decoy', await seal(fake, {}));
    setBox(sealed); setSession({ pin, data }); setError('');
  }

  async function unlock(pin) {
    await saving.current;
    const data = await open(pin, localStorage.getItem('vault'));
    if (data) { setSession({ pin, data }); setError(''); return; }
    if (await open(pin, localStorage.getItem('decoy'))) { setSession({ fake: true }); setError(''); return; }
    setError('Wrong PIN');
  }

  function update(data) {
    const pin = session.pin;
    setSession({ ...session, data });
    saving.current = saving.current.then(async () => localStorage.setItem('vault', await seal(pin, data)));
  }

  async function wipe() {
    if (!confirm('Delete all your data? This cannot be undone.')) return;
    const res = await fetch('/api/me', { method: 'DELETE', headers: { 'x-guest': session.data.guest } }).catch(() => null);
    if (!res?.ok) return alert('Could not delete your questions and posts from the server. Connect to the internet and try again.');
    localStorage.clear();
    location.reload();
  }

  const pinInput = (name, label) => <input className="wide" name={name} type="password" inputMode="numeric" pattern="\d{6}" maxLength="6" placeholder={label} required />;

  if (box === undefined) return null;
  if (!box) return (
    <form onSubmit={setup}>
      <h1>Notes</h1>
      <p>No name, email or phone needed. Choose two different PINs (6 digits).</p>
      {pinInput('pin', 'Your PIN')}
      {pinInput('fake', 'Fake PIN (opens a blank diary)')}
      <p>If you forget your PIN, your data cannot be recovered.</p>
      <button>Start</button><p role="alert">{error}</p>
    </form>
  );
  if (!session) return <Keypad onDone={unlock} error={error} />;
  if (session.fake) return (
    <main className="app y">
      <header><span /><button className="pill" onClick={() => setSession(null)}>Lock</button></header>
      <h1>My Diary</h1>
      <textarea rows="12" placeholder="Write here..." />
    </main>
  );

  const Screen = TABS[tab];
  const tabButton = (t) => <button key={t} aria-pressed={t === tab} aria-current={t === tab ? 'page' : undefined} onClick={() => setTab(t)}>{t}</button>;
  return (
    <main className={`app ${THEME[tab]}`}>
      <header><span className="pill">Guest #{session.data.code}</span><button className="pill" onClick={() => setSession(null)}>Lock</button></header>
      <nav aria-label="Main menu">
        <div className="tabs main">{MAIN.map(tabButton)}</div>
        <div className="tabs more"><span>More</span>{MORE.map(tabButton)}<button className="sos" aria-pressed={tab === 'Emergency'} aria-current={tab === 'Emergency' ? 'page' : undefined} onClick={() => setTab('Emergency')}>Emergency</button></div>
      </nav>
      <Screen data={session.data} update={update} />
      <button className="danger" onClick={wipe}>Delete My All Data</button>
    </main>
  );
}