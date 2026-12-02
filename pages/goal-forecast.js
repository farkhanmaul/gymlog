// Estimate future comparable exercise exposures, never calendar time.
const DAY=86400000;
function quartile(values,f){
  const sorted=[...values].sort((a,b)=>a-b);
  const p=(sorted.length-1)*f;
  const i=Math.floor(p);
  return sorted[i]+(sorted[Math.ceil(p)]-sorted[i])*(p-i);
}
export function estimateGoalSessions(points,goal){
  if(!Array.isArray(points)||!goal||!Number.isFinite(goal.target)||!['increase','decrease'].includes(goal.direction)) return null;
  const sign=goal.direction==='decrease'?-1:1;
  const target=sign*goal.target;
  const now=goal.asOf==null?Date.now():new Date(goal.asOf).getTime();
  if(!Number.isFinite(now)) return null;
  const eps=1e-7;
  const history=[];
  const byDay=new Map();
  for(const p of points){
    if(!p||!Number.isFinite(p.value)||p.date==null) continue;
    const time=new Date(p.date).getTime();
    if(!Number.isFinite(time)||time>now) continue;
    const score=sign*p.value;
    if(goal.strict===true?score>target+eps:score>=target-eps) return null;
    history.push({time,score});
    if(now-time>120*DAY) continue;
    const day=Math.floor(time/DAY);
    const old=byDay.get(day);
    const setup=p.setup??null;
    if(!old) byDay.set(day,{time,score,setup,mixed:false});
    else{
      if(setup!==old.setup) old.mixed=true;
      if(score>old.score){old.score=score;old.time=time;}
    }
  }
  const recent=[...byDay.values()].sort((a,b)=>a.time-b.time).slice(-12);
  if(recent.length<6||recent.some(p=>p.mixed||p.setup!==recent[0].setup)) return null;
  const last=recent.at(-1);
  if(now-last.time>42*DAY||last.time-recent[0].time<14*DAY) return null;
  const values=recent.map(p=>p.score);
  const deltas=values.slice(1).map((v,i)=>v-values[i]);
  const gains=deltas.filter(n=>n>eps);
  const drops=deltas.filter(n=>n< -eps);
  if(gains.length<2||drops.length>1||!deltas.slice(-2).some(n=>n>eps)) return null;
  if(history.some(p=>p.score>last.score+eps)) return null;
  let high=values[0], records=0;
  for(const v of values.slice(1)) if(v>high+eps){high=v;records++;}
  if(records<2) return null;
  const typical=quartile(gains,.5);
  if(drops.some(n=>-n>typical+eps)||Math.max(...gains)>2.5*typical+eps) return null;
  const slopes=[];
  for(let i=0;i<values.length-2;i++) for(let j=i+2;j<values.length;j++) slopes.push((values[j]-values[i])/(j-i));
  const slow=quartile(slopes,.25);
  const fast=quartile(slopes,.75);
  if(slow<=eps||fast/slow>3) return null;
  const gap=target-last.score;
  if(gap<=eps) return null;
  // Widen recent rates. Don't extrapolate beyond the observation count.
  const lower=Math.max(1,Math.ceil(gap/(fast*1.2)));
  const upper=Math.max(lower+1,Math.ceil(gap/(slow*.75)));
  return upper<=recent.length?{lower,upper}:null;
}
