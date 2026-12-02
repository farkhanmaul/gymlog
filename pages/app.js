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
  const mast=main?.querySelector('.mast');
  const viewport=mast?.querySelector('#scene');
  if(!viewport || main.classList.contains('arcade-main')) return;
  document.documentElement.lang='en';
  document.title='Gym Log | Training System';
  document.body.classList.add('arcade');
  main.classList.add('arcade-main');
  main.id='utama';
  const skip=document.createElement('a');
  skip.className='skip'; skip.href='#ringkasan'; skip.textContent='Skip to workout data';
  document.body.prepend(skip);
  const ui=document.createElement('template');
  ui.innerHTML=`
    <div class="arc-copy">
      <p class="arc-kicker"><span></span> TRAINING SYSTEM <b> / </b> EST. 2026</p>
      <h1>GYM<br><em>LOG<span>.</span></em></h1>
      <p class="arc-deck">Track every rep.</p>
      <p class="arc-blurb">Workout history, strength trends, and personal goals in one dashboard.</p>
      <a class="arc-start" href="#progres"><span aria-hidden="true">▶</span> VIEW PROGRESS <b aria-hidden="true">↘</b></a>
    </div>
    <div class="arc-stage" aria-hidden="true">
      <div class="arc-stage-top"><span>FIG. 01 / TRAINING CABINET</span><span>● STANDBY</span></div>
      <svg class="arc-fallback" viewBox="0 0 260 320" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M71 38l34-22h92v103l-10 27 25 45v102l-34 22-27-102z" fill="#a52922"/>
        <path d="M31 39h150v95l28 55v103H31V190l21-49z" fill="#f5523f" stroke="#271926" stroke-width="3"/>
        <path d="M44 48h122v36H44z" fill="#fff1c6"/><text x="105" y="71" fill="#231e33" font-family="monospace" font-size="18" text-anchor="middle" font-weight="900">GYM / LOG</text>
        <path d="M56 95h101v67H56z" fill="#211d31"/><path d="M64 104h85v50H64z" fill="#363250"/>
        <path d="M74 127h67M78 119v16m8-19v22m44-22v22m8-19v16" stroke="#e2ff70" stroke-width="4"/>
        <path d="M47 170h127l19 21H39z" fill="#392d44"/><circle cx="153" cy="180" r="5" fill="#e2ff70"/><circle cx="168" cy="180" r="5" fill="#ff634b"/>
        <path d="M67 183v-16" stroke="#242034" stroke-width="4"/><circle cx="67" cy="165" r="6" fill="#e2ff70"/>
        <path d="M50 210h140v63H50z" fill="#f9e4b5"/><path d="M60 261l34-39h14l-34 39m17 0 34-39h14l-34 39m17 0 34-39h14l-34 39" fill="#ed523d"/>
        <path d="M31 292h178l-31 22H55z" fill="#2c2130"/>
      </svg>
      <div class="arc-stage-bottom"><span>01 / 03</span><span>TRAINING MODE&nbsp; ■ ■ □</span></div>
    </div>`;
  mast.querySelector('.mast-copy').remove();
  mast.append(ui.content);
  mast.querySelector('.arc-stage').append(viewport);
  const header=document.querySelector('.frame > .rail');
  header?.querySelector('.logo')?.replaceChildren(Object.assign(document.createElement('span'),{textContent:'GL'}),document.createTextNode('GYM LOG'));
  const nav=header?.querySelector('nav');
  const textByLink={'#ringkasan':'Overview','#progres':'Progress','#log':'History'};
  for(const a of nav?.querySelectorAll('a')??[]) a.textContent=textByLink[a.getAttribute('href')]??a.textContent;
  if(header?.querySelector('small')) header.querySelector('small').textContent='DATA SOURCE · HEVY';
  const goalLink=document.createElement('a');
  goalLink.href='#goals'; goalLink.textContent='Other Goals'; nav?.append(goalLink);
  const links=[...(nav?.querySelectorAll('a')??[])];
  const updateNav=()=>{
    const active=location.hash||'#ringkasan';
    links.forEach(a=>a.getAttribute('href')===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  };
  window.addEventListener('hashchange',updateNav); updateNav();
  const headings=[['#ringkasan .intro h2','Workout overview'],['#progres h2','Exercise progress'],['#log h2','Workout history']];
  for(const [selector,title] of headings){const h=main.querySelector(selector); if(h) h.textContent=title;}
  const sections=[['#ringkasan .intro h2','01 / SCOREBOARD'],['#progres h2','02 / POWER TRACKER']];
  for(const [selector,label] of sections){
    const h=main.querySelector(selector);
    if(h){const eyebrow=document.createElement('p');eyebrow.className='arc-section-label';eyebrow.textContent=label;h.before(eyebrow);}
  }
  const goals=document.createElement('section');
  goals.id='goals'; goals.className='card goal-deck'; goals.setAttribute('aria-label','Other goals');
  goals.innerHTML='<p class="arc-section-label">04 / GOAL TRACKER</p><h2>Other Goals</h2><p role="status">Loading the remaining goals…</p>';
  main.append(goals);
  const bodyMap=main.querySelector('#months')?.closest('section');
  if(bodyMap){
    bodyMap.id='anatomy';
    bodyMap.innerHTML='<p class="arc-section-label">MUSCLE SELECT</p><h2>Muscle map</h2><p role="status">Loading the muscle map…</p>';
  }
  const period=main.querySelector('#period');
  if(period){
    for(const option of period.options) option.textContent={all:'All sessions',30:'Last 30 days',90:'Last 90 days'}[option.value];
    const label=period.closest('label');
    if(label) label.firstChild.textContent='Period';
  }
  for(const [id,text] of [['total','Workout sessions'],['duration','Training time'],['exercises','Exercise types']]){
    const metric=main.querySelector('#'+id);
    if(metric?.previousSibling?.nodeType===Node.TEXT_NODE) metric.previousSibling.textContent=text;
  }
  main.querySelector('.cards')?.setAttribute('aria-label','Workout overview');
  const history=main.querySelector('#log');
  if(history){
    const tip=history.querySelector('.heading small'); if(tip) tip.textContent='Open a session for exercise and set details.';
    const search=history.querySelector('#query');if(search){search.placeholder='e.g. squat';search.closest('label').firstChild.textContent='Search sessions or exercises';}
    history.querySelector('#prev').textContent='Previous';history.querySelector('#next').textContent='Next';
  }
  const footer=document.createElement('footer');
  footer.className='arc-footer'; footer.innerHTML='<span>GYM LOG / TRAINING SYSTEM</span><a href="#utama">BACK TO TOP ↑</a>';
  main.append(footer);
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
  return new Set(data.flatMap(w=>w.ex.filter(e=>e.s.some(set=>isWorkingWeight(set)||isWorkingRep(set))).map(e=>e.name)));
}
function catalogForPeriod(data){
  const available=workoutNames(data);
  return exerciseCatalog.entries.map(e=>({...e,didLog:available.has(e.name)}));
}
function forecastForGoal(points,goal){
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
  return lift && typeof targetsForLift === 'function' ? (targetsForLift(lift)||[]).filter(g=>Number.isFinite(g.target)&&g.target>=0&&['load','assistance','reps'].includes(g.source?.metric)&&['increase','decrease'].includes(g.direction)) : [];
}
function isChartGoalReps(goal){
  return /rep/i.test(String(goal.source.metric));
}
function isChartGoalLower(goal){
  return /^(lower|min|under|at.?most|decreas)/i.test(String(goal.direction)) || /assist/i.test(String(goal.source.metric));
}
function chartGoalPoint(workout,lift,goal){
  const source=goal.source;
  const repsMode=isChartGoalReps(goal);
  const lower=isChartGoalLower(goal);
  const minReps=Number.isFinite(source.repsAtLeast)?source.repsAtLeast:null;
  const fixedLoad=Number.isFinite(source.loadKg)?source.loadKg:null;
  const metric=String(source.metric);
  const sets=workout.ex.filter(e=>e.name===lift).flatMap(e=>e.s);
  const valueOf=set=>repsMode?set[1]:set[0];
  const pairedReps=set=>isWorkingRep(set)?set[1]:0;
  const best=sets.filter(set=>{
    if(!(repsMode?isWorkingRep(set):isWorkingWeight(set))) return false;
    if(minReps!==null&&(!isWorkingRep(set)||set[1]<minReps)) return false;
    if(fixedLoad!==null){
      // Workout exports represent unweighted/bodyweight reps as null, not explicit 0 kg.
      const bodyweight = fixedLoad===0 && set[0]==null && !/assist/i.test(lift+' '+metric);
      if(!bodyweight&&(!Number.isFinite(set[0])||Math.abs(set[0]-fixedLoad)>.0001)) return false;
    }
    return true;
  }).reduce((a,b)=>{
    if(!a) return b;
    const av=valueOf(a),bv=valueOf(b);
    if(bv===av) return pairedReps(b)>pairedReps(a)?b:a;
    return (lower?bv<av:bv>av)?b:a;
  },null);
  return best?{date:workout.date,value:valueOf(best),kg:Number.isFinite(best[0])?best[0]:null,reps:isWorkingRep(best)?best[1]:null}:null;
}
let preferredLift = 'Lateral Raise (Dumbbell)';
function updateLiftOptions(current){
  const shown=workoutNames(current);
  const entries=exerciseCatalog.entries.length?exerciseCatalog.entries:
    [...shown].sort().map(name=>({name,label:name,targets:[],didLog:true}));
  liftPicker.replaceChildren(...entries.map(e=>new Option(e.label,e.name)));
  liftPicker.disabled=!entries.length;
  if(!entries.length) liftPicker.add(new Option('No exercises in this period',''));
  liftPicker.value=entries.some(e=>e.name===preferredLift)?preferredLift:entries[0]?.name||'';
}
function selectedWorkouts(){
  return workoutsInPeriod(workouts, $('period').value);
}
function element(tag,text,className){
  const el = document.createElement(tag);
  if(text) el.textContent = text;
  if(className) el.className = className;
  return el;
}
// The public HTML contains the fixed snapshot. Keep UI changes in this script.
const chartHeading = document.querySelector('#progres h2');
if(chartHeading && !$('chartPeriod')){
  // Fixed application markup only. Workout names and values use textContent below.
  const ui = document.createElement('template');
  ui.innerHTML = `<div class="chart-controls"><label>Exercise<select id="lift"></select></label><label>Period<select id="chartPeriod"><option value="all">All sessions</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></label></div><div class="chart-modes" role="group" aria-label="Chart metric"><button type="button" id="chartLoad" aria-pressed="true">Load</button><button type="button" id="chartReps" aria-pressed="false">Reps</button><button type="button" id="chartGoal" aria-pressed="false" hidden>Goal</button></div><label id="chartGoalControl" hidden>Target<select id="chartGoalSelect"></select></label><div id="chartGoalSummary" hidden aria-live="polite"></div><canvas id="chart" role="img" aria-describedby="chartCaption chartHint"></canvas><p id="chartCaption" class="chart-note"></p><p id="chartHint" class="chart-note">Tap or drag to explore sessions. Use the arrow keys to move between points.</p><p id="chartSelection" class="chart-selection" aria-live="polite"></p><details id="chartData" class="chart-data"><summary>View session data</summary><table><thead><tr><th scope="col">Date</th><th scope="col" id="chartTableMetric">Top load</th><th scope="col" id="chartTablePaired">Reps at top load</th><th scope="col" id="chartTableFourth">Best set (reps)</th></tr></thead><tbody id="chartRows"></tbody></table></details>`;
  $('lift').closest('label').remove();
  $('chart').remove();
  $('chartCaption').remove();
  chartHeading.after(ui.content);
}
const liftPicker = $('lift');
const canvas = $('chart');
const chartCaption = $('chartCaption');
const chartHint = $('chartHint');
const chartSelection = $('chartSelection');
const chartData = $('chartData');
const chartRows = $('chartRows');
const chartTableMetric = $('chartTableMetric');
const chartPeriod = $('chartPeriod');
const metricButtons={load:$('chartLoad'),reps:$('chartReps'),goal:$('chartGoal')};
const goalControl=$('chartGoalControl');
const goalSelect=$('chartGoalSelect');
const goalSummary=$('chartGoalSummary');
let chosenGoal=0;
let lastGoalLift='';
let goalContext=null;
goalSelect?.addEventListener('change',()=>{chosenGoal=Number(goalSelect.value);updateChart();});
const modes=metricButtons.load?.parentElement;
if(modes) modes.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 0';
let requestedMetric='load';
let activeMetric='load';
const chartWrap = element('div');
chartWrap.style.cssText = 'position:relative;margin-top:14px';
canvas.before(chartWrap);
chartWrap.append(canvas);
canvas.style.cssText = 'display:block;width:100%;height:clamp(210px,26vw,278px);margin:0;touch-action:pan-y';
canvas.tabIndex = 0;
canvas.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight Home End');
const stats = element('dl',null,'arc-weight-stats');
stats.style.cssText = 'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:14px 0 0';
function addStat(label){
  const tile = element('div');
  tile.style.cssText = 'background:#eef3eb;border-radius:8px;padding:9px 11px';
  const title = element('dt',label);
  title.style.cssText = 'color:#4d6056;font-size:.875rem';
  const value = element('dd','—');
  value.style.cssText = 'margin:2px 0 0;color:#194d39;font-size:1.28rem;font-weight:750;font-variant-numeric:tabular-nums';
  tile.append(title,value);
  stats.append(tile);
  return {title,value};
}
const minimum = addStat('Minimum load');
const maximum = addStat('Maximum load');
chartWrap.before(stats);
const hover = element('div',null,'arc-chart-tooltip');
hover.hidden = true;
hover.setAttribute('aria-hidden','true');
hover.style.cssText = 'position:absolute;top:2px;pointer-events:none;background:#194634;color:#fff;border-radius:7px;padding:7px 10px;font-size:.81rem;line-height:1.35;overflow-wrap:anywhere;max-width:100%;box-shadow:0 4px 14px #18352822';
chartWrap.append(hover);
if(!chartSelection) chartCaption.setAttribute('aria-live','polite');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let gsap;
if(!reducedMotion.matches){
  const script = element('script');
  script.src = 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js';
  script.onload = () => {gsap = window.gsap;};
  document.head.append(script);
}
let points = [];
let selection = -1;
let geometry;
let assisted;
let baseCaption;
const animation = {progress:1};
let tween;
function updateChart(animate = true){
  const lift = liftPicker.value;
  assisted = /\bassisted\b/i.test(lift);
  const sessions=selectedWorkouts().slice().reverse().flatMap(w=>{
    const setData=summarizeChartSets(w.ex.filter(e=>e.name===lift).flatMap(e=>e.s),assisted);
    return setData.kg!==null||setData.reps!==null?[{date:w.date,...setData}]:[];
  });
  const goals=getChartTargets(lift);
  if(lastGoalLift!==lift){chosenGoal=0;lastGoalLift=lift;}
  if(chosenGoal>=goals.length) chosenGoal=0;
  const goal=goals[chosenGoal];
  if(goalSelect){
    goalSelect.replaceChildren(...goals.map((g,i)=>new Option(g.targetText?g.label+' · '+g.targetText:g.label,String(i))));
    goalSelect.value=String(chosenGoal);
  }
  const canLoad=sessions.some(s=>s.kg!==null), canReps=sessions.some(s=>s.reps!==null);
  activeMetric=requestedMetric==='goal'&&goal?'goal':requestedMetric==='reps'?(canReps?'reps':'load'):(canLoad?'load':'reps');
  const inGoal=activeMetric==='goal';
  const repsMode=activeMetric==='reps'||(inGoal&&isChartGoalReps(goal));
  const key=repsMode?'reps':'kg';
  goalContext=null;
  if(inGoal){
    const filterPoints = list=>list.slice().reverse().map(w=>chartGoalPoint(w,lift,goal)).filter(Boolean);
    points=filterPoints(selectedWorkouts());
    const all=filterPoints(workouts);
    const lower=isChartGoalLower(goal);
    const best=all.reduce((a,b)=>!a||(lower?b.value<a.value:b.value>a.value)||
      (b.value===a.value&&(b.reps??0)>=(a.reps??0))?b:a,null);
    goalContext={goal,all,best,latest:all.at(-1)??null,repsMode,lower};
  }else{
    points=sessions.filter(s=>s[key]!==null).map(s=>({...s,value:s[key]}));
  }
  if(goalControl) goalControl.hidden=!inGoal||goals.length<2;
  geometry=undefined;
  selection=-1;
  hover.hidden=true;
  for(const [metric,button] of Object.entries(metricButtons)){
    if(!button) continue;
    button.disabled=metric==='load'?!canLoad:metric==='reps'?!canReps:!goals.length;
    if(metric==='goal') button.hidden=!goals.length;
    button.setAttribute('aria-pressed',String(!button.disabled&&metric===activeMetric));
  }
  const values=sessions.flatMap(p=>repsMode?p.repSets:p.weights);
  const label=repsMode?'reps':assisted?'assistance':'load';
  const suffix=repsMode?' reps':' kg';
  minimum.title.textContent='Minimum '+label;
  maximum.title.textContent='Maximum '+label;
  minimum.value.textContent=values.length?chartNumber.format(Math.min(...values))+suffix:'—';
  maximum.value.textContent=values.length?chartNumber.format(Math.max(...values))+suffix:'—';
  stats.hidden=inGoal||!points.length;
  renderGoalSummary(goalContext);
  canvas.hidden=!points.length;
  const measure=inGoal ? goalMeasure(goalContext) : repsMode?'Highest reps in one set':assisted?'Lowest assistance':'Highest load';
  baseCaption=points.length?measure+' per session · '+points.length+(points.length===1?' session':' sessions')+' · Warm-ups excluded.':inGoal ? 'No qualifying sets in this period. The target and all-time results are shown above.' : 'No working-set load or reps recorded in this period.';
  if(inGoal&&points.length) baseCaption+=' · Dashed line: '+goalDisplay(goal.target,goalContext)+'.';
  chartCaption.textContent=baseCaption;
  canvas.setAttribute('aria-label',(lift?lift+' · ':'')+measure+' over time');
  if(chartHint) chartHint.hidden=!points.length;
  if(chartData) chartData.hidden=inGoal?!points.length:!sessions.length;
  if(chartSelection){
    chartSelection.textContent='';
    chartSelection.hidden=!points.length;
  }
  if(chartRows&&inGoal){
    chartTableMetric.textContent=goalContext.repsMode?'Reps':'Load';
    $('chartTablePaired').textContent=goalContext.repsMode?'Set load':'Set reps';
    $('chartTableFourth').textContent='Goal status';
    chartRows.replaceChildren(...points.slice().reverse().map(p=>{
      const row=element('tr');
      const cleared=goalMet(p.value,goal,goalContext.lower);
      row.append(element('td',chartDateFormat.format(Date.parse(p.date))),element('td',goalDisplay(p.value,goalContext)),
        element('td',goalContext.repsMode?(p.kg===null?'—':chartNumber.format(p.kg)+' kg'):(p.reps===null?'—':chartNumber.format(p.reps)+' reps')),
        element('td',cleared?'Met':'Not met'));
      return row;
    }));
  } else if(chartRows){
    $('chartTableFourth').textContent='Best set (reps)';
    chartTableMetric.textContent=assisted?'Least assistance':'Top load';
    $('chartTablePaired').textContent=assisted?'Reps at least assistance':'Reps at top load';
    chartRows.replaceChildren(...sessions.slice().reverse().map(p=>{
      const row=element('tr');
      row.append(element('td',chartDateFormat.format(Date.parse(p.date))),
        element('td',p.kg===null?'—':chartNumber.format(p.kg)+' kg'),
        element('td',p.loadReps===null?'—':chartNumber.format(p.loadReps)),
        element('td',p.reps===null?'—':chartNumber.format(p.reps)));
      return row;
    }));
  }
  tween?.kill();
  animation.progress=1;
  if(!points.length) return;
  if(animate&&gsap&&!reducedMotion.matches){
    animation.progress=0;
    tween=gsap.to(animation,{progress:1,duration:.55,ease:'power2.out',onUpdate:paintChart});
  }
  paintChart();
}
for(const [metric,button] of Object.entries(metricButtons)){
  button?.addEventListener('click',()=>{requestedMetric=metric;updateChart();});
}
function goalDisplay(value,context){
  return Number.isFinite(value)?chartNumber.format(value)+(context.repsMode?' reps':' kg'):'—';
}
function goalMeasure(context){
  if(!context) return '';
  const source=context.goal.source;
  return (context.repsMode?(context.lower?'Lowest reps':'Highest reps'):context.goal.source.metric==='assistance'?'Lowest assistance':context.lower?'Lowest load':'Highest load') +
    (Number.isFinite(source.repsAtLeast)?' for '+chartNumber.format(source.repsAtLeast)+'+ reps':'') +
    (Number.isFinite(source.loadKg)?' at '+chartNumber.format(source.loadKg)+' kg':'');
}
function goalMet(value,goal,lower){
  return Number.isFinite(value)&&(lower?(goal.strict?value<goal.target:value<=goal.target):value>=goal.target);
}
function renderGoalSummary(context){
  if(!goalSummary) return;
  goalSummary.hidden=!context;
  goalSummary.replaceChildren();
  if(!context) return;
  const {goal,all,best,latest,lower}=context;
  const reached=goalMet(best?.value,goal,lower);
  const date=p=>p?chartDateFormat.format(Date.parse(p.date)):'No qualifying set';
  const description=element('p',goal.label+' · '+(goal.targetText||(lower?'At most ':'At least ')+goalDisplay(goal.target,context)),'chart-note');
  const setValue=p=>p?goalDisplay(p.value,context)+(context.repsMode||!Number.isFinite(p.reps)?'':' × '+p.reps+' '+(p.reps===1?'rep':'reps')):'—';
  const pct=p=>p?(goalApi?.goalProgress(goal,p.value).label??''):'';
  const detail=p=>[pct(p),date(p)].filter(Boolean).join(' · ');
  description.style.cssText='margin:10px 0 6px;font-weight:700';
  const coverage=element('p','Best and latest use all available sessions. The chart follows the selected period.','chart-note');
  coverage.style.cssText='margin:6px 0 3px';
  const panel=element('dl',null,'arc-weight-stats chart-goal-stats');
  panel.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:6px;margin:0';
  for(const [key,value,sub] of [
    ['Target',goal.targetText||goalDisplay(goal.target,context),reached?'Achieved at least once':'Goal threshold'],
    ['Best qualifying',setValue(best),detail(best)],
    ['Latest qualifying',setValue(latest),detail(latest)],
  ]){
    const cell=element('div');cell.style.cssText='padding:8px 10px';
    const dt=element('dt',key);dt.style.cssText='font-size:.8rem;font-weight:700';
    const dd=element('dd',value);dd.style.cssText='margin:0;font-weight:800;font-size:1.05rem';
    const small=element('small',sub);small.style.cssText='display:block;font-size:.72rem';
    dd.append(small);cell.append(dt,dd);panel.append(cell);
  }
  goalSummary.append(description,panel,coverage);
  if(best&&!reached&&Math.abs(goal.target-best.value)>0)
    goalSummary.append(element('p',goalDisplay(Math.abs(goal.target-best.value),context)+(lower?' less':' to go')+(Number.isFinite(goal.source.repsAtLeast)?' at '+goal.source.repsAtLeast+'+ reps':'')+' · based on your best qualifying set.','chart-note'));
  if(typeof forecastForGoal==='function'&&all.length&&!reached){
    const estimate=forecastForGoal(all,goal);
    let text='No estimate yet: recent comparable sessions don’t show a steady enough trend.';
    if(Number.isFinite(estimate?.lower)&&Number.isFinite(estimate?.upper)){
      const span=estimate.lower===estimate.upper?String(estimate.lower):estimate.lower+'–'+estimate.upper;
      text='Estimate: ~'+span+' more '+(estimate.upper===1?'session':'sessions')+' on this lift if the recent trend continues.';
    }
    goalSummary.append(element('p',text,'chart-note'));
  }
}
function paintChart(){
  if(!points.length) return;
  const width=canvas.clientWidth, height=canvas.clientHeight;
  if(!width||!height) return;
  const dpi=Math.min(window.devicePixelRatio||1,2);
  const pixels=[Math.round(width*dpi),Math.round(height*dpi)];
  if(canvas.width!==pixels[0]||canvas.height!==pixels[1]){ canvas.width=pixels[0]; canvas.height=pixels[1]; }
  const ctx=canvas.getContext('2d');
  if(!ctx) return;
  ctx.setTransform(dpi,0,0,dpi,0,0);
  ctx.clearRect(0,0,width,height);
  const repsMode=activeMetric==='reps'||goalContext?.repsMode;
  const peak=Math.max(1,goalContext?.goal.target??0,...points.map(p=>p.value));
  const step=repsMode?Math.ceil(peak/4):Math.max(.5,Math.ceil(peak/2)/2);
  const high=step*4;
  const bottom=height-27, left=42, right=width-10;
  const first=Date.parse(points[0].date), span=Date.parse(points.at(-1).date)-first;
  const x=p=>span?left+(Date.parse(p.date)-first)/span*(right-left):(left+right)/2;
  const y=value=>bottom-value/high*(bottom-38);
  geometry={width,x};
  const arcade=document.body.classList.contains('arcade');
  const color=repsMode?'#5a4989':arcade?'#b33025':'#1e684e';
  ctx.font='12px system-ui';
  ctx.fillStyle=arcade?'#55516b':'#4d6056';
  ctx.strokeStyle=arcade?'#dfd8cd':'#d8e1da';
  ctx.lineWidth=1;
  for(let i=0;i<=4;i++){
    const value=step*i, yy=y(value);
    ctx.fillText(chartNumber.format(value),1,yy+4);
    ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();
  }
  ctx.fillText(repsMode?'reps':'kg',1,18);
  ctx.fillText(chartDateFormat.format(first),left,height-5);
  if(span&&width>235){
    ctx.textAlign='right';ctx.fillText(chartDateFormat.format(first+span),right,height-5);ctx.textAlign='left';
  }
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,left+(right-left)*animation.progress+6,bottom+5);ctx.clip();
  if(points.length>1){
    const gradient=ctx.createLinearGradient(0,38,0,bottom);
    gradient.addColorStop(0,color+'42');gradient.addColorStop(1,color+'04');
    ctx.beginPath();ctx.moveTo(x(points[0]),bottom);
    points.forEach(p=>ctx.lineTo(x(p),y(p.value)));
    ctx.lineTo(x(points.at(-1)),bottom);ctx.closePath();ctx.fillStyle=gradient;ctx.fill();
  }
  ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.beginPath();
  points.forEach((p,i)=>i?ctx.lineTo(x(p),y(p.value)):ctx.moveTo(x(p),y(p.value)));
  ctx.stroke();
  ctx.fillStyle=color;
  for(const p of points){ctx.beginPath();ctx.arc(x(p),y(p.value),3,0,Math.PI*2);ctx.fill();}
  ctx.restore();
  // The reference is only drawn against goal-compatible observations.
  if(goalContext){
    const yy=y(goalContext.goal.target);
    ctx.strokeStyle='#5a4989';ctx.lineWidth=1.75;ctx.setLineDash([7,5]);
    ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();ctx.setLineDash([]);
    const label='TARGET '+goalDisplay(goalContext.goal.target,goalContext);
    ctx.textAlign='right';ctx.font='bold 10px system-ui';
    const width=ctx.measureText(label).width;
    ctx.fillStyle='#fff7e7';ctx.fillRect(right-width-10,yy-17,width+10,15);
    ctx.fillStyle='#443265';ctx.fillText(label,right-5,yy-6);
    ctx.textAlign='left';ctx.font='12px system-ui';
  }
  if(selection>=0){
    const p=points[selection];
    ctx.strokeStyle='#625777';ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.beginPath();
    ctx.moveTo(x(p),34);ctx.lineTo(x(p),bottom);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(x(p),y(p.value),5,0,Math.PI*2);ctx.fill();
    hover.style.left=Math.max(0,Math.min(width-hover.offsetWidth,x(p)-hover.offsetWidth/2))+'px';
  }
}
function selectPoint(i,announce=false){
  if(i===selection&&!announce) return;
  selection=i;
  hover.hidden=i<0;
  const output=chartSelection||chartCaption;
  if(i<0){
    output.textContent=chartSelection?'':baseCaption;
  }else{
    const p=points[i];
    const load=p.kg===null?null:chartNumber.format(p.kg)+(assisted?' kg assistance':' kg')+(p.loadReps===null?'':' × '+chartNumber.format(p.loadReps)+' reps');
    const detail=goalContext
      ?[
        goalDisplay(p.value,goalContext)+(goalContext.repsMode||!Number.isFinite(p.reps)?'':' × '+p.reps+' '+(p.reps===1?'rep':'reps')),
        goalMet(p.value,goalContext.goal,goalContext.lower)?'Goal met':goalApi?.goalProgress(goalContext.goal,p.value).label??'Not yet met'
      ].join(' · ')
      :activeMetric==='reps'?chartNumber.format(p.reps)+' reps (best set)':load;
    hover.textContent=chartDateFormat.format(Date.parse(p.date))+' · '+detail;
    if(announce) output.textContent=hover.textContent+' · Session '+(i+1)+' of '+points.length;
  }
  paintChart();
}
function selectPointer(event){
  if(!points.length || !geometry) return;
  const position=event.clientX-canvas.getBoundingClientRect().left;
  const nearest=points.reduce((best,p,i) => Math.abs(geometry.x(p)-position)<Math.abs(geometry.x(points[best])-position) ? i : best,0);
  selectPoint(nearest,event.pointerType!=='mouse');
}
canvas.addEventListener('pointermove',selectPointer);
canvas.addEventListener('pointerdown',selectPointer);
canvas.addEventListener('pointerleave',event => {if(event.pointerType==='mouse') selectPoint(-1);});
canvas.addEventListener('blur',() => selectPoint(-1));
canvas.addEventListener('keydown',event => {
  if(!points.length || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
  event.preventDefault();
  let index = Math.max(0,selection);
  if(event.key==='ArrowLeft') index=Math.max(0,index-1);
  if(event.key==='ArrowRight' && selection>=0) index=Math.min(points.length-1,index+1);
  if(event.key==='Home') index=0;
  if(event.key==='End') index=points.length-1;
  selectPoint(index,true);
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
  requestedMetric=targetsForLift(name).length?'goal':requestedMetric==='goal'?'load':requestedMetric;
  liftPicker.dispatchEvent(new Event('change',{bubbles:true}));
}
const period = $('period');
period.onchange = () => {
  if(chartPeriod) chartPeriod.value=period.value;
  page=0;
  render();
};
if(chartPeriod) chartPeriod.onchange = () => {
  period.value=chartPeriod.value;
  period.onchange();
};
liftPicker.onchange = () => {
  preferredLift = liftPicker.value;
  finder?.setSelected(preferredLift);
  updateChart();
};
$('query').oninput = () => {page=0;renderHistory();};
$('prev').onclick = () => {page--;renderHistory();};
$('next').onclick = () => {page++;renderHistory();};
new ResizeObserver(paintChart).observe(chartWrap);
render();
if($('anatomy')){
  import('./anatomy.js?v=muscles-v4').then(({mountAnatomy})=>{
    const root=$('anatomy');
    anatomy=mountAnatomy({root,lifts:anatomyNames(),onSelect:name=>{
      chooseExercise(name);
      if(matchMedia('(max-width:830px)').matches){
        if(finder)finder.focus();else liftPicker.focus({preventScroll:true});
        $('progres').scrollIntoView({block:'start'});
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
  const setupGoals=import('./goals.js?v=integrated').then(async mod=>{
    goalApi=mod;
    const data=await mod.loadPublishedGoals();
    return data;
  });
  const setupCatalog=import('./exercise-browser.js?v=integrated');
  import('./goal-forecast.js?v=integrated').then(mod=>{forecastApi=mod;if(requestedMetric==='goal')updateChart(false);}).catch(()=>{});
  Promise.all([setupCatalog,setupGoals.catch(()=>null)]).then(([mod,data])=>{
    exerciseCatalog=mod.catalogFrom(workouts,data?.goals??[],g=>
      goalApi?.goalProgress(g,g.current??goalApi?.bestGoalMeasurement(workouts,g.source)?.value).value);
    const controls=$('lift').closest('.chart-controls');
    const root=element('div');controls.before(root);
    $('lift').closest('label').hidden=true; controls.classList.add('goal-chart-controls');
    finder=mod.mountExerciseFinder({root,onSelect:chooseExercise});
    if(!userSelectedLift&&!targetsForLift(preferredLift).length&&targetsForLift('Lat Pulldown (Cable)').length) preferredLift='Lat Pulldown (Cable)';
    if(targetsForLift(preferredLift).length) requestedMetric='goal';
    render();
    if(data) goalApi.mountGoals({root:$('goals'),workouts,published:data,excludeIds:exerciseCatalog.linked});
    else if(goalApi) goalApi.mountGoals({root:$('goals'),workouts});
    else throw Error('Goals unavailable');
  }).catch(()=>{
    const msg=$('goals').querySelector('[role=status]');
    if(msg) msg.textContent='The goal tracker could not load. Reload to try again.';
  });
}

}
