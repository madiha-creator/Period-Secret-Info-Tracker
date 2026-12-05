import test from 'node:test';
import assert from 'node:assert/strict';
import { cycleLengths, predictNext, moodPattern } from '../lib/predict.js';

const M = { priorMean: 29, withinSd: 3, shrinkK: 1, window: 6 };

test('cycle lengths ignore gaps that look like missed logging', () => {
  assert.deepEqual(cycleLengths(['2026-01-01', '2026-01-29', '2026-03-01', '2026-09-01']), [28, 31]);
});
test('prediction blends own average with the population prior', () => {
  const p = predictNext(['2026-01-01', '2026-01-29', '2026-02-27'], '2026-03-01', M); // lengths 28, 29
  assert.equal(p.n, 2);
  assert.equal(p.center, '2026-03-28');            // (2*28.5 + 29) / 3 = 28.67 -> 29 days after Feb 27
  assert.equal(p.daysUntil, 27);
  assert.equal(p.irregular, false);
});
test('one date only uses the prior; no dates gives nothing', () => {
  assert.equal(predictNext(['2026-01-01'], '2026-01-10', M).center, '2026-01-30');
  assert.equal(predictNext([], '2026-01-10', M), null);
});
test('overdue and irregular are flagged', () => {
  const p = predictNext(['2026-01-01', '2026-02-20'], '2026-04-30', M);
  assert.ok(p.irregular && p.overdue > 0);
});
test('mood pattern needs 3 logs per part of the cycle', () => {
  const periods = ['2026-01-01', '2026-01-29'];
  const logs = ['2026-01-02', '2026-01-03', '2026-01-04'].map((iso) => ({ iso, mood: 'Tired' })).concat([{ iso: '2026-01-10', mood: 'Happy' }]);
  const m = moodPattern(periods, logs, '2026-01-30');
  assert.equal(m.rows[0].top, 'Tired');
  assert.equal(m.rows[1].top, null);
  assert.equal(m.cycleDay, 2);
});
