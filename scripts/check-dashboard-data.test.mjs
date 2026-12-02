import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../pages/app.js', import.meta.url), 'utf8');
const { workoutsInPeriod, isWorkingWeight } = vm.runInNewContext(
  source + '\n({ workoutsInPeriod, isWorkingWeight });'
);

test('30 calendar days include both Jakarta boundaries, not the latest workout date', () => {
  const now = Date.parse('2026-12-01T17:15:00Z'); // December 2 in Jakarta.
  const workouts = [
    { date: '2026-11-02T16:59:59Z' }, // November 2, excluded.
    { date: '2026-11-02T17:00:00Z' }, // November 3, included.
    { date: '2026-11-26T23:59:00+07:00' },
    { date: '2026-12-02T16:59:59Z' }, // December 2, included.
    { date: '2026-12-02T17:00:00Z' }, // December 3, excluded.
  ];
  assert.deepEqual(workoutsInPeriod(workouts, '30', now), workouts.slice(1,4));
  assert.deepEqual(workoutsInPeriod(workouts.slice(0,3), '30', now), workouts.slice(1,3));
  assert.equal(workoutsInPeriod(workouts, 'all', now), workouts);
});

test('90 calendar days include September 4 and omit September 3', () => {
  const now = Date.parse('2026-12-02T00:15:00+07:00');
  const workouts = [
    { date: '2026-09-03T23:59:59+07:00' },
    { date: '2026-09-04T00:00:00+07:00' },
  ];
  assert.deepEqual(workoutsInPeriod(workouts, '90', now), workouts.slice(1));
});

test('working weights include logged zero and exclude missing weights and warm-up sets', () => {
  assert.equal(isWorkingWeight([0, 8, 'normal']), true);
  assert.equal(isWorkingWeight([13.75, 6, 'dropset']), true);
  assert.equal(isWorkingWeight([47.6, 8, 'warmup']), false);
  assert.equal(isWorkingWeight([null, 8, 'normal']), false);
  assert.equal(isWorkingWeight([NaN, 8, 'normal']), false);
});
