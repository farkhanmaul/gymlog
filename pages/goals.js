const key = 'gymlog.private-goals.v1';
const kinds = ['increase','decrease','range','milestone'];
const metrics = {load:0,reps:1,assistance:0,durationSeconds:3,distanceMeters:4};
const finite = Number.isFinite;
const num = new Intl.NumberFormat('en',{maximumFractionDigits:2});
const clip = n => Math.max(0,Math.min(100,n));
const fmt = (n,unit) => finite(n) ? num.format(n)+(unit==='%'?'%':unit?' '+unit:'') : 'Not entered';
const trim = (v,n=160) => typeof v==='string' ? v.trim().slice(0,n) : '';
const element = (tag,cls,value) => {
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(value!=null) node.textContent=value;
  return node;
};

export function normalizeGoals(input) {
  if(input?.version!==1 || !Array.isArray(input.goals) || input.goals.length>300) throw Error('Use a version 1 Gym Log goals file with up to 300 goals.');
  const ids=new Set();
  const goals=input.goals.map((g,i)=>{
    const id=trim(g?.id,72), label=trim(g?.label), direction=g?.direction;
    if(!id||!label||!kinds.includes(direction)||ids.has(id)) throw Error('Goal '+(i+1)+' needs an English label, unique ID and valid direction.');
    ids.add(id);
    const goal={id,label,direction,category:trim(g.category)||'Other goals',unit:trim(g.unit,22),notes:trim(g.notes,500),targetText:trim(g.targetText,500)};
    for(const field of ['baseline','current','min','max','target']){
      if(g[field]==null) continue;
      if(!finite(g[field])) throw Error(label+': '+field+' must be a number.');
      goal[field]=g[field];
    }
    if(direction==='range'&&(!finite(goal.min)||!finite(goal.max)||goal.min>goal.max)) throw Error(label+': enter valid min and max values.');
    if(direction!=='range'&&direction!=='milestone'&&!finite(goal.target)) throw Error(label+': enter a numeric target.');
    if(direction==='milestone'){
      goal.target=1;
      if(g.completed===true||goal.current===1) goal.completed=true;
      delete goal.current;delete goal.baseline;
    }
    if(direction==='decrease'&&g.strict===true) goal.strict=true;
    if(direction==='increase'&&goal.target>0&&g.proportionToTarget===true) goal.proportionToTarget=true;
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
        if(!best||(source.metric==='assistance'?value<best.value:value>best.value)||(value===best.value&&(w.date??'')>(best.date??''))) best={value,date:w.date};
      }
    }
  }
  return best;
}

export function goalProgress(goal,current){
  if(goal.direction==='milestone') return goal.completed ? {value:100,label:'Completed'} : {value:null,label:'Not logged as complete'};
  if(!finite(current)) return {value:null,label:'No current measurement'};
  const baseline=goal.baseline;
  const range=goal.direction==='range';
  const met=range?current>=goal.min&&current<=goal.max:goal.direction==='increase'?current>=goal.target:goal.strict?current<goal.target:current<=goal.target;
  if(!finite(baseline)){
    if(goal.proportionToTarget&&goal.direction==='increase'&&goal.target>0&&current>=0){
      const raw=Math.round(current/goal.target*100);
      return {value:clip(raw),label:raw+'% of target'};
    }
    return {value:null,label:met?'Target met · no baseline':'Add a baseline for % progress'};
  }
  const low=range?goal.min:goal.target, high=range?goal.max:goal.target;
  const baseDistance=range?Math.max(low-baseline,baseline-high,0):goal.direction==='increase'?low-baseline:baseline-high;
  const currentDistance=range?Math.max(low-current,current-high,0):goal.direction==='increase'?low-current:current-high;
  if(baseDistance===0&&goal.strict&&baseline===goal.target) return met?{value:100,label:'Target met'}:{value:null,label:'Not below target'};
  if(baseDistance<=0) return met ? {value:100,label:'Target maintained'} : {value:null,label:'Outside target · baseline already met it'};
  const progress=clip(Math.min(met?100:99,Math.round((1-currentDistance/baseDistance)*100)));
  return {value:progress,label:progress+'% from baseline'};
}

const empty=()=>({version:1,profile:{},goals:[]});
const template={version:1,profile:{title:'My training goals',description:'A personal goal tracker.',horizon:'Long-term'},goals:[
  {id:'strength-example',label:'Example strength goal',category:'Strength',unit:'kg',direction:'increase',target:50,proportionToTarget:true,notes:'Replace this example with your own exercise and target.'},
  {id:'range-example',label:'Example target range',category:'Measurements',unit:'cm',direction:'range',min:30,max:35},
  {id:'milestone-example',label:'Example skill milestone',category:'Skills',direction:'milestone',target:1,targetText:'Describe what completion looks like.'}
]};
const dateLabel = new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'Asia/Jakarta'});
const targetLabel = g => g.direction==='milestone' ? (g.targetText||'Complete milestone') :
  (g.direction==='range'?fmt(g.min,'')+'–'+fmt(g.max,g.unit): (g.direction==='decrease'?(g.strict?'< ':'≤ '):'≥ ')+fmt(g.target,g.unit));

export function mountGoals({root,workouts=[]}){
  const cssHref=new URL('./goals.css',import.meta.url).href;
  if(![...document.styleSheets].some(sheet=>sheet.href===cssHref)&&!document.querySelector('link[data-gymlog-goals]')){
    const css=element('link');
    css.rel='stylesheet';css.href=cssHref;css.dataset.gymlogGoals='';
    document.head.append(css);
  }

  root.classList.add('goal-console');
  root.setAttribute('aria-labelledby','goal-console-title');
  const header=element('header','goal-head');
  const headings=element('div');
  const title=element('h2','','Goals & Progress');title.id='goal-console-title';
  headings.append(element('p','goal-eyebrow','04 / GOAL TERMINAL'),title);
  const visibility=element('span','goal-private','LOCAL ONLY');
  header.append(headings,visibility);
  const privacy=element('p','goal-privacy','Imported goals and measurements stay in this browser.');
  let sharedGoals=null, localOverride=false;
  const profile=element('div','goal-profile');
  const tools=element('div','goal-tools');
  const load=element('label','goal-import');
  load.append(element('span','','Import goals JSON'));
  const input=element('input');input.type='file';input.accept='.json,application/json';load.append(input);
  const button=(text,fn)=>{
    const b=element('button','goal-button',text);b.type='button';b.addEventListener('click',fn);return b;
  };
  function download(data,name){
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));
    const anchor=element('a');anchor.href=url;anchor.download=name;anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  const exportBtn=button('Export my goals',()=>download(data,'gym-log-private-goals.json'));
  const clearBtn=button('Clear this browser',()=>{
    if(!confirm('Remove all goal definitions and measurements from this browser? This does not change your workout history.')) return;
    try{
      localStorage.removeItem(key); localOverride=false; data=sharedGoals??empty(); render();
      status.textContent=sharedGoals?'Local changes cleared. Showing published targets.':'Private goals cleared.';
    }
    catch{status.textContent='This browser blocked removal.';}
  });
  tools.append(load,button('Download template',()=>download(template,'gym-log-goals-template.json')),exportBtn,clearBtn);
  const status=element('p','goal-status');
  status.setAttribute('role','status');
  const filter=element('div','goal-filter');
  const categoryLabel=element('label');
  categoryLabel.append(element('span','','Goal category'));
  const categories=element('select');categoryLabel.append(categories);
  const counts=element('p','goal-count');
  counts.setAttribute('role','status');
  filter.append(categoryLabel,counts);
  const results=element('div','goal-results');
  const method=element('details','goal-method');
  method.append(element('summary','','How the percentage is calculated'),element('p','','A baseline is your measured starting point. Baseline progress is the fraction of the starting gap closed, capped at 0–100%. For a goal with a target range, entering the range closes the gap. Some performance goals use the current result divided by the target instead, explicitly labeled “% of target.” Missing measurements are not scored. Milestones use manual completion; no overall score is inferred.'));
  root.replaceChildren(header,privacy,profile,tools,status,filter,results,method);
  let data=empty();
  try{
    const saved=localStorage.getItem(key);
    if(saved){data=normalizeGoals(JSON.parse(saved));localOverride=true;}
  }catch{status.textContent='Saved goals could not be loaded in this browser.';}
  let stored=true;
  function save(next){
    data=next; localOverride=true;
    try{localStorage.setItem(key,JSON.stringify(next));stored=true;}
    catch{stored=false;}
  }
  input.addEventListener('change',async()=>{
    const file=input.files?.[0];
    input.value='';
    if(!file) return;
    if(file.size>256*1024){status.textContent='Use a JSON file no larger than 256 KB.';return;}
    try{
      const next=normalizeGoals(JSON.parse(await file.text()));
      if(localOverride&&data.goals.length&&!confirm('Replace the private goals in this browser? Export first if you want a backup.')) return;
      save(next);render();
      status.textContent='Imported '+next.goals.length+' goals. '+(stored?'Saved only in this browser.':'Browser storage is blocked; changes last until this page closes.');
    }catch(err){status.textContent='Could not import the file. '+err.message;}
  });
  const editField=(label,value)=>{
    const wrapper=element('label');wrapper.append(element('span','',label));
    const control=element('input');control.type='number';control.step='any';control.inputMode='decimal';
    if(finite(value)) control.value=value;
    wrapper.append(control);return {wrapper,control};
  };
  function card(g){
    const a=element('article','goal-card');
    const intro=element('div','goal-card-head');
    const heading=element('h4','',g.label);
    const best=bestGoalMeasurement(workouts,g.source);
    const current=g.direction==='milestone'?null:g.current??best?.value;
    const p=goalProgress(g,current);
    const badge=element('span','goal-progress-text',p.label);
    if(p.value===100) badge.classList.add('is-complete');
    intro.append(heading,badge);a.append(intro);
    if(g.direction!=='milestone'){
      const metricsList=element('dl','goal-values');
      for(const [label,val] of [['Baseline',fmt(g.baseline,g.unit)],['Current',fmt(current,g.unit)],['Target',targetLabel(g)]]){
        const metric=element('div');metric.append(element('dt','',label),element('dd','',val));
        metricsList.append(metric);
      }
      a.append(metricsList);
    }else a.append(element('p','goal-detail',targetLabel(g)));
    if(p.value!=null){
      const bar=element('progress','goal-track');bar.max=100;bar.value=p.value;bar.setAttribute('aria-label',g.label+': '+p.label);a.append(bar);
    }else{
      const track=element('div','goal-unscored');track.setAttribute('aria-hidden','true');a.append(track);
    }
    if(g.targetText&&g.direction!=='milestone') a.append(element('p','goal-detail',g.targetText));
    if(g.notes) a.append(element('p','goal-detail',g.notes));
    if(g.source){
      const asOf=best&&finite(Date.parse(best.date))?' · '+dateLabel.format(Date.parse(best.date)):'';
      const rule=(finite(g.source.repsAtLeast)?' · at least '+g.source.repsAtLeast+' reps':'')+(finite(g.source.loadKg)?' · at '+fmt(g.source.loadKg,'kg'):'');
      a.append(element('p','goal-detail',finite(g.current)?'Source: manual override':best?
        'Source: best qualifying set in the Hevy snapshot · '+g.source.exercise+rule+asOf:
        'No qualifying set in the Hevy snapshot · '+g.source.exercise+rule));
    }

    const edit=element('details','goal-edit');
    edit.append(element('summary','',g.direction==='milestone'?'Log milestone':'Edit measurements'));
    const form=element('form','goal-editor');
    let checked,base,latest;
    if(g.direction==='milestone'){
      const caption=element('label','goal-checkbox');
      checked=element('input');checked.type='checkbox';checked.checked=!!g.completed;
      caption.append(checked,element('span','','Mark milestone complete'));
      form.append(caption);
    }else{
      base=editField('Baseline',g.baseline);latest=editField(g.source?'Manual current (optional)':'Current',g.current);
      form.append(base.wrapper,latest.wrapper);
    }
    const submit=element('button','goal-button','Save');submit.type='submit';form.append(submit);
    form.addEventListener('submit',ev=>{
      ev.preventDefault();
      const next={...g};
      if(checked) next.completed=checked.checked;
      else for(const [key,field] of [['baseline',base],['current',latest]]){
        if(!field.control.value) delete next[key];
        else if(finite(field.control.valueAsNumber)) next[key]=field.control.valueAsNumber;
        else {status.textContent='Enter a valid number or leave the field blank.';return;}
      }
      save({...data,goals:data.goals.map(old=>old.id===g.id?next:old)});
      const replacement=card(next);a.replaceWith(replacement);
      replacement.querySelector('summary')?.focus({preventScroll:true});
      status.textContent=stored?'Saved in this browser.':'Browser storage is blocked; changes last until this page closes.';
    });
    edit.append(form);a.append(edit);
    return a;
  }
  categories.addEventListener('change',render);
  function render(){
    const {title,description,horizon}=data.profile;
    profile.replaceChildren();
    if(title||description||horizon){
      const h=element('h3','',title||'My training profile');
      profile.append(h);
      if(horizon) profile.append(element('p','goal-horizon',horizon));
      if(description) profile.append(element('p','',description));
    }
    profile.hidden=!profile.hasChildNodes();
    visibility.textContent=sharedGoals&&!localOverride?'PUBLIC TARGETS':'LOCAL ONLY';
    privacy.textContent=sharedGoals
      ? 'Published targets are visible to everyone. Any edits, imports, and manually entered measurements stay in this browser.'
      : 'Imported goals and measurements stay in this browser.';
    filter.hidden=exportBtn.hidden=data.goals.length===0;
    clearBtn.hidden=!localOverride;
    results.replaceChildren();
    if(!data.goals.length){
      const start=element('div','goal-empty');
      start.append(element('h3','','Load a goals file to get started'),element('p','','Use your own goals JSON, or download the example template. Add measurements as you take them to see progress toward each target.'));
      results.append(start);
      return;
    }
    const groups=new Map();
    for(const g of data.goals){
      if(!groups.has(g.category)) groups.set(g.category,[]);
      groups.get(g.category).push(g);
    }
    const selected=categories.value;
    categories.replaceChildren(...[...groups].map(([name,items])=>new Option(name+' ('+items.length+')',name)));
    if(groups.has(selected)) categories.value=selected;
    const groupName=categories.value;
    counts.textContent='Showing '+groups.get(groupName).length+' of '+data.goals.length+' goals';
    for(const [label,goals] of groups){
      if(label!==groupName) continue;
      const group=element('section','goal-group');
      group.append(element('h3','',label));
      const grid=element('div','goal-grid');
      grid.append(...goals.map(card));
      group.append(grid);results.append(group);
    }
  }
  render();
  // Optional static defaults. Never upload local data or send it in this request.
  fetch(new URL('./published-goals.json',import.meta.url),{credentials:'omit'})
    .then(response=>response.ok?response.json():null)
    .then(payload=>{
      if(!payload) return;
      sharedGoals=normalizeGoals(payload);
      if(!localOverride) data=sharedGoals;
      render();
    }).catch(()=>{ /* The local-only tracker remains usable. */ });
}
