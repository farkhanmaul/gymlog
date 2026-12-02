import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const code=readFileSync(new URL('../pages/goals.js',import.meta.url),'utf8');
const {goalProgress,bestGoalMeasurement,normalizeGoals}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
test('reports baseline progress separately from proportion of target',()=>{
 const g={direction:'increase',target:20};
 assert.equal(goalProgress(g,12).value,null);
 assert.equal(goalProgress({...g,baseline:10},15).value,50);
 assert.match(goalProgress({...g,proportionToTarget:true},12).label,/60% of target/);
 assert.equal(goalProgress({...g,proportionToTarget:true},12).value,60);
});
test('does not treat equality as meeting a strict threshold',()=>{
 const g={direction:'decrease',target:80,strict:true,baseline:100};
 assert.notEqual(goalProgress(g,80).value,100);
 assert.equal(goalProgress(g,79.9).value,100);
});
test('only qualifies exact exercise names and non-warmup sets meeting the rep count',()=>{
 const source={exercise:'Sample Press',metric:'load',repsAtLeast:8};
 const workouts=[{date:'2026-01-01T00:00:00Z',ex:[
  {name:'Sample Press',s:[[50,6,'normal'],[40,8,'normal'],[90,8,'warmup']]},
  {name:'Sample Press (Alternative)',s:[[65,10,'normal']]}]}];
 assert.equal(bestGoalMeasurement(workouts,source)?.value,40);
});
test('imports a large categorized profile without measurements',()=>{
 const goals=Array.from({length:201},(_,i)=>({id:'Goal-'+i,label:'Goal '+i,category:'Category '+i%22,direction:'increase',target:50}));
 assert.equal(normalizeGoals({version:1,goals}).goals.length,201);
 assert.equal(goalProgress(goals[0],undefined).value,null);
});
