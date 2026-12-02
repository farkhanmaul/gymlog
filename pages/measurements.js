const el=(tag,text,className)=>{
  const node=document.createElement(tag);
  if(text!=null)node.textContent=text;
  if(className)node.className=className;
  return node;
};
const number=new Intl.NumberFormat('en-GB',{maximumFractionDigits:2});
const dateLabel=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const axisDate=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
const format=(value,unit)=>number.format(value)+(unit?(unit==='%'?'':' ')+unit:'');
const stamp=s=>new Date(s.date+'Z');
const writtenDate=s=>dateLabel.format(stamp(s))+' · '+s.date.slice(11);
export function normalizeSeries(data){
  if(data?.version!==1||!Array.isArray(data.metrics)||!data.metrics.length||!Array.isArray(data.scans)||!data.scans.length)throw Error('Invalid scan history.');
  const metrics=data.metrics.map(metric=>{
    if(typeof metric.label!=='string'||typeof metric.unit!=='string')throw Error('Invalid metric.');
    return metric;
  });
  const seen=new Set();
  const scans=data.scans.map(scan=>{
    if(typeof scan.date!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}$/.test(scan.date)||!Number.isFinite(+stamp(scan))||seen.has(scan.date)||scan.values?.length!==metrics.length||!scan.values.every(Number.isFinite))throw Error('Invalid scan.');
    seen.add(scan.date);
    return scan;
  }).sort((a,b)=>a.date.localeCompare(b.date));
  return {metrics,scans};
}
const svgNS='http://www.w3.org/2000/svg';
function svgNode(tag,attrs,text){
  const x=document.createElementNS(svgNS,tag);
  for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));
  if(text!=null)x.textContent=text;
  return x;
}

export async function mountMeasurements(root){
  const get=async path=>{
    const response=await fetch(new URL(path,import.meta.url),{credentials:'omit'});
    if(!response.ok)throw Error('Scan unavailable.');
    return response.json();
  };
  let series;
  try{series=normalizeSeries(await get('./body-scans.json?v=1'));}
  catch{
    // The single published snapshot remains available if a timeline is not published.
    const latest=await get('./current-condition.json?v=nov-2026');
    const parts=latest.date.match(/^(\d{1,2}) (\w+) (\d{4})\s*·\s*(\d{2}:\d{2})$/);
    const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
    if(!parts||!months.includes(parts[2]))throw Error('Scan date unavailable.');
    const [,day,month,year,clock]=parts;
    const date=year+'-'+String(months.indexOf(month)+1).padStart(2,'0')+'-'+day.padStart(2,'0')+'T'+clock;
    const rows=[...latest.summary,...latest.groups.flatMap(g=>g.rows)];
    const values=[];
    const metrics=rows.map(row=>{
      const match=row.value.match(/^([\d.,]+)\s*(.*)$/);
      if(!match)throw Error('Invalid scan measurement');
      values.push(Number(match[1].replaceAll(',','')));
      return {label:row.label,unit:match[2],detail:row.detail};
    });
    series=normalizeSeries({version:1,metrics,scans:[{date,values}]});
  }
  const {metrics,scans}=series;
  const first=scans[0],last=scans.at(-1);
  const stats=el('dl',null,'scan-stats');
  const chart=svgNode('svg',{role:'img',class:'scan-plot'});
  const readout=el('p',null,'scan-readout');readout.setAttribute('aria-live','polite');
  const chartPane=el('section',null,'scan-chart-pane');
  const scanPanel=el('section',null,'scan-record');
  const header=el('header',null,'goal-head scan-heading');
  const heading=el('div');heading.append(el('p','05 / BODY COMPOSITION','goal-eyebrow'),el('h2','Measurements'));
  header.append(heading,el('span',scans.length+(scans.length===1?' Evolt scan':' Evolt scans'),'scan-count'));
  const metricLabel=el('label','Chart metric'),metricInput=el('select');
  metricInput.append(...metrics.map((m,i)=>new Option(m.label,i)));metricLabel.append(metricInput);
  const scanLabel=el('label','Scan date'),scanInput=el('select');
  scanInput.append(...scans.map((s,i)=>new Option(writtenDate(s),i)).reverse());scanLabel.append(scanInput);
  scanInput.value=String(scans.length-1);
  const details=el('details',null,'scan-data'); details.append(el('summary','View all measurements'));
  const print=el('p',scans.length>1?'Each point is a dated Evolt scan; no data is estimated between scans. Change is shown as recorded, not as a goal score.':'Only one scan is published. A trend needs at least two dates.','goal-detail');
  chartPane.append(metricLabel,stats,chart,readout,print);
  const side=el('div',null,'scan-side');
  side.append(scanLabel,scanPanel,details);
  const split=el('div',null,'scan-layout');split.append(chartPane,side);
  root.replaceChildren(header,split);
  const deltaLabel=(v,u)=> (v>0?'+':v<0?'−':'')+format(Math.abs(v),u==='%'?'pp':u);
  function draw(){
    const index=+metricInput.value,m=metrics[index],selected=+scanInput.value,s=scans[selected],v=s.values[index];
    const values=scans.map(row=>row.values[index]),floor=Math.min(...values),ceiling=Math.max(...values);
    const pad=Math.max((ceiling-floor)*.16,Math.abs(floor)*.002,.001);
    const top=18,bottom=191,left=49;
    const width=Math.max(280,Math.round(chart.getBoundingClientRect().width||600)),right=width-17;
    const elapsed=+stamp(last)-+stamp(first);
    const x=point=>elapsed?left+(+stamp(point)-+stamp(first))/elapsed*(right-left):(right+left)/2;
    const y=n=>bottom-(n-floor+pad)/(ceiling-floor+2*pad)*(bottom-top);
    chart.setAttribute('viewBox','0 0 '+width+' 220');
    chart.setAttribute('aria-label',m.label+' across '+scans.length+' scans');
    chart.replaceChildren();
    const axisDigits=ceiling-floor<.4?2:ceiling-floor<3?1:0;
    const axisNumber=new Intl.NumberFormat('en-GB',{maximumFractionDigits:axisDigits});
    for(let i=0;i<5;i++){
      const n=ceiling+pad-i*(ceiling-floor+2*pad)/4,yy=y(n);
      chart.append(svgNode('line',{x1:left,x2:right,y1:yy,y2:yy,class:'scan-gridline'}),
        svgNode('text',{x:left-7,y:yy+4,'text-anchor':'end',class:'scan-axis'},axisNumber.format(n)));
    }
    chart.append(svgNode('text',{x:scans.length>1?left:x(last),y:211,class:'scan-axis','text-anchor':scans.length>1?'start':'middle'},axisDate.format(stamp(first))));
    if(scans.length>1)chart.append(svgNode('text',{x:right,y:211,class:'scan-axis','text-anchor':'end'},axisDate.format(stamp(last))));
    if(scans.length>1)chart.append(svgNode('polyline',{points:scans.map((point,i)=>x(point)+','+y(values[i])).join(' '),class:'scan-signal'}));
    chart.append(svgNode('line',{x1:x(s),x2:x(s),y1:top,y2:bottom,class:'scan-cursor'}));
    scans.forEach((point,i)=>{
      const dot=svgNode('circle',{cx:x(point),cy:y(values[i]),r:i===selected?6:4,class:i===selected?'scan-dot is-selected':'scan-dot'});
      dot.append(svgNode('title',{},writtenDate(point)+' · '+format(values[i],m.unit)));
      const target=svgNode('circle',{cx:x(point),cy:y(values[i]),r:10,class:'scan-hit','aria-hidden':'true'});
      target.addEventListener('click',()=>{scanInput.value=String(i);draw();});
      chart.append(dot,target);
    });
    stats.replaceChildren(...[
      ['First scan',format(first.values[index],m.unit)],
      ['Latest scan',format(last.values[index],m.unit)],
      ['First to latest',scans.length>1?deltaLabel(last.values[index]-first.values[index],m.unit):'—']
    ].map(([k,v])=>{const box=el('div');box.append(el('dt',k),el('dd',v));return box;}));
    readout.textContent=writtenDate(s)+' · '+format(v,m.unit);
    const rows=el('dl',null,'goal-condition-grid');
    const full=el('dl',null,'goal-condition-grid');
    metrics.forEach((item,i)=>{
      const box=el('div');
      box.append(el('dt',item.label),el('dd',format(s.values[i],item.unit)));
      const note=s.notes?.[i]??item.detail;
      if(note)box.append(el('small',note));
      (i<6?rows:full).append(box);
    });
    scanPanel.replaceChildren(el('h3','Selected scan'),rows);
    details.replaceChildren(details.firstElementChild,full);
  }
  metricInput.addEventListener('change',draw);
  scanInput.addEventListener('change',draw);
  new ResizeObserver(draw).observe(chartPane);
  draw();
}
