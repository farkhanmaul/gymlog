import { createWorkoutStore } from './workout-core.js?v=1';
import { normalizeGoals, goalEvidence } from './goals.js?v=evolt-linked1';
import { catalogFrom } from './exercise-browser.js?v=detail1';
import { muscleGroup } from './anatomy.js?v=workspace1';

const groupNames = {
  chest:'Chest', back:'Back', shoulders:'Shoulders', arms:'Arms & grip', core:'Core',
  quads:'Quads & adductors', posterior:'Glutes & hamstrings', calves:'Calves',
  neck:'Neck', cardio:'Cardio', other:'Other movements'
};
const states = {
  progress:'In progress', met:'Target met', unqualified:'Logged, not scored',
  unlogged:'Not yet logged', 'no-target':'No target'
};
const finite = Number.isFinite;
const number = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat('en-GB', { dateStyle:'medium', timeZone:'Asia/Jakarta' });
const key = str => str.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function trainingGroup(name) {
  const words = key(name);
  if (/\b(treadmill|elliptical|cycling|stair machine|rowing machine|running|swimming)\b/.test(words)) return 'cardio';
  if (/\bneck\b/.test(words)) return 'neck';
  if (/\b(hip adduct(?:ion|or)|adduction)\b/.test(words)) return 'quads';
  if (/\b(hip abduct(?:ion|or)|rdl)\b/.test(words)) return 'posterior';
  if (/\b(dips?|push ups?)\b/.test(words)) return 'chest';
  if (/\b(pull ups?|chin ups?|lat pullover|straight arm pulldown)\b/.test(words)) return 'back';
  if (/\b(curl ups?|sit ups?|leg raises?)\b/.test(words) && !/\blateral\b/.test(words)) return 'core';
  if (/\b(curls?|grip strength|carr(?:y|ies))\b/.test(words) && !/\b(?:leg|hamstring|nordic) curls?\b/.test(words)) return 'arms';
  return muscleGroup(words) ?? 'other';
}

export function buildTiles(snapshot, doc) {
  const store = createWorkoutStore(snapshot);
  const logged = new Set(store.data.sessions.flatMap(w => w.exercises.map(e => e.name)));
  const { entries } = catalogFrom(store.legacyWorkouts(), doc.goals);
  const present = new Set(entries.map(e => e.name));
  for (const name of logged) if (!present.has(name)) entries.push({ name, label:name, targets:[] });
  const tiles = entries.map(e => {
    // The dashboard catalog already supplies sourced targets; never score a target-only alias.
    const goal = e.targets[0];
    const evidence = goal && !goal.targetOnly ? goalEvidence(goal, store) : null;
    const fallback = store.series(e.name);
    const specific = goal?.source && store.series(e.name, goal);
    const reading = evidence?.best ?? evidence?.recorded ?? fallback.bestRecorded;
    const score = evidence?.best ? evidence.score.value : null;
    const state = score === 100 ? 'met' : finite(score) ? 'progress' :
      !goal ? 'no-target' : reading ? 'unqualified' : 'unlogged';
    return {
      ...e, goal, reading, score, state, group: trainingGroup(e.label), logged:logged.has(e.name),
      metric: (evidence?.best || evidence?.recorded) ? specific.metric : fallback.metric,
      scoreLabel: evidence?.score.label?.replace(' of target','')
    };
  });
  return { tiles, syncedAt:store.data.syncedAt, loggedCount:logged.size };
}

const el = (tag, label, cls) => {
  const item = document.createElement(tag);
  if (label) item.textContent = label;
  if (cls) item.className = cls;
  return item;
};
const format = (n, unit) => number.format(n) + (unit ? ' ' + unit : '');

function resultText(row) {
  const r = row.reading;
  if (!r) return '—';
  if (row.metric === 'durationSeconds') {
    const min = Math.floor(r.value / 60), sec = r.value % 60;
    return [min ? format(min,'min') : '',sec || !min ? format(sec,'s') : ''].filter(Boolean).join(' ');
  }
  if (row.metric === 'distanceMeters')
    return format(r.value,'m') + (finite(r.kg) && r.kg > 0 ? ' @ '+format(r.kg,'kg') : '');
  if (row.metric === 'reps') return format(r.value,'reps');
  return format(r.value,row.metric === 'assistance' ? 'kg assist' : 'kg') +
    (r.reps ? ' × '+format(r.reps,'reps') : '');
}

function renderTile(row) {
  const tile = el('li',null,'tile');
  tile.dataset.state = row.state;
  if (finite(row.score)) tile.style.setProperty('--fill-width',row.score+'%');
  const head = el('div',null,'tile-head');
  const label = row.state === 'met' ? 'Met · 100%' : row.state === 'progress' ? row.scoreLabel :
    row.state === 'unqualified' ? 'Not scored' : row.state === 'unlogged' ? (row.logged ? 'No usable set' : 'Not logged') : states[row.state];
  head.append(el('h3',row.label),el('span',label,'score'));
  const result = el('div',null,'result');
  const goal = row.goal;
  const target = goal?.targetText || (goal ?
    (goal.direction === 'decrease' ? (goal.strict ? '< ' : '≤ ') : '≥ ') + format(goal.target,goal.unit) : '');
  const protocol = goal?.targetOnly && goal.notes === 'Count only reps in a two-minute test.' ? ' in 2 min' : '';
  result.append(el('strong',resultText(row)),el('span',goal ? 'Target: '+target+protocol : 'No target set'));
  tile.append(head,result);
  return tile;
}

async function mount() {
  const fetchAsset = async path => {
    const response = await fetch(new URL(path,import.meta.url),{credentials:'omit',cache:'no-cache'});
    if (!response.ok) throw Error('Data source unavailable');
    return response;
  };
  // Read the same already-published snapshot without running the dashboard
  // or embedding a second copy of anyone's workouts in the preview.
  const [html,goals] = await Promise.all([
    fetchAsset('./index.html').then(r=>r.text()),
    fetchAsset('./published-goals.json?v=prime').then(r=>r.json())
  ]);
  const published = new DOMParser().parseFromString(html,'text/html').getElementById('hevy-data');
  if (!published) throw Error('Workout snapshot missing');
  const { tiles,syncedAt,loggedCount } = buildTiles(JSON.parse(published.textContent),normalizeGoals(goals));
  const search = document.getElementById('search'), group = document.getElementById('group'),
    state = document.getElementById('status-filter'), sort = document.getElementById('sort'),
    grid = document.getElementById('grid'), count = document.getElementById('count');
  if (finite(Date.parse(syncedAt))) document.getElementById('snapshot').textContent = 'Hevy snapshot · '+date.format(Date.parse(syncedAt));
  for (const [id,label] of Object.entries(groupNames)) {
    const total = tiles.filter(t=>t.group===id).length;
    if (total) group.add(new Option(label+' ('+total+')',id));
  }
  function redraw() {
    const words = key(search.value).split(' ').filter(Boolean);
    const selected = tiles.filter(t=>(!group.value || group.value===t.group) &&
      (!state.value || state.value===t.state) && words.every(w=>key(t.label).includes(w)));
    selected.sort((a,b)=>{
      if (sort.value !== 'name') {
        if (finite(a.score) !== finite(b.score)) return finite(a.score) ? -1 : 1;
        if (finite(a.score) && a.score!==b.score) return sort.value==='closest' ? b.score-a.score : a.score-b.score;
      }
      return a.label.localeCompare(b.label);
    });
    count.textContent = selected.length === tiles.length ?
      tiles.length+' exercises · '+loggedCount+' logged · '+(tiles.length-loggedCount)+' target only' :
      selected.length+' of '+tiles.length+' exercises';
    const sections = document.createDocumentFragment();
    for (const [id,label] of Object.entries(groupNames)) {
      const matches = selected.filter(t=>t.group===id);
      if (!matches.length) continue;
      const section = el('section');
      const heading = el('div',null,'group-head'), title = el('h2',label);
      title.id = 'training-'+id; section.setAttribute('aria-labelledby',title.id);
      heading.append(title,el('span',String(matches.length)));
      const list = el('ul',null,'tiles');
      list.append(...matches.map(renderTile)); section.append(heading,list); sections.append(section);
    }
    if (!selected.length) sections.append(el('p','No exercises match these filters.','empty'));
    grid.replaceChildren(sections);
  }
  search.addEventListener('input',redraw);
  for (const control of [group,state,sort]) control.addEventListener('change',redraw);
  redraw();
}

if (typeof document !== 'undefined') mount().catch(error=>{
  document.getElementById('count').textContent = 'Exercise data could not load. Refresh to try again.';
  console.error(error);
});
