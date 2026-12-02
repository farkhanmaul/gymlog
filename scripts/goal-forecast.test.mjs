import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../pages/goal-forecast.js',import.meta.url),'utf8');
const {estimateGoalSessions}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const day=86400000;
const end=new Date('2026-11-27T05:00:00Z').getTime();
const points=(scores,{step=7,daysAgo=0}={})=>scores.map((value,i)=>({
  value,date:new Date(end-(daysAgo+(scores.length-1-i)*step)*day).toISOString()
}));
const goal={target:58,direction:'increase',asOf:'2026-12-02'};
test('predicts a broad band in exposures for sustained comparable progress',()=>{
  const set=points([40,42,44,46,48,50,52]);
  assert.deepEqual(estimateGoalSessions(set,goal),{lower:3,upper:4});
  assert.deepEqual(estimateGoalSessions(points([65,63,61,59,57,55,53]),{...goal,target:47,direction:'decrease'}),{lower:3,upper:4});
});
test('suppresses completed goals, plateaus, declines and a dip below old PR',()=>{
  assert.equal(estimateGoalSessions(points([40,42,44,46,48,50,52]),{...goal,target:52}),null);
  assert.equal(estimateGoalSessions(points([40,42,44,46,48,48,48]),goal),null);
  assert.equal(estimateGoalSessions(points([40,42,44,46,48,52,50]),goal),null);
  const old=points([55],{daysAgo:140});
  assert.equal(estimateGoalSessions([...old,...points([40,42,44,46,48,50,52])],goal),null);
});
test('suppresses short, stale, noisy, mixed or distant projections',()=>{
  assert.equal(estimateGoalSessions(points([40,42,44,46,48]),goal),null);
  assert.equal(estimateGoalSessions(points([40,42,44,46,48,50,52],{step:1}),goal),null);
  assert.equal(estimateGoalSessions(points([40,42,44,46,48,50,52],{daysAgo:45}),goal),null);
  assert.equal(estimateGoalSessions(points([40,47,41,49,44,50,52]),goal),null);
  const mix=points([40,42,44,46,48,50,52]);
  mix[0].setup='different machine';
  assert.equal(estimateGoalSessions(mix,goal),null);
  assert.equal(estimateGoalSessions(points([40,42,44,46,48,50,52]),{...goal,target:80}),null);
});
