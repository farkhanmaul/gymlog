const date = new Intl.DateTimeFormat('en-GB', { day:'2-digit', month:'short', year:'numeric', timeZone:'Asia/Jakarta' });
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits:2 });
const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits:0 });
const plural = (count,word) => integer.format(count)+' '+word+(count===1?'':'s');
const dash='—';
const columns = [['Set',()=>null],['Reps', s=>Number.isFinite(s[1])?integer.format(s[1]):dash],['Load',s=>Number.isFinite(s[0])?number.format(s[0])+' kg':dash],['Time',s=>Number.isFinite(s[3])?formatTime(s[3]):dash],['Distance',s=>Number.isFinite(s[4])?number.format(s[4])+' m':dash],['Type',s=>({normal:'Working',warmup:'Warm-up',dropset:'Drop set',failure:'Failure'})[s[2]]||dash]];
let archiveCount=0;
const formatTime = seconds => Math.floor(seconds/60)+'m '+String(Math.floor(seconds%60)).padStart(2,'0')+'s';

export function mountHistory({ root, getWorkouts }){
  const doc=root.ownerDocument;
  const groupName='workout-archive-'+(++archiveCount);
  if(!doc.getElementById('workout-archive-css')){
    const css=doc.createElement('link');
    css.id='workout-archive-css';css.rel='stylesheet';
    css.href=new URL('./history.css?v=show-count1',import.meta.url);
    doc.head.append(css);
  }
  const node=(tag,text,className)=>{
    const el=doc.createElement(tag);
    if(text!=null) el.textContent=String(text);
    if(className)el.className=className;
    return el;
  };
  const fragment=doc.createDocumentFragment();
  const header=node('div',null,'archive-heading');
  const intro=node('div',null,'archive-intro');
  intro.append(node('p','03 / SESSION ARCHIVE','arc-section-label'),node('h2','Workout history'),node('p','Open a session for exercise and set details.','archive-subtitle'));
  const label=node('label','Search sessions or exercises','archive-search');
  const search=node('input');search.id='query';search.type='search';search.placeholder='e.g. squat';search.autocomplete='off';
  label.append(search);
  const controls=node('div',null,'archive-controls');
  const showGroup=node('div',null,'archive-show');
  const showLabel=node('label','Show');showLabel.htmlFor='archive-show-count';
  const show=node('select');show.id='archive-show-count';
  for(const count of ['20','50','100','all']){
    const choice=node('option',count==='all'?'All':count);
    choice.value=count;
    show.append(choice);
  }
  show.value='20';
  show.setAttribute('aria-controls','history');
  showGroup.append(showLabel,show);controls.append(label,showGroup);header.append(intro,controls);
  const list=node('div',null,'archive-list');list.id='history';
  const resultText=node('p',null,'archive-count');resultText.id='archive-count';resultText.setAttribute('role','status');
  fragment.append(header,resultText,list);
  root.classList.add('workout-archive');
  root.replaceChildren(fragment);

  function setTable(exercise){
    const group=node('section',null,'archive-exercise');
    const sets=exercise.s||[];
    const name=node('h3',exercise.name);
    const head=node('header',null,'archive-exercise-head');
    head.append(name,node('span',plural(sets.length,'set')));
    group.append(head);
    if(!sets.length){group.append(node('p','No sets recorded.','archive-empty-sets'));return group;}
    const active=columns.filter(([name,display])=>name==='Set'||sets.some(s=>display(s)!==dash));
    const wrapper=node('div',null,'archive-table-wrap');
    const table=node('table',null,'archive-table');
    table.append(node('caption','Set breakdown: '+exercise.name,'archive-sr-only'));
    const thead=node('thead'),tbody=node('tbody'),row=node('tr');
    for(const [name] of active){const cell=node('th',name);cell.scope='col';row.append(cell);}
    thead.append(row);
    sets.forEach((s,i)=>{
      const entry=node('tr');
      const index=node('th',String(i+1).padStart(2,'0'));index.scope='row';entry.append(index);
      for(const [name,display] of active.slice(1)){
        const shown=display(s);
        entry.append(node('td',shown,name==='Type'&&shown!=='Working'&&shown!==dash?'archive-set-type':null));
      }
      tbody.append(entry);
    });
    table.append(thead,tbody);wrapper.append(table);group.append(wrapper);
    return group;
  }

  function session(workout){
    const details=node('details',null,'archive-session');
    details.setAttribute('name',groupName);
    const summary=node('summary',null,'archive-row');
    const day=node('time',Number.isFinite(Date.parse(workout.date))?date.format(new Date(workout.date)):'Unknown date','archive-date');
    if(Number.isFinite(Date.parse(workout.date))) day.dateTime=workout.date;
    const exercises=workout.ex||[];
    const sets=exercises.reduce((sum,e)=>sum+(e.s?.length||0),0);
    const headline=node('span',workout.title||'Untitled session','archive-title');
    const metrics=node('span',null,'archive-session-metrics');
    metrics.append(node('span',Number.isFinite(workout.min)?integer.format(workout.min)+' min':dash,'archive-length'),node('span',plural(exercises.length,'exercise')),node('span',plural(sets,'set')));
    const chevron=node('span','+','archive-chevron');chevron.setAttribute('aria-hidden','true');
    summary.append(day,headline,metrics,chevron);details.append(summary);
    // Build set tables only when opened; the disclosure remains native.
    details.addEventListener('toggle',()=>{
      if(!details.open)return;
      // Fallback for older browsers without native grouped details.
      list.querySelectorAll('details[open]').forEach(other=>{
        if(other!==details)other.open=false;
      });
      if(details.querySelector('.archive-detail'))return;
      const body=node('div',null,'archive-detail');
      if(exercises.length){for(const exercise of exercises)body.append(setTable(exercise));}
      else body.append(node('p','No exercises recorded.','archive-empty-sets'));
      details.append(body);
    });
    return details;
  }

  function render(){
    const words=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filtered=getWorkouts().filter(w=>{
      if(!words.length)return true;
      const text=[w.title,...(w.ex||[]).map(e=>e.name)].join(' ').toLowerCase();
      return words.every(word=>text.includes(word));
    });
    const limit=show.value==='all'?filtered.length:Number(show.value);
    const rows=filtered.slice(0,limit).map(session);
    list.replaceChildren(...(rows.length?rows:[node('p',words.length?'No sessions match your search.':'No sessions in this period.','archive-empty')]));
    resultText.textContent='Showing '+integer.format(rows.length)+' of '+plural(filtered.length,'session');
  }
  search.addEventListener('input',render);
  show.addEventListener('change',render);
  render();
  return {refresh:render};
}
