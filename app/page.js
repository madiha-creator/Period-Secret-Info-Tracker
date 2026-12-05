'use client';
import { useEffect, useRef, useState } from 'react';
import { open, seal } from '../lib/vault.js';
import { toDay, fromDay, todayIso } from '../lib/predict.js';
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
  const [demo, setDemo] = useState(false); // ticked from the checkbox at the bottom, or by opening the address with ?demo=1
  const saving = useRef(Promise.resolve()); // saves run one after another, so quick taps never lose data

  useEffect(() => {
    setBox(localStorage.getItem('vault'));
    setDemo(new URLSearchParams(location.search).has('demo'));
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

  // Example data for recording a video. Dates are built from today, so "today" is always day 10 of the cycle.
  function loadDemo() {
    if (!confirm('Replace your tracker with example data? Use this only for a demo video.')) return;
    const t = toDay(todayIso());
    const s4 = t - 9, s3 = s4 - 28, s2 = s3 - 29, s1 = s2 - 28;
    const day = (s, n) => fromDay(s + n - 1);
    const log = (s, n, mood, pain = '') => ({ iso: day(s, n), mood, pain, medicine: '' });
    const logs = [
      log(s1, 25, 'Angry'), log(s2, 1, 'Tired', 'Medium (4-6), cramps'), log(s2, 2, 'Tired', 'Mild (1-3), back'),
      log(s2, 24, 'Angry', 'Mild (1-3)'), log(s3, 1, 'Tired', 'Medium (4-6), cramps'), log(s3, 23, 'Angry'),
      log(s4, 1, 'Tired', 'Medium (4-6), cramps'), log(s4, 7, 'Calm'), log(s4, 8, 'Calm'), log(s4, 10, 'Calm'),
    ].sort((a, b) => b.iso.localeCompare(a.iso));
    update({ ...session.data, periods: [s1, s2, s3, s4].map(fromDay), logs });
    setTab('Insights');
  }
  function clearTracker() {
    if (confirm('Remove all period dates and logs from this phone?')) { update({ ...session.data, periods: [], logs: [] }); setTab('Tracker'); }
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
      <p><label><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} style={{ width: 20, height: 20, padding: 0, margin: '0 8px 0 0', verticalAlign: 'middle' }} />Demo mode (for video)</label></p>
      {demo && <p><button onClick={loadDemo}>Load demo data</button><button onClick={clearTracker}>Clear tracker</button></p>}
      <button className="danger" onClick={wipe}>Delete My All Data</button>
    </main>
  );
}