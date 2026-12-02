import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
const core=readFileSync(new URL('../pages/workout-core.js',import.meta.url));
const code=readFileSync(new URL('../pages/goals.js',import.meta.url),'utf8').replace('./workout-core.js?v=1','data:text/javascript;base64,'+core.toString('base64'));
const {goalProgress,bestGoalMeasurement,normalizeGoals,summarizeGoalProgress,goalSetQualifies,latestScanCondition,normalizeCondition,scanGoalReading,goalEvidence}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
test('scores measured increasing, decreasing, range, and milestone goals without a baseline',()=>{
 assert.equal(goalProgress({direction:'increase',target:20},12).value,60);
 assert.equal(goalProgress({direction:'increase',target:20},21).value,100);
 assert.equal(goalProgress({direction:'decrease',target:20},25).value,80);
 assert.equal(goalProgress({direction:'range',min:80,max:84},72).value,90);
 assert.equal(goalProgress({direction:'range',min:80,max:84},105).value,80);
 assert.equal(goalProgress({direction:'range',min:80,max:84},80).value,100);
 assert.equal(goalProgress({direction:'milestone',completed:true}).value,100);
 assert.equal(goalProgress({direction:'milestone',completed:false}).value,0);
 assert.equal(goalProgress({direction:'milestone'}).value,null);
});
test('scores only recorded results including zero and does not round unmet goals up to 100',()=>{
 const score=goalProgress({direction:'decrease',target:80,strict:true},80);
 assert.equal(score.label,'99.9% of target');
 assert.equal(goalProgress({direction:'increase',target:20},undefined).value,null);
 assert.deepEqual(summarizeGoalProgress([{value:null},{value:80},{value:0}]),{count:2,value:40});
 assert.deepEqual(summarizeGoalProgress([{value:null}]),{count:0,value:null});
});
test('takes reps from the same best non-warm-up set, not another set',()=>{
 const source={exercise:'Sample Press',metric:'load',repsAtLeast:8};
 const workouts=[{date:'2026-01-01T00:00:00Z',title:'Test session',min:1,ex:[
  {name:'Sample Press',s:[[50,6,'normal'],[40,8,'normal'],[40,9,'normal'],[30,16,'normal'],[90,8,'warmup']]},
  {name:'Sample Press (Alternative)',s:[[65,10,'normal']]}]}];
 assert.deepEqual(bestGoalMeasurement(workouts,source),{value:40,reps:9,date:workouts[0].date});
});
test('scores the published profile from its corresponding public snapshot',()=>{
 const docs=normalizeGoals(JSON.parse(readFileSync(new URL('../pages/published-goals.json',import.meta.url),'utf8')));
 const html=readFileSync(new URL('../pages/index.html',import.meta.url),'utf8');
 const {workouts}=JSON.parse(html.match(/<script type="application\/json" id="hevy-data">(.*?)<\/script>/s)[1]);
 const scores=docs.goals.map(g=>goalProgress(g,g.current??bestGoalMeasurement(workouts,g.source)?.value));
 const summary=summarizeGoalProgress(scores);
 assert.ok(docs.goals.length>0);
 assert.equal(summary.count,scores.filter(s=>Number.isFinite(s.value)).length);
 assert.ok(summary.value>0&&summary.value<100);
 console.log('Overall '+summary.value.toFixed(1)+'% ('+summary.count+' of '+scores.length+' scored)');
});

test('distance and duration are measured, and carries require their recorded load',()=>{
 const sample=[{date:'2026-01-01',title:'Test session',min:1,ex:[{name:'Walk',s:[[20,null,'normal',null,40],[10,null,'normal',null,90],[20,null,'warmup',null,90]]},{name:'Bike',s:[[null,null,'normal',2400,10000]]}]}];
 assert.equal(bestGoalMeasurement(sample,{exercise:'Walk',metric:'distanceMeters',loadKg:20}).value,40);
 assert.equal(bestGoalMeasurement(sample,{exercise:'Bike',metric:'durationSeconds'}).value,2400);
 assert.ok(goalSetQualifies([null,12,'normal'],{exercise:'Push Up',metric:'reps',loadKg:0}));
 assert.equal(goalSetQualifies([null,12,'normal'],{exercise:'Pull Up (Assisted)',metric:'assistance',loadKg:0}),false);
});

test('links the newest scan to exact Goals only and avoids scoring the same body fat reading twice',()=>{
 const doc=normalizeGoals(JSON.parse(readFileSync(new URL('../pages/published-goals.json',import.meta.url),'utf8')));
 const history=JSON.parse(readFileSync(new URL('../pages/body-scans.json',import.meta.url),'utf8'));
 history.scans.reverse(); // Order of files is not assumed.
 const latest=latestScanCondition(history);
 const fallback=normalizeCondition(JSON.parse(readFileSync(new URL('../pages/current-condition.json',import.meta.url),'utf8')));
 const store={series:()=>null};
 const all=doc.goals.map(g=>goalEvidence(g,store,latest));
 const linked=all.filter(e=>e.scan);
 assert.equal(linked.length,8);
 assert.equal(linked.filter(e=>e.kind==='scored').length,7);
 const latestRaw=[...history.scans].sort((a,b)=>b.date.localeCompare(a.date))[0];
 const read=(label)=>latestRaw.values[history.metrics.findIndex(metric=>metric.label===label)];
 assert.deepEqual(linked.map(e=>e.current),['Total body weight','Body fat','Lean body mass','Skeletal muscle mass',
   'Total fat mass','Visceral fat area','Waist-to-hip ratio','Body fat'].map(read));
 if(latest.date===fallback.date)for(const entry of linked)assert.equal(scanGoalReading(entry.g,fallback)?.value,entry.current);
 for(const label of ['FFMI','Waist','Waist-to-height ratio','Weighted dip']){
   const entry=all.find(e=>e.g.label===label);
   assert.equal(entry.scan,null,label);
   assert.equal(entry.kind,'missing',label);
 }
 const maintenance=all.find(e=>e.g.label==='Body fat maintenance');
 assert.equal(maintenance.current,read('Body fat'));
 assert.equal(maintenance.score.value,null);
});
