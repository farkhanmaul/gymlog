const jakartaDay = new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Jakarta'});

function workoutsInPeriod(workouts, period, now = Date.now()){
  if(period === 'all') return workouts;
  const end = jakartaDay.format(now);
  // Treat the local date as a day number so the window includes today and
  // the previous N−1 Jakarta calendar days, regardless of browser timezone.
  const start = new Date(Date.parse(end) - (Number(period)-1)*86400000).toISOString().slice(0,10);
  return workouts.filter(workout => {
    const timestamp = Date.parse(workout.date);
    if(!Number.isFinite(timestamp)) return false;
    const date = jakartaDay.format(timestamp);
    return date >= start && date <= end;
  });
}

function isWorkingWeight(set){
  return Number.isFinite(set[0]) && set[2] !== 'warmup';
}

function mountArcade(){
  const main=document.querySelector('.frame > main');
  const dashboard=main?.querySelector('#ringkasan');
  if(!dashboard||main.classList.contains('compact-main'))return;
  document.documentElement.lang='en';
  document.title='Gym Log | Training Dashboard';
  document.body.classList.add('arcade','compact-gym');
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';sheet.href=new URL('./dashboard.css?v=detail1',location.href);document.head.append(sheet);
  const favicon=document.createElement('link');
  favicon.rel='icon';favicon.type='image/svg+xml';favicon.href=new URL('./favicon.svg',location.href);document.head.append(favicon);
  main.classList.add('arcade-main','compact-main');
  main.id='utama';
  const mast=main.querySelector('.mast');
  mast?.remove(); // The dashboard has no landing screen or hero.
  const header=document.querySelector('.frame > .rail');
  const nav=header?.querySelector('nav');
  if(!header||!nav)return;
  const brand=document.createElement('h1');
  brand.className='compact-brand';
  brand.innerHTML='<a href="#progres" aria-label="Gym Log dashboard"><span aria-hidden="true">GL</span> GYM LOG</a>';
  header.querySelector('.logo')?.replaceWith(brand);
  nav.innerHTML='<a href="#progres">Dashboard</a><a class="compact-muscles-link" href="#anatomy">Muscles</a><a href="#log">History</a><a href="#goals">Goals</a>';
  const source=header.querySelector('small');
  if(source)source.textContent='SOURCE / HEVY';
  const skip=document.createElement('a');
  skip.className='skip'; skip.href='#utama'; skip.textContent='Skip to dashboard content';
  document.body.prepend(skip);

  const progress=dashboard.querySelector('#progres');
  const history=dashboard.querySelector('#log');
  const side=progress.querySelector('#months')?.closest('section');
  if(side){
    side.id='anatomy';
    side.innerHTML='<h2>Muscle map</h2><p role="status">Loading the muscle map…</p>';
  }
  const chartCard=progress.querySelector('.card');
  chartCard.classList.add('compact-chart');
  progress.classList.add('compact-grid');
  chartCard.querySelector('h2').textContent='Exercise progress';
  const filters=document.createElement('aside');
  filters.id='exercise-panel'; filters.className='card compact-filters';
  filters.innerHTML='<div class="compact-filter-head"><h2>Exercises</h2><button type="button" id="close-exercises" aria-label="Close exercise filters">✕</button></div><div id="exercise-mount"></div>';
  progress.prepend(filters);
  const tools=document.createElement('div');
  tools.className='compact-chart-tools';
  tools.innerHTML='<button type="button" id="open-exercises" aria-controls="exercise-panel" aria-expanded="false">Exercises & filters</button>';
  chartCard.querySelector('h2').after(tools);
  const titleBar=document.createElement('div');
  titleBar.className='compact-chart-heading';
  chartCard.prepend(titleBar);
  titleBar.append(chartCard.querySelector('h2'),tools);
  const closeFilters=(moveFocus=false)=>{
    progress.classList.remove('filters-open');
    tools.firstElementChild.setAttribute('aria-expanded','false');
    if(moveFocus)tools.firstElementChild.focus();
  };
  tools.firstElementChild.addEventListener('click',()=>{
    if(progress.classList.contains('filters-open')){closeFilters();return;}
    progress.classList.add('filters-open');
    tools.firstElementChild.setAttribute('aria-expanded','true');
    filters.querySelector('input')?.focus();
  });
  filters.querySelector('button').addEventListener('click',()=>closeFilters(true));
  progress.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&progress.classList.contains('filters-open')){e.preventDefault();closeFilters(true);}
  });

  const overview=document.createElement('div');
  overview.className='compact-overview';
  overview.setAttribute('aria-label','Workout overview');
  for(const [id,label] of [['total','Sessions'],['duration','Training time'],['exercises','Exercises']]){
    const value=dashboard.querySelector('#'+id);
    const item=document.createElement('div');
    const name=document.createElement('span'); name.textContent=label;
    item.append(name,value); overview.append(item);
  }
  const sourceNotes=document.createElement('div');
  sourceNotes.className='compact-source';
  sourceNotes.append(dashboard.querySelector('#snapshot'),dashboard.querySelector('#synced'));
  overview.append(sourceNotes);
  if(history){
    const heading=history.querySelector('h2');if(heading)heading.textContent='Workout history';
    const search=history.querySelector('#query');if(search){search.placeholder='e.g. squat';search.closest('label').firstChild.textContent='Search sessions or exercises';}
    const tip=history.querySelector('.heading small');if(tip)tip.textContent='Open a session to see the sets.';
    history.querySelector('#prev').textContent='Previous';history.querySelector('#next').textContent='Next';
    history.classList.add('compact-secondary');
    main.append(history);
  }
  dashboard.replaceChildren(overview,progress);
  const goals=document.createElement('section');
  goals.id='goals';goals.className='card goal-deck compact-secondary';
  goals.setAttribute('aria-label','Goal details');
  goals.innerHTML='<h2>Goals</h2><p role="status">Loading published goals…</p>';
  main.append(goals);
  const syncView=()=>{
    const tab={'#goals':'goals','#log':'history','#anatomy':'muscles'}[location.hash]||'dashboard';
    document.body.dataset.gymView=tab;
    dashboard.hidden=tab==='history'||tab==='goals';
    if(history)history.hidden=tab!=='history';
    goals.hidden=tab!=='goals';
    const active={dashboard:'#progres',muscles:'#anatomy',history:'#log',goals:'#goals'}[tab];
    for(const a of nav.querySelectorAll('a')){
      if(a.getAttribute('href')===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    }
    closeFilters();
    window.scrollTo(0,0);
    main.dispatchEvent(new CustomEvent('gym-view',{detail:tab}));
  };
  nav.addEventListener('click',e=>{
    const a=e.target.closest('a');if(!a)return;
    e.preventDefault();
    if(location.hash!==a.hash)historyPush(a.hash);
    syncView();
  });
  function historyPush(hash){window.history.pushState(null,'',hash);}
  window.addEventListener('hashchange',syncView);
  window.addEventListener('popstate',syncView);
  syncView();
}

function renderDashboard(workoutData, workoutSyncedAt){
mountArcade();
const $ = id => document.getElementById(id);
const workouts = [...workoutData].sort((a,b) => Date.parse(b.date) - Date.parse(a.date));
const dateFormat = new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'Asia/Jakarta'});
const number = new Intl.NumberFormat('en-GB',{maximumFractionDigits:2});
const pageSize = 8;
let page = 0;
let anatomy, archive, finder, goalApi, forecastApi, userSelectedLift=false;
let exerciseCatalog={entries:[],linked:new Set()};
function targetsForLift(name){return exerciseCatalog.entries.find(e=>e.name===name)?.targets??[];}
function workoutNames(data){
  return new Set(data.flatMap(w=>w.ex.filter(e=>e.s.some(set=>isWorkingWeight(set)||isWorkingRep(set)||[set[3],set[4]].some(v=>set[2]!=='warmup'&&Number.isFinite(v)&&v>0))).map(e=>e.name)));
}
function catalogForPeriod(data){
  const available=workoutNames(data);
  return exerciseCatalog.entries.map(e=>({...e,didLog:available.has(e.name)}));
}
function forecastForGoal(points,goal){
  if(['durationSeconds','distanceMeters'].includes(goal.source?.metric)||goal.benchmark&&goal.source.metric==='assistance')return null;
  return forecastApi?.estimateGoalSessions(points,{...goal,metric:goal.source?.metric})??null;
}
const latest = Date.parse(workouts[0]?.date);
if($('snapshot')) $('snapshot').textContent = workouts.length ? 'Last workout · ' + dateFormat.format(latest) : 'No workouts available';
const syncLine=()=>{
  if($('synced')) $('synced').textContent = 'Hevy snapshot · ' + (Number.isFinite(Date.parse(workoutSyncedAt)) ? dateFormat.format(Date.parse(workoutSyncedAt)) : 'date unavailable');
};
syncLine();
// The unchanged snapshot bootstrap also writes this label after renderDashboard returns.
queueMicrotask(syncLine);
const chartDateFormat = new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'Asia/Jakarta'});
const chartNumber = new Intl.NumberFormat('en-GB',{maximumFractionDigits:2});
function isWorkingRep(set){
  return Number.isFinite(set[1]) && set[1]>0 && set[2]!=='warmup';
}
function summarizeChartSets(sets, assisted){
  const working=sets.filter(set=>isWorkingWeight(set)||isWorkingRep(set));
  const weighted=working.filter(isWorkingWeight);
  const reps=working.filter(isWorkingRep).map(set=>set[1]);
  const best=weighted.reduce((a,b)=>{
    if(!a) return b;
    if(b[0]!==a[0]) return (assisted ? b[0]<a[0] : b[0]>a[0]) ? b : a;
    return (isWorkingRep(b)?b[1]:0)>(isWorkingRep(a)?a[1]:0) ? b : a;
  },null);
  return {weights:weighted.map(set=>set[0]),kg:best?.[0]??null,loadReps:best&&isWorkingRep(best)?best[1]:null,reps:reps.length?Math.max(...reps):null,repSets:reps};
}
function getChartTargets(lift){
  return lift && typeof targetsForLift === 'function' ? (targetsForLift(lift)||[]).filter(g=>Number.isFinite(g.target)&&g.target>=0&&['load','assistance','reps','durationSeconds','distanceMeters'].includes(g.source?.metric)&&['increase','decrease'].includes(g.direction)) : [];
}
function isChartGoalReps(goal){
  return goal?.source.metric==='reps';
}
function isChartGoalLower(goal){
  return /^(lower|min|under|at.?most|decreas)/i.test(String(goal.direction)) || /assist/i.test(String(goal.source.metric));
}
const metricsInSet={load:0,assistance:0,reps:1,durationSeconds:3,distanceMeters:4};
function chartGoalPoint(workout,lift,goal){
  const source=goal.source, field=metricsInSet[source.metric], lower=isChartGoalLower(goal);
  if(!goalApi||field==null)return null;
  const sets=workout.ex.filter(e=>e.name===lift).flatMap(e=>e.s);
  const best=sets.filter(set=>goalApi.goalSetQualifies(set,source)).reduce((a,b)=>{
    if(!a)return b;
    if(b[field]===a[field])return (b[1]??0)>(a[1]??0)?b:a;
    return (lower?b[field]<a[field]:b[field]>a[field])?b:a;
  },null);
  return best?{date:workout.date,value:best[field],kg:Number.isFinite(best[0])?best[0]:null,
    reps:isWorkingRep(best)?best[1]:null,meters:Number.isFinite(best[4])?best[4]:null}:null;
}
let preferredLift = 'Lat Pulldown (Cable)';
function updateLiftOptions(current){
  const shown=workoutNames(current);
  const entries=exerciseCatalog.entries.length?exerciseCatalog.entries:
    [...shown].sort().map(name=>({name,label:name,targets:[],didLog:true}));
  liftPicker.replaceChildren(...entries.map(e=>new Option(e.label,e.name)));
  liftPicker.disabled=!entries.length;
  if(!entries.length) liftPicker.add(new Option('No exercises available',''));
  liftPicker.value=entries.some(e=>e.name===preferredLift)?preferredLift:entries[0]?.name||'';
}
function selectedWorkouts(){
  return workouts;
}
function element(tag,text,className){
  const el = document.createElement(tag);
  if(text) el.textContent = text;
  if(className) el.className = className;
  return el;
}
// The public HTML contains the fixed snapshot. Keep UI changes in this script.
const chartHeading=document.querySelector('#progres .compact-chart h2')??document.querySelector('#progres h2');
if(chartHeading&&!$('chartExercise')){
  const template=document.createElement('template');
  template.innerHTML=`
    <div class="chart-controls compact-chart-controls"><label>Exercise<select id="lift"></select></label></div>
    <h3 id="chartExercise" class="compact-exercise-name"></h3>
    <label id="chartGoalControl" hidden>Target<select id="chartGoalSelect"></select></label>
    <div id="chartGoalSummary"></div>
    <div id="chartLegend" class="compact-legend" aria-label="Chart legend"></div>
    <div class="compact-plot"><canvas id="chart" tabindex="0" role="img" aria-describedby="chartCaption chartHint"></canvas></div>
    <p id="chartSelection" class="compact-readout" aria-live="polite"></p>
    <p id="chartCaption" class="chart-note"></p>
    <p id="chartHint" class="chart-note compact-chart-hint">Tap a point or use the arrow keys to explore sessions.</p>
    <details id="chartBenchmarkNotes" class="chart-data" hidden><summary>Benchmark notes</summary><p></p></details>
    <details id="chartData" class="chart-data"><summary>Session data</summary>
    <table><thead><tr><th scope="col">Date</th><th scope="col" id="chartTableLoad">Load</th><th scope="col">Reps</th><th scope="col">Goal</th></tr></thead><tbody id="chartRows"></tbody></table></details>`;
  // Reuse existing IDs without changing the published workout snapshot.
  $('lift').closest('label').remove();
  $('chart').remove(); $('chartCaption').remove();
  (chartHeading.closest('.compact-chart-heading')??chartHeading).after(template.content);
}
const liftPicker=$('lift'), canvas=$('chart'), chartWrap=canvas.parentElement;
const goalSelect=$('chartGoalSelect'), goalSummary=$('chartGoalSummary');
const goalControl=$('chartGoalControl'), chartRows=$('chartRows');
let points=[],goalContext=null,geometry=null,selection=-1,lastGoalLift='',chosenGoal=0;
const palette={load:'#a72e24',goal:'#4c621e',grid:'#eee5d6',ink:'#5d556a'};
const unit=(n,u)=>Number.isFinite(n)?chartNumber.format(n)+' '+u:'—';
const repsLabel=n=>unit(n,n===1?'rep':'reps');
const endurance=metric=>metric==='durationSeconds'||metric==='distanceMeters';
function scaled(n,metric){
  return metric==='durationSeconds'?n/60:n;
}
function metricUnit(metric){return metric==='durationSeconds'?'min':metric==='distanceMeters'?'m':'kg';}
function metricLabel(metric,assisted){
  return metric==='durationSeconds'?'Duration':metric==='distanceMeters'?'Distance':assisted?'Assistance':'Load';
}
function metricValue(n,metric){
  return Number.isFinite(n)?unit(scaled(n,metric),metricUnit(metric)):'—';
}
function goalValue(n,g){return isChartGoalReps(g)?repsLabel(n):metricValue(n,g.source.metric);}

function goalMet(value,goal){
  return Number.isFinite(value)&&(isChartGoalLower(goal)?(goal.strict?value<goal.target:value<=goal.target):value>=goal.target);
}
const goalText=goal=>{
  if(goal.targetText)return goal.targetText;
  const refs=goal.source;
  return (isChartGoalLower(goal)?'≤ ':'≥ ')+goalValue(goal.target,goal)+
    (Number.isFinite(refs.repsAtLeast)?' × '+refs.repsAtLeast+'+ reps':'')+
    (Number.isFinite(refs.loadKg)?' @ '+unit(refs.loadKg,'kg'):'');
};
goalSelect?.addEventListener('change',()=>{chosenGoal=+goalSelect.value;updateChart();});
function pointFor(workout,lift,goal){
  const sets=workout.ex.filter(e=>e.name===lift).flatMap(e=>e.s);
  const metric=goal?.source.metric;
  const qualified=goal?chartGoalPoint(workout,lift,goal):null;
  if(endurance(metric)){
    const raw=sets.filter(s=>s[2]!=='warmup'&&Number.isFinite(s[metricsInSet[metric]])&&s[metricsInSet[metric]]>0)
      .reduce((max,s)=>Math.max(max,s[metricsInSet[metric]]),0);
    return qualified||raw>0?{date:workout.date,load:qualified?.value??raw,reps:null,qualified,unqualified:!qualified}:null;
  }
  const done=summarizeChartSets(sets,/\bassisted\b/i.test(lift));
  if(done.kg===null&&done.reps===null)return null;
  const load=qualified?qualified.kg:done.kg;
  const reps=isChartGoalReps(goal)?qualified?.value??done.reps:qualified?qualified.reps:done.kg===null?done.reps:done.loadReps;
  const meters=Number.isFinite(goal?.source.distanceAtLeast)?qualified?.meters:null;
  return {date:workout.date,load,reps,meters,qualified,unqualified:Boolean(goal&&!qualified)};
}
function reading(p,assisted,g){
  if(isChartGoalReps(g))return repsLabel(p.reps);
  if(endurance(g?.source.metric))return metricValue(p.load,g.source.metric);
  return [
    Number.isFinite(p.load)?unit(p.load,assisted?'kg assistance':'kg'):null,
    Number.isFinite(p.reps)?repsLabel(p.reps):Number.isFinite(p.meters)?unit(p.meters,'m'):null
  ].filter(Boolean).join(' × ')||'—';
}
function renderGoalSummary(goal,windowPoints,lift){
  goalSummary.replaceChildren();
  const qualifying=windowPoints.flatMap(p=>p.qualified?[p.qualified]:[]);
  const best=goal?qualifying.reduce((a,b)=>!a||(isChartGoalLower(goal)?b.value<a.value:b.value>a.value)||
      (b.value===a.value&&(b.reps??0)>=(a.reps??0))?b:a,null):null;
  const latest=qualifying.at(-1);
  const grid=element('dl',null,'compact-metrics');
  const add=(label,value,sub)=>{
    const cell=element('div'); cell.append(element('dt',label),element('dd',value));
    if(sub)cell.append(element('small',sub));grid.append(cell);
  };
  const assisted=/\bassisted\b/i.test(lift);
  if(goal){
    const explain=q=>q?[
      goalApi?.goalProgress(goal,q.value).label,
      chartDateFormat.format(Date.parse(q.date))
    ].filter(Boolean).join(' · '):'No qualifying set';
    const result=q=>q?reading({load:endurance(goal.source.metric)?q.value:q.kg,reps:q.reps,meters:Number.isFinite(goal.source.distanceAtLeast)?q.meters:null},assisted,goal):'—';
    add(goal.benchmark?'Prime-age benchmark':'Target',goalText(goal),(goalMet(best?.value,goal)?'Reached':''));
    add('Best qualifying',result(best),explain(best));
    add('Latest qualifying',result(latest),explain(latest));
    goalSummary.append(grid);
    if(best&&!goalMet(best.value,goal)){
      const estimate=forecastForGoal(qualifying,goal), gap=Math.abs(goal.target-best.value);
      const notes=[];
      if(gap>0) notes.push(goalValue(gap,goal)+' '+(isChartGoalLower(goal)?'less':'to go')+' from best');
      notes.push(estimate?'Est. '+estimate.lower+'–'+estimate.upper+' more lift sessions if trend holds':'No reliable session estimate yet');
      goalSummary.append(element('p',notes.join(' · '),'compact-forecast'));
    }
  }else{
    const loads=windowPoints.map(p=>p.load).filter(Number.isFinite);
    const reps=windowPoints.map(p=>p.reps).filter(Number.isFinite);
    add(assisted?'Assistance range':'Load range',loads.length?unit(Math.min(...loads),'kg').replace(' kg','')+'–'+unit(Math.max(...loads),'kg'):'—');
    add('Reps range',reps.length?Math.min(...reps)+'–'+repsLabel(Math.max(...reps)):'—');
    add('Latest session',windowPoints.length?reading(windowPoints.at(-1),assisted):'—');
    goalSummary.append(grid);
  }
}
function updateChart(){
  const lift=liftPicker.value;
  const goals=getChartTargets(lift);
  if(lastGoalLift!==lift){chosenGoal=0;lastGoalLift=lift;}
  if(chosenGoal>=goals.length)chosenGoal=0;
  const goal=goals[chosenGoal]??null;
  if(goalSelect){
    goalSelect.replaceChildren(...goals.map((g,i)=>new Option(g.label+' · '+goalText(g),i)));
    goalSelect.value=String(chosenGoal);goalControl.hidden=goals.length<2;
  }
  const notes=$('chartBenchmarkNotes');
  notes.hidden=!goal?.benchmark||!goal.notes;
  notes.open=false;
  notes.querySelector('p').textContent=notes.hidden?'':goal.notes+' Logged sets do not verify technique or effort.';
  $('chartExercise').textContent=liftPicker.selectedOptions[0]?.textContent||'Select an exercise';
  points=workouts.slice().reverse().map(w=>pointFor(w,lift,goal)).filter(Boolean);
  const hasLoad=points.some(p=>Number.isFinite(p.load));
  const showPlot=!isChartGoalReps(goal)&&(hasLoad||Boolean(goal));
  goalContext={goal,showPlot,metric:goal?.source.metric,assisted:/\bassisted\b/i.test(lift)};
  renderGoalSummary(goal,points,lift);
  const legend=$('chartLegend');legend.replaceChildren();
  for(const [on,key,label] of [
    [showPlot&&hasLoad,'load',metricLabel(goalContext.metric,goalContext.assisted)+' · '+metricUnit(goalContext.metric)],
    [showPlot&&Boolean(goal),'goal','Goal · '+(goal?goalText(goal):'')],
    [showPlot&&points.some(p=>Number.isFinite(p.load)&&p.unqualified),'open','Below goal requirements']
  ]){
    if(on)legend.append(element('span',label,'compact-key key-'+key));
  }
  legend.hidden=!legend.childElementCount;
  const sessions=points.length+' '+(points.length===1?'session':'sessions');
  const msg=points.length
    ? sessions+' · Warm-ups excluded.'+(!showPlot?' Rep results are in Session data.':points.some(p=>p.unqualified)?' Open markers don’t count toward the goal.':'')
    : goal?'Target is set. No matching sessions logged yet.':'No working sets logged yet.';
  $('chartCaption').textContent=msg;
  $('chartHint').hidden=!showPlot||!points.length;
  canvas.setAttribute('aria-label',($('chartExercise').textContent||'Exercise')+' · '+metricLabel(goalContext.metric,goalContext.assisted)+' trend'+(goal?' and goal target':''));
  chartWrap.hidden=!showPlot;
  $('chartData').hidden=!points.length;
  const pairHeader=chartRows.closest('table').querySelectorAll('th')[2];
  pairHeader.textContent=Number.isFinite(goal?.source.distanceAtLeast)?'Distance':'Reps';
  $('chartTableLoad').textContent=metricLabel(goalContext.metric,goalContext.assisted);
  $('chartTableLoad').hidden=!showPlot;
  chartRows.replaceChildren(...points.slice().reverse().map(p=>{
    const row=element('tr'),qualified=p.qualified;
    const score=qualified?goalApi?.goalProgress(goal,qualified.value).label:null;
    row.append(element('td',chartDateFormat.format(Date.parse(p.date))));
    if(showPlot)row.append(element('td',metricValue(p.load,goalContext.metric)));
    row.append(
      element('td',Number.isFinite(goal?.source.distanceAtLeast)?unit(p.meters,'m'):repsLabel(p.reps)),element('td',goal?(qualified?(goalMet(qualified.value,goal)?'Reached':score??'Qualified'):'Not qualified'):'—'));
    return row;
  }));
  selection=-1;geometry=null;
  selectPoint(points.length-1);
  paintChart();
}
function capAxis(n){
  if(n<=1)return 1;
  const s=10**Math.floor(Math.log10(n/4));
  return Math.ceil(n/(4*s))*4*s;
}
function paintChart(){
  if(!goalContext?.showPlot)return;
  const {width,height}=canvas.getBoundingClientRect();
  if(width<100||height<80)return;
  const d=Math.min(2,window.devicePixelRatio||1),w=Math.round(width*d),h=Math.round(height*d);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const ctx=canvas.getContext('2d'); if(!ctx)return;
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,width,height);
  const {goal,metric}=goalContext;
  const max=capAxis(Math.max(1,...points.map(p=>p.load??0),goal?goal.target*1.07:0));
  const left=48,right=width-12,top=28,bottom=height-28;
  const dates=points.map(p=>Date.parse(p.date)), start=dates[0],end=dates.at(-1);
  const x=i=>end>start?left+(dates[i]-start)/(end-start)*(right-left):left+(right-left)/2;
  const y=v=>bottom-v/max*(bottom-top);
  geometry={x};
  ctx.font='11px system-ui';ctx.textBaseline='middle';
  for(let i=0;i<=4;i++){
    const g=bottom-i*(bottom-top)/4;
    ctx.strokeStyle=palette.grid;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(left,g);ctx.lineTo(right,g);ctx.stroke();
    ctx.fillStyle=palette.load;ctx.textAlign='right';
    ctx.fillText(chartNumber.format(scaled(i*max/4,metric)),left-8,g);
  }
  ctx.fillStyle=palette.load;ctx.textAlign='left';ctx.fillText(metricUnit(metric),left,12);
  if(goal){
    const yy=y(goal.target);
    ctx.strokeStyle=palette.goal;ctx.lineWidth=1.65;ctx.setLineDash([6,4]);ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();ctx.setLineDash([]);
    const label=goalValue(goal.target,goal)+' goal';
    ctx.font='bold 10px system-ui';ctx.textAlign='left';
    const labelY=Math.max(top+7,yy-8);
    ctx.fillStyle='#fffaf0';ctx.fillRect(left+4,labelY-6,ctx.measureText(label).width+7,12);
    ctx.fillStyle=palette.goal;ctx.fillText(label,left+7,labelY);
    ctx.font='11px system-ui';
  }
  if(selection>=0){
    ctx.strokeStyle='#9c8d9c';ctx.lineWidth=1;ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(x(selection),top);ctx.lineTo(x(selection),bottom);ctx.stroke();ctx.setLineDash([]);
  }
  // Connect all comparable logged values; hollow points still never qualify.
  ctx.strokeStyle=palette.load;ctx.lineWidth=2.5;ctx.beginPath();
  let started=false;
  points.forEach((p,i)=>{
    if(!Number.isFinite(p.load))return;
    if(started)ctx.lineTo(x(i),y(p.load));else ctx.moveTo(x(i),y(p.load));
    started=true;
  });
  ctx.stroke();
  for(const [i,p] of points.entries()){
    if(!Number.isFinite(p.load))continue;
    ctx.beginPath();ctx.arc(x(i),y(p.load),selection===i?4:3,0,Math.PI*2);
    ctx.fillStyle=p.unqualified?'#fffaf0':palette.load;ctx.fill();
    if(p.unqualified){ctx.lineWidth=1.5;ctx.stroke();}
  }
  if(!dates.length)return;
  ctx.fillStyle=palette.ink;ctx.textAlign=end>start?'left':'center';
  ctx.fillText(chartDateFormat.format(start),end>start?left:x(0),height-11);
  if(end>start){ctx.textAlign='right';ctx.fillText(chartDateFormat.format(end),right,height-11);}
}
function selectPoint(i){
  if(i===selection&&i>=0)return;
  selection=i;
  const p=points[i],g=goalContext?.goal;
  const score=p?.qualified&&g?goalApi?.goalProgress(g,p.qualified.value).label:'';
  $('chartSelection').textContent=p?[chartDateFormat.format(Date.parse(p.date)),reading(p,goalContext.assisted,g),
    score||(p.unqualified?'Does not qualify':'')].filter(Boolean).join(' · '):'';
  $('chartSelection').hidden=!p;
  paintChart();
}
function pickAt(e){
  if(!geometry||!points.length)return;
  const x=e.clientX-canvas.getBoundingClientRect().left;
  const i=points.reduce((best,_,j)=>Math.abs(geometry.x(j)-x)<Math.abs(geometry.x(best)-x)?j:best,0);
  selectPoint(i);
}
canvas.addEventListener('pointerdown',pickAt);
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)pickAt(e);});
canvas.addEventListener('keydown',e=>{
  if(!points.length||!['Home','End','ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  selectPoint(e.key==='Home'?0:e.key==='End'?points.length-1:Math.max(0,Math.min(points.length-1,selection+(e.key==='ArrowLeft'?-1:1))));
});

function setText([kg,reps,type,seconds,meters]){
  const bits = [];
  if(kg != null) bits.push(number.format(kg)+' kg');
  if(reps != null) bits.push(reps+' reps');
  if(seconds != null) bits.push(Math.floor(seconds/60)+'m '+seconds%60+'s');
  if(meters != null) bits.push(number.format(meters/1000)+' km');
  return (bits.join(' × ') || '—')+(type==='warmup'?' (warm-up)':type==='dropset'?' (drop set)':type==='failure'?' (failure)':'');
}
function renderHistory(){
  const q = $('query').value.trim().toLowerCase();
  const filtered = selectedWorkouts().filter(w => w.title.toLowerCase().includes(q) || w.ex.some(e => e.name.toLowerCase().includes(q)));
  const count = Math.ceil(filtered.length/pageSize);
  const nodes = filtered.slice(page*pageSize,(page+1)*pageSize).map(w => {
    const details = element('details');
    const summary = element('summary',w.title);
    summary.append(element('time',dateFormat.format(Date.parse(w.date))+' · '+w.min+' min'));
    details.append(summary);
    for(const exercise of w.ex){
      const row = element('div',exercise.name,'exercise');
      row.append(element('span',exercise.s.map(setText).join(' | ')));
      details.append(row);
    }
    return details;
  });
  $('history').replaceChildren(...(nodes.length ? nodes : [element('p','No sessions found.')]));
  $('page').textContent = count ? 'Page '+(page+1)+' of '+count : '0 sessions';
  $('prev').disabled = page===0;
  $('next').disabled = page+1>=count;
}
function render(){
  const current = selectedWorkouts();
  const mins = current.reduce((sum,w) => sum+w.min,0);
  $('total').textContent = current.length;
  $('duration').textContent = Math.floor(mins/60)+'h '+mins%60+'m';
  $('exercises').textContent = new Set(current.flatMap(w => w.ex.map(e => e.name))).size;
  updateLiftOptions(current);
  anatomy?.setLifts(anatomyNames(current));
  finder?.setEntries(catalogForPeriod(current),liftPicker.value);
  if(!$('ringkasan').hidden) updateChart();
  if(archive) archive.refresh(); else renderHistory();
}
function anatomyNames(data=selectedWorkouts()){return [...workoutNames(data)];}
function chooseExercise(name){
  if(!Array.from(liftPicker.options,o=>o.value).includes(name)) return;
  userSelectedLift=true;
  liftPicker.value=name;
  liftPicker.dispatchEvent(new Event('change',{bubbles:true}));
  const trigger=$('open-exercises');
  if(trigger?.getAttribute('aria-expanded')==='true'){
    trigger.click();
    $('chartExercise')?.scrollIntoView({block:'nearest'});
    $('chart')?.focus({preventScroll:true});
  }
}
liftPicker.onchange = () => {
  preferredLift = liftPicker.value;
  finder?.setSelected(preferredLift);
  updateChart();
};
$('query').oninput = () => {page=0;renderHistory();};
$('prev').onclick = () => {page--;renderHistory();};
$('next').onclick = () => {page++;renderHistory();};
new ResizeObserver(paintChart).observe(chartWrap);
$('utama')?.addEventListener('gym-view',e=>{if(e.detail==='dashboard')updateChart();});
render();
if($('anatomy')){
  import('./anatomy.js?v=detail1').then(({mountAnatomy})=>{
    const root=$('anatomy');
    anatomy=mountAnatomy({root,lifts:anatomyNames(),onSelect:name=>{
      chooseExercise(name);
      if(document.body.dataset.gymView==='muscles'){
        document.querySelector('.compact-gym .rail nav a[href="#progres"]').click();
        requestAnimationFrame(()=>{paintChart();$('chart')?.focus({preventScroll:true});});
      }
    }});
  }).catch(()=>{
    const msg=$('anatomy').querySelector('[role=status]');
    if(msg) msg.textContent='The muscle map could not load. Choose an exercise on the chart instead.';
  });
}
if($('log') && document.body.classList.contains('arcade')){
  import('./history.js').then(({mountHistory})=>{
    archive=mountHistory({root:$('log'),getWorkouts:selectedWorkouts});
  }).catch(()=>{ /* The English session list remains available. */ });
}
if($('goals')){
  const setupGoals=import('./goals.js?v=detail1').then(async mod=>{
    goalApi=mod;
    const data=await mod.loadPublishedGoals();
    return data;
  });
  const setupCatalog=import('./exercise-browser.js?v=detail1');
  import('./goal-forecast.js?v=integrated').then(mod=>{forecastApi=mod;updateChart();}).catch(()=>{});
  Promise.all([setupCatalog,setupGoals.catch(()=>null)]).then(([mod,data])=>{
    exerciseCatalog=mod.catalogFrom(workouts,data?.goals??[],g=>
      goalApi?.goalProgress(g,g.current??goalApi?.bestGoalMeasurement(workouts,g.source)?.value).value);
    const controls=$('lift').closest('.chart-controls');
    const root=$('exercise-mount')??element('div');
    if(!root.isConnected)controls.before(root);
    $('lift').closest('label').hidden=true; controls.hidden=true;
    finder=mod.mountExerciseFinder({root,onSelect:chooseExercise});
    if(!userSelectedLift&&!targetsForLift(preferredLift).length&&targetsForLift('Lat Pulldown (Cable)').length) preferredLift='Lat Pulldown (Cable)';
    render();
    if(data) goalApi.mountGoals({root:$('goals'),workouts,published:data});
    else if(goalApi) goalApi.mountGoals({root:$('goals'),workouts});
    else throw Error('Goals unavailable');
  }).catch(()=>{
    const msg=$('goals').querySelector('[role=status]');
    if(msg) msg.textContent='The goal tracker could not load. Reload to try again.';
  });
}

}
