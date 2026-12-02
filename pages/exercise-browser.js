const fields={load:0,assistance:0,reps:1,durationSeconds:3,distanceMeters:4};
const chartCategories=new Set(['Barbell & free weights','Machine strength','Bodyweight performance']);
const searchable=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

export function catalogFrom(workouts,goals=[],getProgress=()=>null){
  const entries=new Map();
  const linked=new Set();
  function ensure(name,label=name){
    if(!entries.has(name)) entries.set(name,{name,label,didLog:false,last:'',targets:[],score:null});
    return entries.get(name);
  }
  for(const w of workouts) for(const e of w.ex??[]){
    if(!e.s?.some(s=>s[2]!=='warmup'&&(Number.isFinite(s[0])||[s[1],s[3],s[4]].some(v=>Number.isFinite(v)&&v>0)))) continue;
    const entry=ensure(e.name);
    entry.didLog=true;if((w.date??'')>entry.last) entry.last=w.date;
  }
  for(const g of goals){
    if(!Number.isFinite(g.target)||!['increase','decrease'].includes(g.direction))continue;
    let match=g.source?.exercise&&Object.hasOwn(fields,g.source.metric);
    if(!match&&(!chartCategories.has(g.category)||g.source||!['kg','rep','reps'].includes(g.unit)))continue;
    // Assumed aliases must not qualify logged sets from another variant.
    const name=match?g.source.exercise:g.label+' (target only)';
    const goal=match?g:{...g,source:{exercise:name,metric:g.unit==='kg'?'load':'reps'},targetOnly:true};
    const entry=ensure(name,match?name:g.label);
    entry.targets.push(goal);linked.add(g.id);
    const score=match?getProgress(goal):null;
    if(Number.isFinite(score)) entry.score=entry.score===null?score:Math.max(entry.score,score);
  }
  return {entries:[...entries.values()],linked};
}

export function filterCatalog(entries,{query='',goal='',data='',sort='recent'}={}){
  const terms=searchable(query).split(' ').filter(Boolean);
  return entries.filter(e=>{
    const text=searchable([e.name,e.label,...e.targets.map(g=>g.label)].join(' '));
    return terms.every(t=>text.includes(t))&&
      (!goal||(goal==='with')===Boolean(e.targets.length))&&(!data||(data==='with')===Boolean(e.didLog));
  }).sort((a,b)=>{
    if(['closest','furthest'].includes(sort)){
      const x=Number.isFinite(a.score),y=Number.isFinite(b.score);
      if(x!==y)return x?-1:1;
      if(x&&y&&a.score!==b.score)return sort==='closest'?b.score-a.score:a.score-b.score;
    }
    if(sort==='recent'&&a.last!==b.last)return b.last.localeCompare(a.last);
    return a.label.localeCompare(b.label);
  });
}

export function mountExerciseFinder({root,onSelect}){
  const style=document.createElement('link');
  style.rel='stylesheet'; style.href=new URL('./exercise-browser.css',import.meta.url);
  document.head.append(style);
  root.classList.add('exercise-finder');
  root.innerHTML=`<div class="finder-head"><label>Find an exercise<input type="search" placeholder="e.g. lat pulldown" autocomplete="off"></label><label>Sort<select aria-label="Sort"><option value="recent">Recently trained</option><option value="closest">Closest to goal</option><option value="furthest">Furthest from goal</option><option value="az">Name A–Z</option></select></label></div><div class="finder-filters"><label>Target<select aria-label="Target"><option value="">Any target status</option><option value="with">Has goal</option><option value="without">No goal</option></select></label><label>Workout data<select aria-label="Workout data"><option value="">Any data status</option><option value="with">Has data</option><option value="without">No data</option></select></label></div><p class="finder-count" aria-live="polite"></p><ul class="finder-list" aria-label="Matching exercises"></ul><p class="finder-selected"></p>`;
  const search=root.querySelector('input');
  const [sort,goal,data]=root.querySelectorAll('select');
  const list=root.querySelector('ul');
  const count=root.querySelector('.finder-count');
  const shown=root.querySelector('.finder-selected');
  let entries=[],selected='',results=[];
  const badge=(text,className)=>{
    const node=document.createElement('span');node.className=className;node.textContent=text;return node;
  };
  function render(){
    results=filterCatalog(entries,{query:search.value,sort:sort.value,goal:goal.value,data:data.value});
    count.textContent=results.length+' '+(results.length===1?'exercise':'exercises')+' · Data status uses the selected period';
    list.replaceChildren();
    for(const e of results){
      const row=document.createElement('li'),b=document.createElement('button');
      b.type='button';b.dataset.exercise=e.name;
      b.setAttribute('aria-pressed',String(e.name===selected));
      b.append(badge(e.label,'finder-name'));
      const tags=document.createElement('span');tags.className='finder-tags';
      if(e.targets.length) tags.append(badge(Number.isFinite(e.score)?Math.min(100,e.score===100?100:Math.min(99.9,Math.round(e.score*10)/10))+'% of goal':'Goal','finder-tag'));
      if(!e.didLog) tags.append(badge('No data','finder-tag finder-no-data'));
      if(tags.childNodes.length) b.append(tags);
      b.addEventListener('click',()=>onSelect(e.name));
      row.append(b);list.append(row);
    }
    if(!results.length){
      const row=document.createElement('li');row.className='finder-empty';row.textContent='No matches. Try different filters.';list.append(row);
    }
    updateSelected();
  }
  function updateSelected(){
    for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.exercise===selected));
    const label=entries.find(e=>e.name===selected)?.label;
    shown.textContent=label?'Charting: '+label:'Select an exercise to chart';
  }
  search.addEventListener('input',render);
  for(const field of [sort,goal,data])field.addEventListener('change',render);
  search.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&results.length){e.preventDefault();onSelect(results[0].name);}
    if(e.key==='ArrowDown'&&results.length){e.preventDefault();list.querySelector('button')?.focus();}
  });
  list.addEventListener('keydown',e=>{
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    const buttons=[...list.querySelectorAll('button')],idx=buttons.indexOf(e.target);
    if(idx<0)return;
    e.preventDefault();
    const next=idx+(e.key==='ArrowDown'?1:-1);
    if(next<0)search.focus();else buttons[Math.min(next,buttons.length-1)]?.focus();
  });
  return {setEntries(next,name){entries=next;selected=name;render();},setSelected(name){selected=name;updateSelected();},focus(){search.focus({preventScroll:true});}};
}
