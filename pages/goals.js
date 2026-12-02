const kinds = ['increase','decrease','range','milestone'];
const metrics = {load:0,reps:1,assistance:0,durationSeconds:3,distanceMeters:4};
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
  if(input?.version!==1 || !Array.isArray(input.goals) || input.goals.length>300) throw Error('Expected a version 1 goals document with up to 300 targets.');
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
    if(direction==='decrease'&&g.strict===true) goal.strict=true;
    if(direction!=='milestone'&&g.source!=null){
      const s=g.source;
      const exercise=trim(s?.exercise), metric=s?.metric;
      if(!exercise||!Object.hasOwn(metrics,metric)) throw Error(label+': invalid exercise source.');
      goal.source={exercise,metric};
      for(const field of ['repsAtLeast','loadKg']){
        if(s[field]==null) continue;
        if(!finite(s[field])||s[field]<0||(field==='repsAtLeast'&&!Number.isInteger(s[field]))) throw Error(label+': invalid source '+field+'.');
        goal.source[field]=s[field];
      }
    }
    return goal;
  });
  const profile={};
  for(const field of ['title','description','horizon']) profile[field]=trim(input.profile?.[field],field==='description'?800:160);
  return {version:1,profile,goals};
}

export function bestGoalMeasurement(workouts,source){
  if(!source||!Object.hasOwn(metrics,source.metric)) return null;
  let best=null;
  for(const w of workouts){
    for(const e of w.ex??[]){
      if(e.name!==source.exercise) continue;
      for(const s of e.s??[]){
        if(s[2]==='warmup') continue;
        if(finite(source.repsAtLeast)&&(!finite(s[1])||s[1]<source.repsAtLeast)) continue;
        if(finite(source.loadKg)&&(!finite(s[0])||Math.abs(s[0]-source.loadKg)>.0001)) continue;
        const value=s[metrics[source.metric]];
        if(!finite(value)||value<0) continue;
        const reps=finite(s[1])&&s[1]>0?s[1]:null;
        const better=best&&(source.metric==='assistance'?value<best.value:value>best.value);
        const betterTie=best&&value===best.value&&((reps??0)>(best.reps??0)||
          ((reps??0)===(best.reps??0)&&(w.date??'')>(best.date??'')));
        if(!best||better||betterTie) best={value,reps,date:w.date};
      }
    }
  }
  return best;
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
  return fetch(new URL('./published-goals.json',import.meta.url),{credentials:'omit'})
    .then(response=>{if(!response.ok) throw Error('Goals unavailable');return response.json();})
    .then(normalizeGoals);
}

export function mountGoals({root,workouts=[],published=null,excludeIds=new Set()}){
  const cssHref=new URL('./goals.css?v=readonly',import.meta.url).href;
  if(!document.querySelector('link[data-gymlog-goals]')){
    const css=element('link'); css.rel='stylesheet';css.href=cssHref;css.dataset.gymlogGoals='';
    document.head.append(css);
  }
  root.classList.add('goal-console');
  root.setAttribute('aria-labelledby','goal-console-title');
  const header=element('header','goal-head');
  const headings=element('div');
  const title=element('h2','','Other Goals'); title.id='goal-console-title';
  headings.append(element('p','goal-eyebrow','04 / GOAL TERMINAL'),title);
  header.append(headings,element('span','goal-private','PUBLIC TARGETS'));
  const profile=element('div','goal-profile');
  const overall=element('section','goal-overall');
  const status=element('p','goal-status','Loading training targets…');status.setAttribute('role','status');
  const filter=element('div','goal-filter');
  const categoryLabel=element('label');
  categoryLabel.append(element('span','','Goal category'));
  const categories=element('select');categoryLabel.append(categories);
  const counts=element('p','goal-count');counts.setAttribute('role','status');
  filter.append(categoryLabel,counts);
  const results=element('div','goal-results');
  const method=element('details','goal-method');
  method.append(element('summary','','How overall progress is calculated'),
    element('p','','Equal-weight average of goals with a verified score, capped at 100% per goal. For higher-is-better goals: result ÷ target. For lower-is-better: target ÷ result. Range goals score 100% inside the range and compare to the nearest boundary outside it. Confirmed milestones score either 0% or 100%. Goals without a recorded result are excluded, so this is not the percentage of all goals completed. Hevy scores use the best qualifying set in the published snapshot.'));
  root.replaceChildren(header,profile,overall,status,filter,results,method);
  filter.hidden=overall.hidden=method.hidden=true;

  function card({g,best,current,score}){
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
      for(const [label,text] of [['Best recorded',paired?result+' × '+num.format(best.reps)+' '+(best.reps===1?'rep':'reps'):result],['Target',targetLabel(g)]]){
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
  function show({profile:bio,goals}){
    if(bio.title) profile.append(element('h3','',bio.title));
    if(bio.horizon) profile.append(element('p','goal-horizon',bio.horizon));
    if(bio.description) profile.append(element('p','',bio.description));
    profile.hidden=!profile.hasChildNodes();
    const entries=goals.map(g=>{
      const best=bestGoalMeasurement(workouts,g.source);
      const current=g.current??best?.value;
      return {g,best,current,score:goalProgress(g,current)};
    });
    const summary=summarizeGoalProgress(entries.map(entry=>entry.score));
    const remaining=entries.filter(entry=>!excludeIds.has(entry.g.id));
    const groups=new Map();
    for(const entry of remaining){
      const name=entry.g.category;
      if(!groups.has(name)) groups.set(name,[]);
      groups.get(name).push(entry);
    }
    if(!entries.length){status.textContent='No published goals found.';return;}
    const label=summary.count ? percentLabel(summary.value,1)+'%' : 'Not scored';
    const head=element('div','goal-overall-head');
    head.append(element('h3','','Overall progress'),element('strong','goal-overall-value',label));
    overall.append(head,element('p','goal-overall-count',summary.count+' of '+entries.length+' goals scored · Unmeasured goals excluded'));
    if(excludeIds.size){
      const link=element('a','', 'View exercise targets in Progress'); link.href='#progres'; overall.append(link);
    }
    if(summary.count){
      const bar=element('progress','goal-track');bar.max=100;bar.value=summary.value;bar.setAttribute('aria-label','Overall progress: '+label);overall.append(bar);
    }
    categories.replaceChildren(...[...groups].map(([name,list])=>new Option(name+' ('+list.length+')',name)));
    function renderCategory(){
      const resultsInCategory=groups.get(categories.value)??[];
      counts.textContent='Showing '+resultsInCategory.length+' of '+remaining.length+' other goals';
      const section=element('section','goal-group');
      section.append(element('h3','',categories.value));
      const grid=element('div','goal-grid');
      grid.append(...resultsInCategory.map(card));section.append(grid);results.replaceChildren(section);
    }
    categories.addEventListener('change',renderCategory);renderCategory();
    filter.hidden=overall.hidden=method.hidden=false;status.hidden=true;
  }
  (published ? Promise.resolve(published) : loadPublishedGoals())
    .then(show)
    .catch(()=>{status.textContent='Training targets could not be loaded. Reload to try again.';});
}
