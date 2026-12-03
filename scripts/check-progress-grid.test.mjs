import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read = name => readFileSync(new URL('../pages/' + name,import.meta.url),'utf8');
const moduleUrl = code => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
const core = moduleUrl(read('workout-core.js'));
const goals = moduleUrl(read('goals.js').replace('./workout-core.js?v=1', core));
const {normalizeGoals} = await import(goals);
const {buildTiles,paginateGroups} = await import(moduleUrl(read('progress-grid.js')
  .replace('./workout-core.js?v=1', core)
  .replace('./goals.js?v=evolt-linked1', goals)
  .replace('./exercise-browser.js?v=detail1', moduleUrl(read('exercise-browser.js')))
  .replace('./anatomy.js?v=workspace1', moduleUrl(read('anatomy.js')))));

test('grid contains exactly one tile for every logged exercise; target-only tiles get no made-up data',()=>{
  const html = read('index.html');
  const snapshot = JSON.parse(html.match(/<script type="application\/json" id="hevy-data">(.*?)<\/script>/s)[1]);
  const {tiles,loggedCount} = buildTiles(snapshot,normalizeGoals(JSON.parse(read('published-goals.json'))));
  const logged = new Set(snapshot.workouts.flatMap(w=>w.ex.map(e=>e.name)));
  assert.equal(loggedCount,logged.size);
  assert.deepEqual(new Set(tiles.filter(t=>t.logged).map(t=>t.name)),logged);
  assert.equal(tiles.length,new Set(tiles.map(t=>t.name)).size);
  assert.ok(tiles.some(t=>!t.logged));
  for (const tile of tiles.filter(t=>!t.logged)) {
    assert.equal(tile.score,null);
    assert.equal(tile.state,'unlogged');
  }
  const hip = tiles.find(t=>t.name==='Hip Abduction (Machine)');
  assert.deepEqual([hip.reading.value,hip.reading.reps,hip.score,hip.state,hip.group],
    [36,12,null,'unqualified','posterior']);
});

test('fills halfway from a qualifying set, fully at the target, and not from a warm-up',()=>{
  const ex = [
    {name:'Half press',s:[[10,8,'normal'],[20,6,'normal'],[30,8,'warmup']]},
    {name:'Met press',s:[[20,8,'normal']]},
    {name:'Warm-up only',s:[[20,8,'warmup']]}
  ];
  const goals = ex.map(e=>({id:e.name,label:e.name,direction:'increase',target:20,unit:'kg',
    source:{exercise:e.name,metric:'load',repsAtLeast:8}}));
  const {tiles} = buildTiles({workouts:[{date:'2026-01-01',title:'Test',min:1,ex}]},normalizeGoals({version:1,goals}));
  assert.deepEqual(tiles.map(t=>[t.score,t.state,t.reading?.value]),
    [[50,'progress',10],[100,'met',20],[null,'unlogged',undefined]]);
});

test('screen pages preserve grouping and order without losing or duplicating an exercise',()=>{
  const groups = [
    {id:'chest',matches:[1,2,3,4,5,6,7]},
    {id:'back',matches:[8,9,10,11,12,13,14,15,16]}
  ];
  const pages = paginateGroups(groups,3,176,{heading:22,tile:66,gap:5});
  assert.deepEqual(pages.map(p=>p.flatMap(g=>g.matches)),[
    [1,2,3,4,5,6],[7,8,9,10],[11,12,13,14,15,16]
  ]);
  assert.deepEqual(pages.flat().map(g=>[g.id,g.continued]),[
    ['chest',false],['chest',true],['back',false],['back',true]
  ]);
  assert.deepEqual(paginateGroups([],2,170,{heading:22,tile:66,gap:5}),[[]]);
});
