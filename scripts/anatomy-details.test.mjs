import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const source=readFileSync(new URL('../pages/anatomy.js', import.meta.url));
const {muscleDetailsFor,muscleRole}=await import('data:text/javascript;base64,'+source.toString('base64'));
test('muscle groups have disjoint details, independent of front or rear orientation',()=>{
  assert.deepEqual(muscleDetailsFor('back'),['lats','mid-traps','upper-traps','lower-traps','erectors']);
  assert.deepEqual(muscleDetailsFor('posterior'),['glute-max','hip-abductors','hamstrings']);
  assert.deepEqual(muscleDetailsFor('shoulders'),['rear-delts']);
  assert.deepEqual(muscleDetailsFor('chest'),[]);
});
test('posterior subgroups select the corresponding lifts; distinct groups cross-list only when appropriate',()=>{
  assert.equal(muscleRole('Hip Thrust (Barbell)','glute-max'),'primary');
  assert.equal(muscleRole('Hip Thrust (Barbell)','back'),null);
  assert.equal(muscleRole('Seated Leg Curl (Machine)','hamstrings'),'primary');
  assert.equal(muscleRole('Hip Abduction (Machine)','hip-abductors'),'primary');
  assert.equal(muscleRole('Lat Pulldown (Cable)','posterior'),null);
  assert.equal(muscleRole('Romanian Deadlift (Barbell)','hamstrings'),'primary');
  assert.equal(muscleRole('Romanian Deadlift (Barbell)','erectors'),'secondary');
});
