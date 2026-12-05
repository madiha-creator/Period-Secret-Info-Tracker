import test from 'node:test';
import assert from 'node:assert/strict';
import { answerFromData } from '../lib/answers.js';

const F = { credit: 'test data', cycles: 100, women: 10, cycle: { median: 28, p10: 24, p25: 26, p75: 30, p90: 33, pctIn21to35: 90, pctOutside21to35: 10, pctOver35: 8, pctOver45: 1, withinSd: 3.1 },
  ovulationDay: { median: 15, p25: 13, p75: 17, n: 90 }, lutealLength: null };

test('dataset answers known topics', () => {
  assert.match(answerFromData('How long is a normal cycle?', F), /26 to 30 days/);
  assert.match(answerFromData('my period is late', F), /8% of cycles were longer than 35/);
  assert.match(answerFromData('when do I ovulate', F), /day 15/);
  assert.match(answerFromData('why is my period irregular', F), /10%/);
});
test('returns null so the AI can answer', () => {
  assert.equal(answerFromData('can I eat pickles on my period', F), null);
  assert.equal(answerFromData('what is luteal phase', F), null);   // no luteal numbers in this dataset
  assert.equal(answerFromData('how long is a normal cycle?', null), null);
});
