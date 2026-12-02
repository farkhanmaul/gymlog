import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
const code=readFileSync(new URL('../pages/exercise-browser.js',import.meta.url),'utf8');
const {catalogFrom,filterCatalog}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const workouts=[{date:'2026-02-01',ex:[{name:'Press (Machine)',s:[[24,8,'normal']]},{name:'Press (Smith Machine)',s:[[50,8,'normal']]},{name:'Curl',s:[[12,10,'normal']]}]}];
const goals=[
 {id:'machine',label:'Machine press',category:'Machine strength',unit:'kg',direction:'increase',target:45,source:{exercise:'Press (Machine)',metric:'load',repsAtLeast:8}},
 {id:'exact',label:'Press (Smith Machine)',category:'Barbell & free weights',unit:'kg',direction:'increase',target:80},
 {id:'curl',label:'Curl',unit:'kg',direction:'increase',target:15,source:{exercise:'Curl',metric:'load'}},
 {id:'duration',label:'Hold',unit:'s',direction:'increase',target:30,source:{exercise:'Plank',metric:'durationSeconds'}}
];
const progress=g=>g.id==='machine'?40:g.id==='curl'?80:null;
const {entries,linked}=catalogFrom(workouts,goals,progress);
test('does not match targets to unverified equipment and links measured duration separately',()=>{
 assert.deepEqual([...linked],['machine','exact','curl','duration']);
 assert.equal(entries.find(x=>x.name==='Press (Smith Machine)').targets.length,0);
 assert.equal(entries.find(x=>x.name==='Press (Smith Machine) (target only)').didLog,false);
});
test('filters on each keystroke and sorts by measured attainment only',()=>{
 assert.deepEqual(filterCatalog(entries,{query:'press',goal:'with',data:'without'}).map(e=>e.name),['Press (Smith Machine) (target only)']);
 assert.deepEqual(filterCatalog(entries,{goal:'with',sort:'closest'}).map(e=>e.name),['Curl','Press (Machine)','Plank','Press (Smith Machine) (target only)']);
 assert.deepEqual(filterCatalog(entries,{goal:'with',sort:'furthest'}).map(e=>e.name),['Press (Machine)','Curl','Plank','Press (Smith Machine) (target only)']);
});
