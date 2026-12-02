import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
const load=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const src=load('../pages/workout-core.js');
const {createWorkoutStore}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));

test('versioned JSON preserves zero, null and same-set reps; goal rules do not change measured line',()=>{
  const name='Test lift';
  const store=createWorkoutStore({version:1,sessions:[{date:'2026-01-01T12:00:00+07:00',title:'Fixture',durationMinutes:10,
    exercises:[{name,sets:[{kg:25,reps:8,type:'normal'},{kg:0,reps:12,type:'normal'},
      {kg:null,reps:15,type:'normal'},{kg:35,reps:10,type:'warmup'}]}]}]});
  const withGoal=store.series(name,{source:{exercise:name,metric:'load',repsAtLeast:12},target:30});
  assert.equal(withGoal.bestRecorded.value,25);
  assert.equal(withGoal.bestRecorded.reps,8);
  assert.equal(withGoal.bestQualifying.value,0);
  assert.equal(withGoal.bestQualifying.reps,12);
  assert.equal(withGoal.points[0].recordedQualifies,false);
  assert.equal(withGoal.points[0].value,store.series(name).points[0].value);
  assert.equal(store.data.sessions[0].exercises[0].sets[2].kg,null);
  assert.throws(()=>createWorkoutStore({...store.data,version:2}),/version 1/);
});
test('chooses appropriate units and never trades a carry distance across required loads',()=>{
  const sets=[[20,null,'normal',null,30],[10,null,'normal',null,75]];
  const store=createWorkoutStore({workouts:[{date:'2026-01-01',title:'Fixture',min:5,ex:[
    {name:'Walk',s:sets},{name:'Bike',s:[[null,null,'normal',1800,10000]]},
    {name:'Pull Up (Assisted)',s:[[20,10,'normal'],[13.6,8,'normal']]},
    {name:'Push Up',s:[[null,20,'normal']]}
  ]}]});
  assert.equal(store.series('Bike').metric,'durationSeconds');
  assert.equal(store.series('Push Up').metric,'reps');
  assert.equal(store.series('Pull Up (Assisted)').bestRecorded.value,13.6);
  const walk=store.series('Walk',{source:{exercise:'Walk',metric:'distanceMeters',loadKg:20},target:40});
  assert.equal(walk.bestRecorded.value,75);
  assert.equal(walk.bestQualifying.value,30);
  assert.equal(walk.bestRecorded.recordedQualifies,false);
});
const html=load('../pages/index.html');
const snap=JSON.parse(html.match(/<script type="application\/json" id="hevy-data">(.*?)<\/script>/s)[1]);
const goals=JSON.parse(load('../pages/published-goals.json')).goals;
const publicStore=createWorkoutStore(snap);
test('every logged exercise has a valid series and each exact goal has matching metric data',()=>{
  assert.ok(publicStore.names.length>=115);
  for(const name of publicStore.names){
    const series=publicStore.series(name);
    assert.ok(series.points.length,name);
    for(const goal of goals.filter(g=>g.source?.exercise===name)){
      assert.ok(publicStore.series(name,goal).points.length,goal.id);
    }
  }
});
test('Hip Abduction plots recorded weight even with no 15-rep qualifying set',()=>{
  const name='Hip Abduction (Machine)';
  const goal=goals.find(g=>g.source?.exercise===name);
  const series=publicStore.series(name,goal);
  assert.ok(series.points.length>=9);
  assert.equal(series.bestRecorded.value,36);
  assert.equal(series.bestRecorded.reps,12);
  assert.equal(series.latestRecorded.value,29);
  assert.equal(series.latestRecorded.reps,10);
  assert.equal(series.bestQualifying,null);
  assert.ok(series.points.every(p=>p.unqualified));
  assert.equal(goal.target,45);
  assert.equal(goal.source.repsAtLeast,15);
});
