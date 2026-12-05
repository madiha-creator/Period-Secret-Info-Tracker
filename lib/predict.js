// All predictions run on the phone. Nothing here is sent to a server.
// Rules match data-science/train.py, which picked the numbers in model.js.
import model from './model.js';

const DAY = 86400000;
export const toDay = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY; };
export const fromDay = (n) => new Date(n * DAY).toISOString().slice(0, 10);
export const todayIso = () => new Date().toLocaleDateString('en-CA');

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a) => (a.length < 2 ? 0 : Math.sqrt(a.reduce((s, x) => s + (x - mean(a)) ** 2, 0) / (a.length - 1)));

export function cycleLengths(periods) {
  const days = [...new Set(periods)].sort().map(toDay);
  return days.slice(1).map((d, i) => d - days[i]).filter((x) => x >= 15 && x <= 90);
}

export function predictNext(periods, today = todayIso(), m = model) {
  const sorted = [...new Set(periods)].sort();
  if (!sorted.length) return null;
  const lengths = cycleLengths(sorted).slice(-m.window);
  const n = lengths.length;
  const est = (n * (n ? mean(lengths) : 0) + m.shrinkK * m.priorMean) / (n + m.shrinkK);
  const spread = Math.max(2, Math.round(1.5 * Math.sqrt((n * sd(lengths) ** 2 + m.shrinkK * m.withinSd ** 2) / (n + m.shrinkK))));
  const center = toDay(sorted.at(-1)) + Math.round(est);
  const now = toDay(today);
  return {
    n, from: fromDay(center - spread), to: fromDay(center + spread), center: fromDay(center),
    daysUntil: center - now, overdue: now - (center + spread),
    irregular: lengths.some((x) => x < 21 || x > 45),
  };
}

const BUCKETS = [{ label: 'Days 1-5 (period)', max: 5 }, { label: 'Days 6-13', max: 13 }, { label: 'Days 14-21', max: 21 }, { label: 'Day 22 onward', max: 999 }];
const bucketOf = (day) => BUCKETS.findIndex((b) => day <= b.max);

// Your own mood logs grouped by the day of your cycle. Needs at least 3 logs per group.
export function moodPattern(periods, logs, today = todayIso()) {
  const starts = [...new Set(periods)].sort().map(toDay);
  const dayOf = (iso) => {
    const d = toDay(iso); const s = [...starts].reverse().find((x) => x <= d);
    return s === undefined || d - s > 60 ? null : d - s + 1;
  };
  const counts = BUCKETS.map(() => ({}));
  for (const l of logs) {
    if (!l.mood || !l.iso) continue;
    const day = dayOf(l.iso);
    if (day) counts[bucketOf(day)][l.mood] = (counts[bucketOf(day)][l.mood] || 0) + 1;
  }
  const rows = BUCKETS.map((b, i) => {
    const total = Object.values(counts[i]).reduce((s, x) => s + x, 0);
    const [top, c] = Object.entries(counts[i]).sort((x, y) => y[1] - x[1])[0] || [];
    return { label: b.label, total, top: total >= 3 ? top : null, share: total >= 3 ? Math.round((c / total) * 100) : 0 };
  });
  const day = dayOf(today);
  return { cycleDay: day, now: day ? rows[bucketOf(day)] : null, rows };
}
