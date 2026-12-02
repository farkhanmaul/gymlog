import {createWorkoutStore,metricField,normalizeSet,qualifies} from './workout-core.js?v=1';
const kinds = ['increase','decrease','range','milestone'];
const metrics=metricField;
const finite = Number.isFinite;
const num = new Intl.NumberFormat('en',{maximumFractionDigits:2});
const clip = n => Math.max(0,Math.min(100,n));
const fmt = (n,unit) => finite(n) ? num.format(n)+(unit==='%'?'%':unit?' '+unit:'') : 'No measurement';
const trim = (v,n=160) => typeof v==='string' ? v.trim().slice(0,n) : '';
const element = (tag,cls,value) => {
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(value!=null) node.textContent=value;
  return node;
};

export function normalizeGoals(input) {
  if(input?.version!==1 || !Array.isArray(input.goals) || input.goals.length>400) throw Error('Expected a version 1 goals document with up to 400 targets.');
  const ids=new Set();
  const goals=input.goals.map((g,i)=>{
    const id=trim(g?.id,72), label=trim(g?.label), direction=g?.direction;
    if(!id||!label||!kinds.includes(direction)||ids.has(id)) throw Error('Goal '+(i+1)+' needs an English label, unique ID and valid direction.');
    ids.add(id);
    const goal={id,label,direction,category:trim(g.category)||'Other goals',unit:trim(g.unit,22),notes:trim(g.notes,500),targetText:trim(g.targetText,500)};
    for(const field of ['current','min','max','target']){
      if(g[field]==null) continue;
      if(!finite(g[field])) throw Error(label+': '+field+' must be a number.');
      goal[field]=g[field];
    }
    if(direction==='range'&&(!finite(goal.min)||!finite(goal.max)||goal.min>goal.max)) throw Error(label+': enter valid min and max values.');
    if(direction!=='range'&&direction!=='milestone'&&!finite(goal.target)) throw Error(label+': enter a numeric target.');
    if(direction==='milestone'){
      goal.target=1;
      if(typeof g.completed==='boolean') goal.completed=g.completed;
      else if(goal.current===0||goal.current===1) goal.completed=goal.current===1;
      delete goal.current;
    }
    if(g.benchmark===true) goal.benchmark=true;
    if(direction==='decrease'&&g.strict===true) goal.strict=true;
    if(direction!=='milestone'&&g.source!=null){
      const s=g.source;
      const exercise=trim(s?.exercise), metric=s?.metric;
      if(!exercise||!Object.hasOwn(metrics,metric)) throw Error(label+': invalid exercise source.');
      goal.source={exercise,metric};
      for(const field of ['repsAtLeast','loadKg','distanceAtLeast']){
        if(s[field]==null) continue;
        if(!finite(s[field])||s[field]<0||(field==='repsAtLeast'&&!Number.isInteger(s[field]))) throw Error(label+': invalid source '+field+'.');
        goal.source[field]=s[field];
      }
    }
    return goal;
  });
  const profile={};
  for(const field of ['title','description','horizon']) profile[field]=trim(input.profile?.[field],field==='description'?800:160);
    const prime=Array.isArray(input.prime)?input.prime.filter(x=>typeof x==='string'&&ids.has(x)).slice(0,10):[];
  return {version:1,profile,goals,prime,condition:normalizeCondition(input.condition)};
}

export function normalizeCondition(scan){
  const normalizeRows=rows=>Array.isArray(rows)?rows.slice(0,20).map(row=>({
    label:trim(row?.label,80),value:trim(row?.value,50),detail:trim(row?.detail,100)
  })).filter(row=>row.label&&row.value):[];
  const date=trim(scan?.date,100),summary=normalizeRows(scan?.summary);
  if(!date||!summary.length)return null;
  const groups=Array.isArray(scan?.groups)?scan.groups.slice(0,6).map(group=>({
    name:trim(group?.name,80),rows:normalizeRows(group?.rows)
  })).filter(group=>group.name&&group.rows.length):[];
  return {date,summary,groups};
}

export function goalSetQualifies(s,source){
  return qualifies(normalizeSet(s),source);
}
export function bestGoalMeasurement(workouts,source){
  if(!source||!Object.hasOwn(metrics,source.metric))return null;
  const goal={source,direction:source.metric==='assistance'?'decrease':'increase'};
  const best=createWorkoutStore({workouts}).series(source.exercise,goal).bestQualifying;
  return best?{value:best.value,reps:best.reps,date:best.date}:null;
}

export function goalProgress(goal,current){
  if(goal.direction==='milestone'){
    return typeof goal.completed==='boolean'
      ? {value:goal.completed?100:0,label:goal.completed?'Completed':'Incomplete'}
      : {value:null,label:'No result yet'};
  }
  if(!finite(current)||current<0) return {value:null,label:'No measurement'};
  let ratio;
  switch(goal.direction){
    case 'increase':
      ratio=current>=goal.target?1:goal.target>0?current/goal.target:0;
      break;
    case 'decrease':
      ratio=current===goal.target&&goal.strict
        ? (current>0?.999:0)
        : current<=goal.target?1:Math.max(0,goal.target)/current;
      break;
    case 'range':
      ratio=current<goal.min?current/goal.min:current>goal.max?Math.max(0,goal.max)/current:1;
      break;
    default: return {value:null,label:'Not scored'};
  }
  const value=clip(ratio*100);
  return {value,label:percentLabel(value,1)+'% of target'};
}
function percentLabel(score, decimals){
  // Don't round an unmet target up to 100%.
  const scale=10**decimals;
  return num.format(score===100 ? score : Math.min(100-1/scale,Math.round(score*scale)/scale));
}
export function summarizeGoalProgress(scores){
  const values=scores.map(s=>s.value).filter(finite);
  const count=values.length;
  return {count,value:count ? values.reduce((sum,value)=>sum+value,0)/count : null};
}

const dateLabel = new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'Asia/Jakarta'});
const targetLabel = g => g.targetText || (g.direction==='milestone'?'Complete milestone':
  g.direction==='range'?fmt(g.min,'')+'–'+fmt(g.max,g.unit):
  (g.direction==='decrease'?(g.strict?'< ':'≤ '):'≥ ')+fmt(g.target,g.unit));

export function loadPublishedGoals(){
  const fetchJson=(file)=>fetch(new URL(file,import.meta.url),{credentials:'omit'}).then(response=>{
    if(!response.ok)throw Error('Data unavailable');
    return response.json();
  });
  return Promise.all([
    fetchJson('./published-goals.json?v=prime').then(normalizeGoals),
    fetchJson('./current-condition.json?v=nov-2026').then(normalizeCondition).catch(()=>null)
  ]).then(([doc,condition])=>({...doc,condition:condition??doc.condition}));
}

export function mountGoals({root,store,published=null}){
  const cssHref=new URL('./goals.css?v=detail1',import.meta.url).href;
  if(!document.querySelector('link[data-gymlog-goals]')){
    const css=element('link'); css.rel='stylesheet';css.href=cssHref;css.dataset.gymlogGoals='';
    document.head.append(css);
  }
  root.classList.add('goal-console');
  root.setAttribute('aria-labelledby','goal-console-title');
  const header=element('header','goal-head');
  const headings=element('div');
  const title=element('h2','','Goal details'); title.id='goal-console-title';
  headings.append(element('p','goal-eyebrow','04 / TRAINING PROFILE'),title);
  header.append(headings,element('span','goal-private','PUBLIC TARGETS'));
  const conditionPanel=element('section','goal-condition');
  const conditionTitle=element('h3','','Current condition');
  conditionTitle.id='goal-condition-title';
  conditionPanel.setAttribute('aria-labelledby',conditionTitle.id);
  conditionPanel.append(element('p','goal-eyebrow','BODY COMPOSITION SNAPSHOT'),conditionTitle);
  const scanStatus=element('p','goal-condition-date','No body composition scan published.');
  conditionPanel.append(scanStatus);
  const profile=element('div','goal-profile');
  const overall=element('section','goal-overall');
  const status=element('p','goal-status','Loading training targets…');status.setAttribute('role','status');
  const catalog=element('section','goal-catalog');
  catalog.append(element('p','goal-eyebrow','TARGET INDEX'),element('h3','','All goals'));
  const filter=element('div','goal-filter');
  const searchLabel=element('label'),search=element('input');
  search.type='search';search.placeholder='e.g. squat, 5K, mobility';
  searchLabel.append(element('span','','Find a goal'),search);
  const categoryLabel=element('label');
  categoryLabel.append(element('span','','Category'));
  const categories=element('select');categoryLabel.append(categories);
  const counts=element('p','goal-count');counts.setAttribute('role','status');
  filter.append(searchLabel,categoryLabel);
  const results=element('div','goal-results');
  const pagination=element('div','goal-pagination');
  const prev=element('button','','Previous'),next=element('button','','Next');
  prev.type=next.type='button';
  const pageStatus=element('span','','');
  pagination.append(prev,pageStatus,next);
  catalog.append(filter,counts,results,pagination);
  const method=element('details','goal-method');
  method.append(element('summary','','How overall progress is calculated'),
    element('p','','Equal-weight average of goals with a verified score, capped at 100% per goal. For higher-is-better goals: result ÷ target. For lower-is-better: target ÷ result. Range goals score 100% inside the range and compare to the nearest boundary outside it. Confirmed milestones score either 0% or 100%. Goals without a recorded result are excluded, so this is not the percentage of all goals completed. Hevy scores use the best qualifying set in the published snapshot. Adding new benchmarks changes which goals are averaged, so scores from different sets of goals are not directly comparable.'));
  root.replaceChildren(header,conditionPanel,profile,overall,status,catalog,method);
  catalog.hidden=overall.hidden=method.hidden=true;

  function card({g,best,recorded,current,score}){
    const article=element('article','goal-card');
    const intro=element('div','goal-card-head');
    const badge=element('span','goal-progress-text',score.label);
    if(score.value===100) badge.classList.add('is-complete');
    intro.append(element('h4','',g.label),badge);article.append(intro);
    if(g.direction==='milestone'){
      article.append(element('p','goal-detail',targetLabel(g)));
    }else{
      const result=fmt(current,g.unit);
      const paired=best&&g.current==null&&(g.source.metric==='load'||g.source.metric==='assistance')&&finite(best.reps);
      const list=element('dl','goal-values goal-values-pair');
      for(const [label,text] of [[g.source?'Best qualifying':'Recorded result',paired?result+' × '+num.format(best.reps)+' '+(best.reps===1?'rep':'reps'):result],['Target',targetLabel(g)]]){
        const metric=element('div');
        metric.append(element('dt','',label),element('dd','',text));list.append(metric);
      }
      article.append(list);
    }
    if(score.value==null){
      const track=element('div','goal-unscored');track.setAttribute('aria-hidden','true');article.append(track);
    }else{
      const bar=element('progress','goal-track');bar.max=100;bar.value=score.value;
      bar.setAttribute('aria-label',g.label+': '+score.label);article.append(bar);
    }
    if(recorded&&(!best||recorded.value!==best.value||recorded.reps!==best.reps)){
      const pairedLoad=['load','assistance'].includes(g.source.metric)&&finite(recorded.reps)?' × '+fmt(recorded.reps,'reps'):'';
      const units={load:'kg',assistance:'kg',distanceMeters:'m',durationSeconds:'s',reps:'reps'};
      article.append(element('p','goal-detail','Best logged set: '+fmt(recorded.value,units[g.source.metric])+pairedLoad+
        (recorded.recordedQualifies?'':' · Does not qualify')));
    }
    if(g.notes) article.append(element('p','goal-detail',g.notes));
    if(g.source){
      const date=best&&finite(Date.parse(best.date))?' · '+dateLabel.format(Date.parse(best.date)):'';
      const required=finite(g.source.repsAtLeast)?' · at least '+g.source.repsAtLeast+' reps':'';
      article.append(element('p','goal-detail',best?
        'Hevy snapshot · '+g.source.exercise+required+date:
        'No qualifying Hevy set · '+g.source.exercise+required));
    }
    return article;
  }
  function show({goals,prime=[],condition=null}){
    const hero=element('div','goal-profile-main');
    hero.append(element('p','goal-eyebrow','ULTIMATE PHYSICAL GOALS'),
      element('h3','','Strength–Physique Dominant Hybrid Tactical Generalist'),
      element('p','','Build a strong, muscular physique first: a thick chest, broad back and shoulders, a strong neck, and proportional arms and legs. Keep that build capable of strict pull-ups, running, swimming, carrying heavy loads, and moving freely.'));
    const pillars=element('dl','goal-pillars');
    for(const [label,value] of [['Prime-age target','32–35 years'],['Body composition horizon','2030'],['Training emphasis','Strength & physique first']]){
      const term=element('div');term.append(element('dt','',label),element('dd','',value));pillars.append(term);
    }
    const support=element('p','goal-detail','Running, swimming, and loaded carries support all-round capacity; mobility and recovery keep it sustainable. Calisthenics, gymnastics, parkour, and combat sports are skill tracks, not reasons to chase every target at once.');
    hero.append(pillars,support); profile.append(hero);
    if(prime.length){
      const core=element('section','goal-prime');
      core.append(element('p','goal-eyebrow','10 CORE OUTCOMES'),element('h3','','Prime-age scorecard'));
      const list=element('ul','goal-prime-list');
      for(const id of prime){
        const g=goals.find(goal=>goal.id===id);if(!g)continue;
        const row=element('li');row.append(element('strong','',g.label),element('span','',targetLabel(g)));list.append(row);
      }
      core.append(list,element('p','goal-detail','Use the scorecard to pick priorities for each training block. Exercise benchmarks are references for the exact setup, not requirements to chase all at once.'));
      profile.append(core);
    }
    profile.hidden=!profile.hasChildNodes();
    if(condition){
      scanStatus.textContent=condition.date;
      function measurementGrid(values){
        const list=element('dl','goal-condition-grid');
        for(const {label,value,detail} of values){
          const row=element('div');
          row.append(element('dt','',label),element('dd','',value));
          if(detail)row.append(element('small','',detail));
          list.append(row);
        }
        return list;
      }
      conditionPanel.append(measurementGrid(condition.summary));
      if(condition.groups?.length){
        const disclosure=element('details','goal-condition-disclosure');
        disclosure.append(element('summary','','View full scan'));
        for(const group of condition.groups){
          const section=element('section','goal-condition-section');
          section.append(element('h4','',group.name),measurementGrid(group.rows));
          disclosure.append(section);
        }
        conditionPanel.append(disclosure);
      }
      conditionPanel.append(element('p','goal-detail','Source: Evolt scan. Values and classifications are shown as reported and do not change the overall goal score.'));
    }
    const entries=goals.map(g=>{
      const view=g.source?store.series(g.source.exercise,g):null;
      const best=view?.bestQualifying;
      const current=g.current??best?.value;
      return {g,best,recorded:view?.bestRecorded,current,score:goalProgress(g,current)};
    });
    const summary=summarizeGoalProgress(entries.map(entry=>entry.score));
    const groups=new Map();
    for(const entry of entries){
      const name=entry.g.category;
      if(!groups.has(name)) groups.set(name,[]);
      groups.get(name).push(entry);
    }
    if(!entries.length){status.textContent='No published goals found.';return;}
    const label=summary.count ? percentLabel(summary.value,1)+'%' : 'Not scored';
    const head=element('div','goal-overall-head');
    head.append(element('h3','','Overall progress'),element('strong','goal-overall-value',label));
    overall.append(head,element('p','goal-overall-count',summary.count+' of '+entries.length+' goals scored · Unmeasured goals excluded'));
    if(summary.count){
      const bar=element('progress','goal-track');bar.max=100;bar.value=summary.value;bar.setAttribute('aria-label','Overall progress: '+label);overall.append(bar);
    }
    categories.replaceChildren(new Option('All categories ('+entries.length+')',''),
      ...[...groups].map(([name,list])=>new Option(name+' ('+list.length+')',name)));
    const perPage=12;
    let page=0;
    const key=text=>String(text??'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
    function renderCategory(moveFocus=false){
      const terms=key(search.value).split(' ').filter(Boolean);
      const base=categories.value?groups.get(categories.value)??[]:entries;
      const matched=base.filter(({g})=>{
        const hay=key([g.label,g.category,targetLabel(g),g.source?.exercise].join(' '));
        return terms.every(term=>hay.includes(term));
      });
      const totalPages=Math.max(1,Math.ceil(matched.length/perPage));
      page=Math.min(page,totalPages-1);
      counts.textContent=matched.length+' of '+entries.length+' goals';
      const grid=element('div','goal-grid');
      grid.append(...matched.slice(page*perPage,(page+1)*perPage).map(card));
      results.replaceChildren(matched.length?grid:element('p','goal-empty','No matching goals. Try another search or category.'));
      pageStatus.textContent='Page '+(page+1)+' of '+totalPages;
      prev.disabled=page===0;next.disabled=page+1>=totalPages;
      pagination.hidden=totalPages===1;
      if(moveFocus){counts.tabIndex=-1;counts.focus({preventScroll:true});counts.scrollIntoView({block:'start'});}
    }
    function reset(){page=0;renderCategory();}
    search.addEventListener('input',reset);categories.addEventListener('change',reset);
    prev.addEventListener('click',()=>{page--;renderCategory(true);});
    next.addEventListener('click',()=>{page++;renderCategory(true);});
    renderCategory();
    catalog.hidden=overall.hidden=method.hidden=false;status.hidden=true;
  }
  (published ? Promise.resolve(published) : loadPublishedGoals())
    .then(show)
    .catch(()=>{status.textContent='Training targets could not be loaded. Reload to try again.';});
}
