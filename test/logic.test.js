import test from 'node:test';
import assert from 'node:assert/strict';
import { check } from '../lib/symptoms.js';
import { hasContactInfo, isUrgent } from '../lib/safety.js';
import { open, seal } from '../lib/vault.js';

test('symptom levels', () => {
  assert.equal(check({}).level, 'empty');
  assert.equal(check({ late: 'under7' }).level, 'ok');
  assert.equal(check({ late: 'over7' }).level, 'ask');
  assert.equal(check({ bleeding: 'veryheavy' }).level, 'urgent');
  assert.equal(check({ warning: ['faint'] }).level, 'urgent');
});
test('safety filters', () => {
  assert.ok(hasContactInfo('call 0300 1234567'));
  assert.ok(hasContactInfo('my insta is abc'));
  assert.ok(!hasContactInfo('my first period came at school'));
  assert.ok(isUrgent('I fainted today'));
});
test('vault opens only with the right PIN', async () => {
  const box = await seal('123456', { periods: ['2026-11-01'] });
  assert.deepEqual(await open('123456', box), { periods: ['2026-11-01'] });
  assert.equal(await open('000000', box), null);
  assert.ok(!box.includes('2026-11-01'));
});
