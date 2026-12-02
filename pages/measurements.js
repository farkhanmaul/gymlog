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
  if(!document.querySelector('link[data-scan-theme]')){
    const css=el('link');css.rel='stylesheet';css.dataset.scanTheme='';
    css.href=new URL('./measurements.css?v=2',import.meta.url).href;document.head.append(css);
  }
  const { metrics, scans }=series;
  const first=scans[0],last=scans.at(-1);
  const stats=el('dl',null,'ms-stats');
  const chart=svgNode('svg',{role:'group',class:'ms-plot','aria-describedby':'ms-instructions'});
  const readout=el('p',null,'ms-readout');readout.setAttribute('aria-live','polite');
  const pane=el('section',null,'ms-chart-pane');
  const panel=el('section',null,'ms-detail');
  const header=el('header',null,'ms-heading');
  const heading=el('div');
  heading.append(el('p','05 / BODY COMPOSITION','ms-kicker'),el('h2','Measurements'));
  header.append(heading,el('span',scans.length+(scans.length===1?' Evolt scan':' Evolt scans'),'ms-count'));
  const controls=el('div',null,'ms-controls');
  const metricLabel=el('label','Chart metric'),metricInput=el('select');
  metricInput.append(...metrics.map((m,i)=>new Option(m.label,i)));metricLabel.append(metricInput);
  const scanLabel=el('label','Scan date'),scanInput=el('select');
  scanInput.append(...scans.map((s,i)=>new Option(writtenDate(s),i)).reverse());scanLabel.append(scanInput);
  scanInput.value=String(scans.length-1);
  controls.append(metricLabel,scanLabel);
  const prompt=el('p',scans.length>1?'Choose a scan: click a numbered dot or date below. Keyboard: Tab to the chart, use arrow keys to move between scans.':'Only one scan is published. A trend needs at least two dates.','ms-instruction');
  prompt.id='ms-instructions';
  const dates=el('div',null,'ms-dates');
  dates.setAttribute('role','group');dates.setAttribute('aria-label','Select a scan by date');
  const dateButtons=scans.map((s,index)=>{
    const b=el('button',axisDate.format(stamp(s)),'ms-date');b.type='button';b.setAttribute('aria-label','Scan '+(index+1)+': '+writtenDate(s));
    b.addEventListener('click',()=>select(index));dates.append(b);return b;
  });
  pane.append(controls,stats,prompt,chart,dates,readout,
    el('p','Dots are spaced by scan order, not by elapsed time. No readings are estimated between scans.','ms-footnote'));
  const split=el('div',null,'ms-layout');split.append(pane,panel);
  root.replaceChildren(header,split);
  root.classList.add('ms-view');
  const deltaLabel=(v,u)=> (v>0?'+':v<0?'−':'')+format(Math.abs(v),u==='%'?'pp':u);
  const groupFor=label=>{
    if(/^(left|right|torso).+lean mass$/i.test(label))return 'Segmental lean mass';
    if(/^(left|right|torso).+fat mass$/i.test(label))return 'Segmental fat mass';
    if(/wellness|bio age|metabolic rate|energy expenditure/i.test(label))return 'Wellness & energy';
    if(/protein|mineral|body water|fluid/i.test(label))return 'Water & nutrients';
    if(/visceral|subcutaneous|waist.to.hip ratio/i.test(label))return 'Fat distribution';
    return 'Body composition';
  };
  const groups=['Body composition','Fat distribution','Segmental lean mass','Segmental fat mass','Water & nutrients','Wellness & energy'];
  function renderRecord(s){
    const rows=new Map(groups.map(group=>[group,[]]));
    metrics.forEach((metric,i)=>rows.get(groupFor(metric.label)).push([metric,i]));
    const groupGrid=el('div',null,'ms-scan-groups');
    for(const [label,entries] of rows){
      if(!entries.length)continue;
      const group=el('section',null,'ms-group');
      const list=el('dl',null,'ms-values');
      for(const [metric,i] of entries){
        const box=el('div',null,'ms-reading');
        const desc=el('dd',null,'ms-reading-value');
        desc.append(el('strong',format(s.values[i],metric.unit)));
        const note=s.notes?.[i]??metric.detail;
        if(note)desc.append(el('small',note));
        box.append(el('dt',metric.label),desc);list.append(box);
      }
      group.append(el('h4',label),list);groupGrid.append(group);
    }
    const recordHeader=el('div',null,'ms-record-header');
    recordHeader.append(el('h3','Scan details'),el('span',writtenDate(s),'ms-record-date'));
    panel.replaceChildren(recordHeader,groupGrid);
  }
  function select(i,focusMarker=false){
    if(i<0||i>=scans.length)return;
    scanInput.value=String(i);draw();
    if(focusMarker) chart.querySelector('[data-scan-index="'+i+'"]')?.focus({preventScroll:true});
  }
  function draw(){
    const focused=chart.contains(document.activeElement)?document.activeElement.getAttribute('data-scan-index'):null;
    const index=+metricInput.value,m=metrics[index],selected=+scanInput.value,s=scans[selected],v=s.values[index];
    const values=scans.map(row=>row.values[index]),floor=Math.min(...values),ceiling=Math.max(...values);
    const pad=Math.max((ceiling-floor)*.16,Math.abs(floor)*.002,.001);
    const top=29,bottom=161,left=47;
    const width=Math.max(226,Math.round(chart.getBoundingClientRect().width||420)),right=width-23;
    const height=190;
    const x=point=>scans.length>1?left+scans.indexOf(point)/(scans.length-1)*(right-left):(right+left)/2;
    const y=n=>bottom-(n-floor+pad)/(ceiling-floor+2*pad)*(bottom-top);
    chart.setAttribute('viewBox','0 0 '+width+' '+height);
    chart.setAttribute('aria-label',m.label+' timeline, '+scans.length+' selectable scans');
    chart.replaceChildren();
    const axisDigits=ceiling-floor<.4?2:ceiling-floor<3?1:0;
    const axisNumber=new Intl.NumberFormat('en-GB',{maximumFractionDigits:axisDigits});
    for(let i=0;i<5;i++){
      const n=ceiling+pad-i*(ceiling-floor+2*pad)/4,yy=y(n);
      chart.append(svgNode('line',{x1:left,x2:right,y1:yy,y2:yy,class:'ms-gridline','aria-hidden':'true'}),
        svgNode('text',{x:left-7,y:yy+4,'text-anchor':'end',class:'ms-axis','aria-hidden':'true'},axisNumber.format(n)));
    }
    chart.append(svgNode('text',{x:scans.length>1?left:x(last),y:181,class:'ms-axis','text-anchor':scans.length>1?'start':'middle','aria-hidden':'true'},axisDate.format(stamp(first))));
    if(scans.length>1)chart.append(svgNode('text',{x:right,y:181,class:'ms-axis','text-anchor':'end','aria-hidden':'true'},axisDate.format(stamp(last))));
    if(scans.length>1)chart.append(svgNode('polyline',{points:scans.map((point,i)=>x(point)+','+y(values[i])).join(' '),class:'ms-signal','aria-hidden':'true'}));
    chart.append(svgNode('line',{x1:x(s),x2:x(s),y1:top,y2:bottom,class:'ms-cursor','aria-hidden':'true'}));
    scans.forEach((point,i)=>{
      const label=writtenDate(point)+' · '+format(values[i],m.unit);
      const group=svgNode('g',{role:'button',tabindex:i===selected?0:-1,'aria-label':'Scan '+(i+1)+': '+label,'aria-pressed':i===selected,'data-scan-index':i,class:i===selected?'ms-marker is-selected':'ms-marker'});
      const visible=svgNode('circle',{cx:x(point),cy:y(values[i]),r:8,class:'ms-dot'});
      const numberText=svgNode('text',{x:x(point),y:y(values[i])+3,'text-anchor':'middle',class:'ms-dot-number','aria-hidden':'true'},i+1);
      const ring=svgNode('circle',{cx:x(point),cy:y(values[i]),r:11,class:'ms-ring','aria-hidden':'true'});
      const hit=svgNode('circle',{cx:x(point),cy:y(values[i]),r:14,class:'ms-hit','aria-hidden':'true'});
      group.append(svgNode('title',{},label),ring,visible,numberText,hit);
      group.addEventListener('click',()=>select(i,true));
      group.addEventListener('keydown',e=>{
        const step={'ArrowLeft':i-1,'ArrowRight':i+1,Home:0,End:scans.length-1}[e.key];
        if(step!=null||e.key==='Enter'||e.key===' '){e.preventDefault();select(Math.max(0,Math.min(scans.length-1,step??i)),true);}
      });
      chart.append(group);
    });
    dateButtons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===selected)));
    stats.replaceChildren(...[
      ['First scan',format(first.values[index],m.unit)],
      ['Latest scan',format(last.values[index],m.unit)],
      ['First to latest',scans.length>1?deltaLabel(last.values[index]-first.values[index],m.unit):'—']
    ].map(([label,value])=>{const box=el('div');box.append(el('dt',label),el('dd',value));return box;}));
    readout.textContent='Selected: '+writtenDate(s)+' · '+format(v,m.unit);
    renderRecord(s);
    if(focused!=null)chart.querySelector('[data-scan-index="'+focused+'"]')?.focus({preventScroll:true});
  }
  // Preserve chart keyboard focus when the selected marker or viewport changes.
  metricInput.addEventListener('change',draw);scanInput.addEventListener('change',draw);
  new ResizeObserver(draw).observe(pane);
  draw();
}
