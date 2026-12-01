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
function drawChart(){
  const lift = $('lift').value;
  const assisted = lift.includes('(Assisted)');
  const points = selectedWorkouts().slice().reverse().flatMap(w => {
    const weights = w.ex.filter(e => e.name === lift).flatMap(e => e.s.filter(s => s[0] != null && s[2] !== 'warmup').map(s => s[0]));
    return weights.length ? [{date:w.date,kg:assisted ? Math.min(...weights) : Math.max(...weights)}] : [];
  });
  const canvas = $('chart');
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const dpi = window.devicePixelRatio || 1;
  canvas.width = width*dpi;
  canvas.height = height*dpi;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpi,dpi);
  const metric = assisted ? 'Bantuan terendah' : 'Beban tertinggi';
  if(!points.length){
    canvas.hidden = true;
    $('chartCaption').textContent = 'Belum ada set tercatat untuk periode ini.';
    return;
  }
  if(canvas.hidden){canvas.hidden = false;drawChart();return;}
  const first = points[0], last = points.at(-1);
  const caption = metric + ' per sesi · ' + number.format(first.kg) + ' kg → ' + number.format(last.kg) + ' kg';
  $('chartCaption').textContent = caption;
  canvas.setAttribute('aria-label',caption);
  const high = Math.max(1,...points.map(p => p.kg))*1.14;
  const bottom = height-26;
  const y = kg => bottom - kg/high*(bottom-8);
  const x = p => 40 + (Date.parse(p.date)-Date.parse(first.date))/Math.max(1,Date.parse(last.date)-Date.parse(first.date))*(width-51);
  ctx.font='12px system-ui';
  ctx.fillStyle='#4d6056';
  ctx.strokeStyle='#d8e1da';
  for(let i=0;i<=4;i++){
    const kg = high*i/4;
    const yy = y(kg);
    ctx.fillText(number.format(kg),0,yy+4);
    ctx.beginPath();ctx.moveTo(39,yy);ctx.lineTo(width-7,yy);ctx.stroke();
  }
  ctx.fillText(dateFormat.format(Date.parse(first.date)),40,height-4);
  if(points.length>1){
    ctx.textAlign='right';
    ctx.fillText(dateFormat.format(Date.parse(last.date)),width-7,height-4);
  }
  ctx.strokeStyle='#17634f';ctx.lineWidth=2.5;ctx.beginPath();
  points.forEach((p,i) => i ? ctx.lineTo(x(p),y(p.kg)) : ctx.moveTo(x(p),y(p.kg)));
  ctx.stroke();
  ctx.fillStyle='#17634f';
  for(const p of points){ctx.beginPath();ctx.arc(x(p),y(p.kg),3,0,Math.PI*2);ctx.fill();}
}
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
  if(!$('ringkasan').hidden) drawChart();
  renderHistory();
}
$('period').addEventListener('change',() => {page=0;render();});
$('lift').addEventListener('change',drawChart);
$('query').addEventListener('input',() => {page=0;renderHistory();});
$('prev').addEventListener('click',() => {page--;renderHistory();});
$('next').addEventListener('click',() => {page++;renderHistory();});
window.addEventListener('resize',drawChart);
render();
