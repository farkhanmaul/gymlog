// JSON v1: sessions -> exercises -> sets. kg, reps, seconds and meters are
// numeric or null; zero is not a substitute for an unrecorded measurement.
export const metricField=Object.freeze({load:'kg',assistance:'kg',reps:'reps',durationSeconds:'seconds',distanceMeters:'meters'});
const finite=Number.isFinite;
const setTypes=new Set(['normal','warmup','dropset','failure']);

export function normalizeSet(input){
  const [kg,reps,type,seconds,meters]=Array.isArray(input)?input:
    [input?.kg,input?.reps,input?.type,input?.seconds,input?.meters];
  const measurement=(value,field)=>{
    if(value==null)return null;
    if(!finite(value)||value<0||(field==='reps'&&!Number.isInteger(value)))throw Error('Invalid workout measurement: '+field);
    return value;
  };
  if(!setTypes.has(type))throw Error('Invalid workout set type');
  return {kg:measurement(kg,'kg'),reps:measurement(reps,'reps'),type,seconds:measurement(seconds,'seconds'),meters:measurement(meters,'meters')};
}

export function normalizeSnapshot(input){
  const legacy=input?.version==null&&Array.isArray(input?.workouts);
  const rows=legacy?input.workouts:input?.sessions;
  if((!legacy&&input?.version!==1)||!Array.isArray(rows))throw Error('Expected a version 1 workout snapshot.');
  const sessions=rows.map(w=>{
    const date=w.date,durationMinutes=legacy?w.min:w.durationMinutes,exercises=legacy?w.ex:w.exercises;
    if(typeof date!=='string'||!finite(Date.parse(date))||typeof w.title!=='string'||!finite(durationMinutes)||durationMinutes<0||!Array.isArray(exercises))throw Error('Invalid workout session');
    return {date,title:w.title,durationMinutes,exercises:exercises.map(e=>{
      const sets=legacy?e.s:e.sets;
      if(typeof e.name!=='string'||!e.name.trim()||!Array.isArray(sets))throw Error('Invalid exercise entry');
      return {name:e.name,sets:sets.map(normalizeSet)};
    })};
  }).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
  return {version:1,syncedAt:input.syncedAt??null,sessions};
}

export function readMetric(set,metric){
  const value=set[metricField[metric]];
  return set.type!=='warmup'&&finite(value)&&(['load','assistance'].includes(metric)?value>=0:value>0)?value:null;
}
export function qualifies(set,source){
  if(!source||readMetric(set,source.metric)===null)return false;
  if(finite(source.repsAtLeast)&&!(set.reps!==null&&set.reps>=source.repsAtLeast))return false;
  if(finite(source.distanceAtLeast)&&!(set.meters!==null&&set.meters>=source.distanceAtLeast))return false;
  if(finite(source.loadKg)){
    const bodyweight=source.loadKg===0&&set.kg===null&&!/assist/i.test(source.exercise+' '+source.metric);
    if(!bodyweight&&!(set.kg!==null&&Math.abs(set.kg-source.loadKg)<=.0001))return false;
  }
  return true;
}
function best(items,lower=false){
  return items.reduce((a,b)=>!a||(lower?b.value<a.value:b.value>a.value)||
    (b.value===a.value&&(b.reps??0)>=(a.reps??0))?b:a,null);
}
function measurement(set,metric,date){
  const value=readMetric(set,metric);
  return value===null?null:{date,value,reps:readMetric(set,'reps'),kg:set.kg,seconds:readMetric(set,'durationSeconds'),meters:readMetric(set,'distanceMeters')};
}
export function createWorkoutStore(input){
  const data=normalizeSnapshot(input);
  const index=new Map();
  // Key by exact exercise and keep duplicate blocks in one point per session.
  for(const w of data.sessions){
    const perSession=new Map();
    for(const e of w.exercises){
      const sets=perSession.get(e.name)??[];
      for(const s of e.sets)if(Object.keys(metricField).some(m=>readMetric(s,m)!==null))sets.push(s);
      if(sets.length)perSession.set(e.name,sets);
    }
    for(const [name,sets] of perSession){
      if(!index.has(name))index.set(name,[]);
      index.get(name).push({date:w.date,sets});
    }
  }
  function series(name,goal=null){
    const entries=index.get(name)??[];
    const source=goal?.source;
    const metric=source?.metric??
      (['load','durationSeconds','distanceMeters','reps'].find(m=>entries.some(w=>w.sets.some(s=>readMetric(s,m)!==null)))??'load');
    const assisted=metric==='assistance'||(metric==='load'&&/\bassisted\b/i.test(name));
    const lower=assisted||goal?.direction==='decrease';
    const checks=source?.exercise===name;
    const points=[];
    for(const w of entries){
      const samples=w.sets.map(set=>({set,result:measurement(set,metric,w.date)})).filter(row=>row.result);
      const recorded=best(samples.map(row=>row.result),lower);
      if(!recorded)continue;
      const qualified=checks?best(samples.filter(({set})=>qualifies(set,source)).map(row=>row.result),lower):null;
      const recordedQualifies=checks&&samples.some(({set,result})=>result===recorded&&qualifies(set,source));
      points.push({...recorded,qualified,recordedQualifies,unqualified:Boolean(goal&&!recordedQualifies)});
    }
    const qualifying=points.flatMap(p=>p.qualified?[p.qualified]:[]);
    return {metric,assisted,points,bestRecorded:best(points,lower),latestRecorded:points.at(-1)??null,
      bestQualifying:best(qualifying,lower),qualifying,goal};
  }
  // Read-only compatibility for the archive's existing session/table UI.
  function legacyWorkouts(){
    return [...data.sessions].reverse().map(w=>({date:w.date,title:w.title,min:w.durationMinutes,
      ex:w.exercises.map(e=>({name:e.name,s:e.sets.map(s=>[s.kg,s.reps,s.type,s.seconds,s.meters])}))}));
  }
  return {data,names:[...index.keys()],series,legacyWorkouts};
}
