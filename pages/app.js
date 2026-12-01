function renderDashboard(workoutData, workoutSyncedAt){
const $ = id => document.getElementById(id);
const workouts = [...workoutData].sort((a,b) => Date.parse(b.date) - Date.parse(a.date));
const dateFormat = new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeZone:'Asia/Jakarta'});
const monthFormat = new Intl.DateTimeFormat('id-ID',{month:'short',timeZone:'Asia/Jakarta'});
const monthKey = new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',timeZone:'Asia/Jakarta'});
const number = new Intl.NumberFormat('id-ID',{maximumFractionDigits:1});
const pageSize = 8;
let page = 0;
const latest = Date.parse(workouts[0]?.date);
$('snapshot').textContent = workouts.length ? 'Latihan terakhir · ' + dateFormat.format(latest) : 'Belum ada latihan tersinkron';
$('synced').textContent = 'Sinkronisasi Hevy · ' + (workoutSyncedAt ? new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'}).format(new Date(workoutSyncedAt)) + ' WIB' : 'waktu belum tercatat');
const names = [...new Set(workouts.flatMap(w => w.ex.filter(e => e.s.some(s => s[0] > 0 && s[2] !== 'warmup')).map(e => e.name)))].sort();
$('lift').replaceChildren();
for(const name of names) $('lift').add(new Option(name,name));
$('lift').value = names.includes('Lateral Raise (Dumbbell)') ? 'Lateral Raise (Dumbbell)' : names[0];
function selectedWorkouts(){
  const value = $('period').value;
  return value === 'all' ? workouts : workouts.filter(w => Date.parse(w.date) >= latest - Number(value)*86400000);
}
function element(tag,text,className){
  const el = document.createElement(tag);
  if(text) el.textContent = text;
  if(className) el.className = className;
  return el;
}
const canvas = $('chart');
const chartCaption = $('chartCaption');
const chartWrap = element('div');
chartWrap.style.cssText = 'position:relative;margin-top:14px';
canvas.before(chartWrap);
chartWrap.append(canvas);
canvas.style.cssText = 'display:block;width:100%;height:clamp(210px,26vw,278px);margin:0;touch-action:pan-y';
canvas.tabIndex = 0;
canvas.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight Home End');
const stats = element('dl');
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
const minimum = addStat('Beban minimum');
const maximum = addStat('Beban maksimum');
chartWrap.before(stats);
const hover = element('div');
hover.hidden = true;
hover.setAttribute('aria-hidden','true');
hover.style.cssText = 'position:absolute;top:12px;pointer-events:none;background:#194634;color:#fff;border-radius:7px;padding:7px 10px;font-size:.81rem;white-space:nowrap;max-width:100%;box-shadow:0 4px 14px #18352822';
chartWrap.append(hover);
chartCaption.setAttribute('aria-live','polite');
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
  const lift = $('lift').value;
  assisted = lift.includes('(Assisted)');
  const sessions = selectedWorkouts().slice().reverse().flatMap(w => {
    const weights = w.ex.filter(e => e.name === lift).flatMap(e => e.s.filter(s => Number.isFinite(s[0]) && s[2] !== 'warmup').map(s => s[0]));
    return weights.length ? [{date:w.date,weights,kg:assisted ? Math.min(...weights) : Math.max(...weights)}] : [];
  });
  points = sessions;
  selection = -1;
  hover.hidden = true;
  const weights = sessions.flatMap(p => p.weights);
  minimum.title.textContent = assisted ? 'Bantuan minimum' : 'Beban minimum';
  maximum.title.textContent = assisted ? 'Bantuan maksimum' : 'Beban maksimum';
  minimum.value.textContent = weights.length ? number.format(Math.min(...weights))+' kg' : '—';
  maximum.value.textContent = weights.length ? number.format(Math.max(...weights))+' kg' : '—';
  canvas.hidden = !points.length;
  baseCaption = points.length ? (assisted ? 'Bantuan terendah' : 'Beban tertinggi')+' per sesi · '+points.length+' sesi · Set pemanasan dikecualikan.' : 'Tidak ada set berbeban di periode ini.';
  chartCaption.textContent = baseCaption;
  canvas.setAttribute('aria-label',lift+' · '+baseCaption+' Gunakan tombol panah untuk memilih sesi.');
  tween?.kill();
  animation.progress = 1;
  if(!points.length) return;
  if(animate && gsap && !reducedMotion.matches){
    animation.progress = 0;
    tween = gsap.to(animation,{progress:1,duration:.55,ease:'power2.out',onUpdate:paintChart});
  }
  paintChart();
}
function paintChart(){
  if(!points.length) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if(!width || !height) return;
  const dpi = Math.min(window.devicePixelRatio || 1,2);
  const pixels = [Math.round(width*dpi),Math.round(height*dpi)];
  if(canvas.width !== pixels[0] || canvas.height !== pixels[1]){
    canvas.width = pixels[0];
    canvas.height = pixels[1];
  }
  const ctx = canvas.getContext('2d');
  if(!ctx) return;
  ctx.setTransform(dpi,0,0,dpi,0,0);
  ctx.clearRect(0,0,width,height);
  const high = Math.max(1,...points.map(p => p.kg))*1.12;
  const bottom = height-27;
  const left = 42;
  const right = width-10;
  const first = Date.parse(points[0].date);
  const span = Date.parse(points.at(-1).date)-first;
  const x = p => span ? left+(Date.parse(p.date)-first)/span*(right-left) : (left+right)/2;
  const y = kg => bottom-kg/high*(bottom-18);
  geometry = {width,x};
  ctx.font = '12px system-ui';
  ctx.fillStyle = '#4d6056';
  ctx.strokeStyle = '#d8e1da';
  ctx.lineWidth = 1;
  for(let i=0;i<=4;i++){
    const kg = high*i/4;
    const yy = y(kg);
    ctx.fillText(number.format(kg),1,yy+4);
    ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();
  }
  ctx.fillText(dateFormat.format(first),left,height-5);
  if(span && width>250){
    ctx.textAlign='right';
    ctx.fillText(dateFormat.format(first+span),right,height-5);
    ctx.textAlign='left';
  }
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,left+(right-left)*animation.progress+6,bottom+5);ctx.clip();
  if(points.length>1){
    const gradient = ctx.createLinearGradient(0,18,0,bottom);
    gradient.addColorStop(0,'#3c896342');
    gradient.addColorStop(1,'#3c896303');
    ctx.beginPath();
    ctx.moveTo(x(points[0]),bottom);
    points.forEach(p => ctx.lineTo(x(p),y(p.kg)));
    ctx.lineTo(x(points.at(-1)),bottom);ctx.closePath();
    ctx.fillStyle=gradient;ctx.fill();
  }
  ctx.strokeStyle='#1e684e';ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.beginPath();
  points.forEach((p,i) => i ? ctx.lineTo(x(p),y(p.kg)) : ctx.moveTo(x(p),y(p.kg)));
  ctx.stroke();
  ctx.fillStyle='#1e684e';
  for(const p of points){ctx.beginPath();ctx.arc(x(p),y(p.kg),3,0,Math.PI*2);ctx.fill();}
  ctx.restore();
  if(selection>=0){
    const p = points[selection];
    ctx.strokeStyle='#527365';ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.beginPath();
    ctx.moveTo(x(p),16);ctx.lineTo(x(p),bottom);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(x(p),y(p.kg),5,0,Math.PI*2);ctx.fill();
    hover.style.left = Math.max(0,Math.min(width-hover.offsetWidth,x(p)-hover.offsetWidth/2))+'px';
  }
}
function selectPoint(i,announce=false){
  if(i===selection && !announce) return;
  selection=i;
  hover.hidden=i<0;
  if(i<0){
    chartCaption.textContent=baseCaption;
  }else{
    const p=points[i];
    hover.textContent=dateFormat.format(Date.parse(p.date))+' · '+number.format(p.kg)+' kg';
    if(announce) chartCaption.textContent=hover.textContent+' · Sesi '+(i+1)+' dari '+points.length;
  }
  paintChart();
}
function selectPointer(event){
  if(!points.length || !geometry) return;
  const position=event.clientX-canvas.getBoundingClientRect().left;
  const nearest=points.reduce((best,p,i) => Math.abs(geometry.x(p)-position)<Math.abs(geometry.x(points[best])-position) ? i : best,0);
  selectPoint(nearest,event.pointerType==='touch');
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
  if(reps != null) bits.push(reps+' rep');
  if(seconds != null) bits.push(Math.floor(seconds/60)+'m '+seconds%60+'d');
  if(meters != null) bits.push(number.format(meters/1000)+' km');
  return (bits.join(' × ') || '—')+(type==='warmup'?' (pemanasan)':type==='dropset'?' (drop set)':type==='failure'?' (failure)':'');
}
function renderHistory(){
  const q = $('query').value.trim().toLowerCase();
  const filtered = selectedWorkouts().filter(w => w.title.toLowerCase().includes(q) || w.ex.some(e => e.name.toLowerCase().includes(q)));
  const count = Math.ceil(filtered.length/pageSize);
  const nodes = filtered.slice(page*pageSize,(page+1)*pageSize).map(w => {
    const details = element('details');
    const summary = element('summary',w.title);
    summary.append(element('time',dateFormat.format(Date.parse(w.date))+' · '+w.min+' menit'));
    details.append(summary);
    for(const exercise of w.ex){
      const row = element('div',exercise.name,'exercise');
      row.append(element('span',exercise.s.map(setText).join(' | ')));
      details.append(row);
    }
    return details;
  });
  $('history').replaceChildren(...(nodes.length ? nodes : [element('p','Tidak ada sesi yang cocok.')]));
  $('page').textContent = count ? 'Halaman '+(page+1)+' dari '+count : '0 sesi';
  $('prev').disabled = page===0;
  $('next').disabled = page+1>=count;
}
function render(){
  const current = selectedWorkouts();
  const mins = current.reduce((sum,w) => sum+w.min,0);
  $('total').textContent = current.length;
  $('duration').textContent = Math.floor(mins/60)+'j '+mins%60+'m';
  $('exercises').textContent = new Set(current.flatMap(w => w.ex.map(e => e.name))).size;
  const months = new Map();
  for(const w of current.slice().reverse()){
    const date = Date.parse(w.date);
    const key = monthKey.format(date).slice(0,7);
    const month = months.get(key) || {label:monthFormat.format(date),count:0};
    month.count++;
    months.set(key,month);
  }
  const max = Math.max(1,...Array.from(months.values(),m => m.count));
  $('months').replaceChildren(...Array.from(months.values(),m => {
    const col = element('div',null,'month');
    const bar = element('div',null,'bar');
    bar.style.height = 126*m.count/max+'px';
    col.append(element('b',String(m.count)),bar,element('span',m.label));
    return col;
  }));
  if(!$('ringkasan').hidden) updateChart();
  renderHistory();
}
$('period').onchange = () => {page=0;render();};
$('lift').onchange = () => updateChart();
$('query').oninput = () => {page=0;renderHistory();};
$('prev').onclick = () => {page--;renderHistory();};
$('next').onclick = () => {page++;renderHistory();};
new ResizeObserver(paintChart).observe(chartWrap);
render();

}
