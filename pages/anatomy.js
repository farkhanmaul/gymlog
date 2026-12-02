const groups = [
  ['chest','Chest',/\b(?:bench press|chest|push up|squeeze press|fly crossovers?|cable crossover)\b/i],
  ['shoulders','Shoulders',/\b(?:arnold press|shoulder press|overhead press|front raise|lateral raise|face pull|delt|upright row|reverse fly)\b/i],
  ['back','Back',/\b(?:lat pulldown|pull up|row|shrug|back extension)\b/i],
  ['arms','Arms',/\b(?:bicep|biceps|triceps|hammer curl|preacher curl|arm curl|skullcrusher|wrist|reverse curl|farmers walk|dead hang)\b/i],
  ['core','Core',/\b(?:pallof|crunch|cable twist|plank|knee raise|bird dog)\b/i],
  ['quads','Quads',/\b(?:squat|leg press|lunge|leg extension|leg extensions|box jump|adduction)\b/i],
  ['posterior','Glutes & hamstrings',/\b(?:leg curl|deadlift|hip thrust|glute|abduction|pull through|fire hydrants|lateral leg raises)\b/i],
  ['calves','Calves',/\bcalf\b/i]
];
export function muscleGroup(name) {
  return groups.find(([, , test])=>test.test(name))?.[0] ?? null;
}

const details=[
  ['lats','Lats & teres major','back'], ['mid-traps','Mid traps & rhomboids','back'],
  ['upper-traps','Upper traps','back'], ['lower-traps','Lower traps','back'],
  ['erectors','Spinal erectors','back'], ['rear-delts','Rear delts','shoulders'],
  ['glute-max','Glute max','posterior'], ['hip-abductors','Glute med/min','posterior'], ['hamstrings','Hamstrings','posterior']
];
export const muscleDetailsFor = group => details.filter(([, ,parent])=>parent===group).map(([id])=>id);
const detailParent=Object.fromEntries(details.map(([id,,parent])=>[id,parent]));
// Typical emphasis by exercise variant; not an estimate of actual muscle activation.
const variants=[
  [/\b(?:scapular pull[- ]?up|scapular pull[- ]?down)\b/i,['lower-traps'],['lats']],
  [/\b(?:lat pulldown|pull[- ]?ups?|chin[- ]?ups?|straight[- ]arm pulldown|lat pullover)\b/i,['lats'],[]],
  [/\b(?:shrug|upright row)\b/i,['upper-traps'],[]],
  [/\b(?:face pull|rear delt|reverse fly)\b/i,['rear-delts'],['mid-traps']],
  [/\b(?:lower trap|prone y|y raise|trap[- ]3 raise)\b/i,['lower-traps'],[]],
  [/\b(?:back extension|hyperextension|good morning)\b/i,['erectors'],[]],
  [/\b(?:romanian deadlift|rdl|stiff leg deadlift|stiff-legged deadlift)\b/i,['hamstrings','glute-max'],['erectors']],
  [/\bdeadlift\b/i,['glute-max'],['erectors','hamstrings']],
  [/\b(?:hip thrust|glute bridge|glute kickback|pull through)\b/i,['glute-max'],[]],
  [/\b(?:hip abduction|hip abductor|fire hydrants?|lateral leg raises?)\b/i,['hip-abductors'],[]],
  [/\b(?:leg curls?|hamstring curls?|nordic curl)\b/i,['hamstrings'],[]],
  [/\b(?:squat|lunges?|leg press|step up)\b/i,[],['glute-max']],
  [/\b(?:farmers?|farmer['’]s) (?:walk|carry)\b/i,[],['upper-traps']],
  [/\brow\b.*\b(?:wide grip|wide elbow|elbows out)\b|\b(?:wide grip|wide elbow|elbows out)\b.*\brow\b|\bhigh row\b/i,['mid-traps'],['rear-delts']],
  [/\brow\b.*\b(?:tucked|elbows in|v grip|close grip|neutral grip)\b|\b(?:tucked|elbows in|v grip|close grip|neutral grip)\b.*\brow\b/i,['lats'],['mid-traps']],
  [/\brow\b/i,['mid-traps'],['lats']]
];
export function muscleEmphasis(name){
  const match=variants.find(([test])=>test.test(name));
  return match ? {primary:match[1],secondary:match[2]} : {primary:[],secondary:[]};
}
export function muscleRole(name,group){
  const {primary,secondary}=muscleEmphasis(name);
  const inGroup=id=>group===id||group===detailParent[id];
  if(muscleGroup(name)===group||primary.some(inGroup))return 'primary';
  if(secondary.some(inGroup))return 'secondary';
  return null;
}

const fallbackShapes = {
  shared:[
    ['shoulders','M69 63 Q54 69 57 88 L71 91 L79 72Z M131 63 Q146 69 143 88 L129 91 L121 72Z'],
    ['arms','M58 87 L71 89 L70 119 L62 138 L49 136 L51 109Z M142 87 L129 89 L130 119 L138 138 L151 136 L149 109Z M49 132 L62 135 L53 167 L45 170 L42 163Z M151 132 L138 135 L147 167 L155 170 L158 163Z'],
    ['calves','M71 208 L91 212 L90 242 L83 267 L72 267 L67 239Z M129 208 L109 212 L110 242 L117 267 L128 267 L133 239Z']
  ],
  front:[
    ['upper-traps','M85 49 L94 43 L106 43 L115 49 L110 60 L90 60Z'],
    ['chest','M73 64 Q89 57 99 66 L100 88 Q87 97 71 88Z M127 64 Q111 57 101 66 L100 88 Q113 97 129 88Z'],
    ['core','M72 92 Q100 103 128 92 L123 121 L114 143 L86 143 L77 121Z'],
    ['quads','M73 142 L100 153 L91 213 L68 213 L64 178Z M127 142 L100 153 L109 213 L132 213 L136 178Z']
  ],
  back:[
    ['upper-traps','M77 64 L94 48 L106 48 L123 64 L113 74 L100 69 L87 74Z'],
    ['mid-traps','M79 70 L99 73 L121 70 L125 83 L112 92 L88 92 L75 83Z'],
    ['lower-traps','M87 93 L113 93 L109 112 L101 121 L91 112Z'],
    ['lats','M71 87 L86 89 L92 119 L86 133 L77 116Z M129 87 L114 89 L108 119 L114 133 L123 116Z'],
    ['erectors','M94 113 L99 124 L98 143 L91 141Z M106 113 L101 124 L102 143 L109 141Z'],
    ['rear-delts','M73 65 Q58 65 58 82 L70 92 L78 78Z M127 65 Q142 65 142 82 L130 92 L122 78Z'],
    ['hip-abductors','M77 128 L91 134 L79 148 L69 156 L70 141Z M123 128 L109 134 L121 148 L131 156 L130 141Z'],
    ['glute-max','M91 135 Q100 138 100 157 Q85 173 72 160 L79 147Z M109 135 Q100 138 100 157 Q115 173 128 160 L121 147Z'],
    ['hamstrings','M71 165 Q86 172 99 159 L91 211 L69 212 L65 179Z M129 165 Q114 172 101 159 L109 211 L131 212 L135 179Z']
  ]
};

export function mountAnatomy({root, lifts=[], onSelect}) {
  const styleUrl=new URL('./anatomy.css?v=clear1',import.meta.url).href;
  if(![...document.styleSheets].some(s=>s.href===styleUrl) && !Array.from(document.querySelectorAll('link[rel="stylesheet"]')).some(l=>l.href===styleUrl)){
    document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:styleUrl}));
  }
  root.classList.add('anatomy-panel');
  const uid='anatomy-exercise';
  root.innerHTML='<div class="anatomy-heading"><div><p class="anatomy-code">03 / MUSCLE SELECT</p><h2>Muscle Map</h2></div><div class="anatomy-view" aria-label="Model view" role="group"><button type="button" data-view="front" aria-pressed="true">Front</button><button type="button" data-view="back" aria-pressed="false">Back</button></div></div><p class="anatomy-help">Tap a muscle or use the buttons, then choose an exercise to chart.</p><div class="anatomy-viewport"><canvas class="anatomy-model" aria-hidden="true"></canvas><svg class="anatomy-fallback" viewBox="33 5 134 280" aria-hidden="true"></svg><span class="anatomy-stage-label" aria-hidden="true">MODEL / ANATOMY</span><span class="anatomy-current" aria-hidden="true"></span></div><div class="anatomy-controls" role="group" aria-label="Muscle groups"></div><div class="anatomy-detail-controls" role="group" aria-label="Muscle detail" hidden></div><form class="anatomy-results"><label for="'+uid+'">Exercises</label><div class="anatomy-exercise-control"><select id="'+uid+'"></select><button type="submit">View chart</button></div><p class="anatomy-emphasis"></p><p class="anatomy-status" role="status"></p></form>';
  const q=s=>root.querySelector(s);
  const canvas=q('canvas');
  const viewport=q('.anatomy-viewport');
  const fallback=q('svg');
  const select=q('select');
  const controls=q('.anatomy-controls');
  const svgNS='http://www.w3.org/2000/svg';
  const names=Object.fromEntries([...groups,...details].map(([id,label])=>[id,label]));
  const backDetails=muscleDetailsFor('back');
  const detailControls=q('.anatomy-detail-controls');
  const backOnly=new Set(['back','posterior',...backDetails,...muscleDetailsFor('posterior'),'rear-delts']);
  const isSelected=id=>id===current||detailParent[id]===current;
  const frontOnly=new Set(['chest','core','quads']);
  let current='chest', view='front', render3D=()=>{}, activeLifts=[...lifts];
  function button(text,id){
    const b=document.createElement('button');
    b.textContent=text;b.type='button';b.dataset.group=id;
    b.addEventListener('click',()=>choose(id,true));
    return b;
  }
  controls.append(...groups.map(([id,label])=>button(label,id)));
  detailControls.append(...details.map(([id,label])=>button(label,id)));
  const detailButtons=[...detailControls.children];
  function updateEmphasis(){
    const role=select.value&&muscleRole(select.value,current);
    q('.anatomy-emphasis').textContent=role ? (role==='primary'?'Primary':'Secondary')+' emphasis for '+names[current]+'. Typical technique; setup and form may shift emphasis.' : '';
  }
  const groupButtons=[...controls.children], viewButtons=[...root.querySelectorAll('[data-view]')];
  function shape(d, group){
    const p=document.createElementNS(svgNS,'path');
    p.setAttribute('d',d);
    if(group){
      p.setAttribute('class','anatomy-art-region');
    }else p.setAttribute('fill','#64666c');
    return p;
  }
  function drawFallback(){
    const artwork=document.createElementNS(svgNS,'g');
    artwork.setAttribute('class','anatomy-art');
    const hotspots=document.createElementNS(svgNS,'g');
    hotspots.setAttribute('class','anatomy-hotspots');
    const regions=[...fallbackShapes.shared,...fallbackShapes[view]];
    artwork.append(
      shape('M86 15 Q99 6 114 15 L119 30 L111 47 L90 47 L81 30Z M78 130 L122 130 L130 156 L100 163 L70 156Z M72 264 L82 265 L90 278 L66 278Z M128 264 L118 265 L110 278 L134 278Z'),
      ...regions.map(([group,d])=>shape(d,group))
    );
    for(const [group,d] of regions){
      const area=document.createElementNS(svgNS,'path');
      area.setAttribute('d',d);
      area.dataset.region=group;
      area.addEventListener('click',()=>choose(group,true));
      hotspots.append(area);
    }
    fallback.replaceChildren(artwork,hotspots);
  }
  function render(updateChoices=true) {
    const shownDetails=muscleDetailsFor(detailParent[current]??current);
    detailControls.hidden=!shownDetails.length;
    detailButtons.forEach(b=>{
      const id=b.dataset.group;
      b.hidden=!shownDetails.includes(id);
      b.setAttribute('aria-pressed',String(id===current));
    });
    groupButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===(detailParent[current]??current))));
    viewButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
    fallback.querySelectorAll('[data-region]').forEach(p=>p.dataset.active=String(isSelected(p.dataset.region)));
    q('.anatomy-current').textContent=names[current];
    if(updateChoices){
      const buckets={primary:[],secondary:[]};
      for(const name of activeLifts){const role=muscleRole(name,current);if(role)buckets[role].push(name);}
      const old=select.value;
      const options=Object.entries(buckets).filter(([,items])=>items.length).map(([role,items])=>{
        const group=document.createElement('optgroup');
        group.label=role==='primary'?'Primary emphasis':'Secondary emphasis';
        group.append(...items.map(name=>new Option(name,name)));
        return group;
      });
      const count=buckets.primary.length+buckets.secondary.length;
      select.replaceChildren(...options);
      if(buckets.primary.includes(old)||buckets.secondary.includes(old)) select.value=old;
      if(!count) select.add(new Option('No matching exercises',''));
      select.disabled=q('button[type=submit]').disabled=!count;
      q('label').textContent=names[current]+' exercises';
      q('.anatomy-status').textContent=count ? (count===1?'1 exercise logged':count+' exercises logged'):'No matching exercises in the workout log.';
      updateEmphasis();
    }
    render3D();
  }
  function choose(group,autoView){
    if(!names[group])return;
    current=group;
    const nextView=autoView&&backOnly.has(group)?'back':autoView&&frontOnly.has(group)?'front':view;
    if(nextView!==view){view=nextView;drawFallback();}
    render();
  }
  viewButtons.forEach(b=>b.addEventListener('click',()=>{
    view=b.dataset.view;
    if(view==='back'&&frontOnly.has(current)) current='back';
    if(view==='front'&&backOnly.has(current)) current='chest';
    drawFallback();render();
  }));
  select.addEventListener('change',updateEmphasis);
  q('form').addEventListener('submit',event=>{
    event.preventDefault();
    if(!select.value)return;
    onSelect?.(select.value);
    q('.anatomy-status').textContent='Chart updated: '+select.value;
  });
  drawFallback();render();
  const near=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    near.disconnect(); start();
  },{rootMargin:'140px'});
  near.observe(viewport);
  async function start(){
    try{
      const T=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
      const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
      renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.04;
      const scene=new T.Scene();
      const camera=new T.OrthographicCamera(-2,2,2,-2,.1,30);
      camera.position.set(0,2.83,8);
      camera.lookAt(0,2.37,0);
      const body=new T.Group();
      scene.add(body);
      const clay=(color,emissive=0,emissiveIntensity=.12)=>new T.MeshStandardMaterial({
        color,roughness:.72,metalness:.12,flatShading:true,emissive,emissiveIntensity
      });
      const materials={
        chest:clay(0x5c5e63),shoulders:clay(0x56595d),back:clay(0x5a5c62),arms:clay(0x4b4e54),core:clay(0x626469),
        quads:clay(0x53555b),'glute-max':clay(0x57595f),'hip-abductors':clay(0x626469),hamstrings:clay(0x4d5159),calves:clay(0x50535c),
        lats:clay(0x5c5d64),'mid-traps':clay(0x69696e),'upper-traps':clay(0x5b5f68),
        'lower-traps':clay(0x5b6067),erectors:clay(0x676a71),'rear-delts':clay(0x575a62)
      };
      const skin=clay(0x62646a),shade=clay(0x30343a),hair=clay(0x31353c),shoe=clay(0x292d34);
      const ball=new T.SphereGeometry(1,12,8);
      const wireGeometry=new T.WireframeGeometry(ball);
      const wireNeutral=new T.LineBasicMaterial({color:0xc3c8ce,transparent:true,opacity:.11,depthWrite:false});
      const wireHot=new T.LineBasicMaterial({color:0x0d86f5,transparent:true,opacity:.42,depthWrite:false});
      const wireHover=new T.LineBasicMaterial({color:0x70b4ef,transparent:true,opacity:.27,depthWrite:false});
      const barrel=new T.CylinderGeometry(1,1,1,12,1);
      const pickable=[];
      const add=(geometry,material,x,y,z,sx,sy,sz,rotation,part,container=body)=>{
        const node=new T.Mesh(geometry,material);
        node.position.set(x,y,z);node.scale.set(sx,sy,sz);
        if(rotation)node.rotation.set(...rotation);
        if(part){
          node.userData.part=part;pickable.push(node);
          const trace=new T.LineSegments(wireGeometry,wireNeutral);
          trace.scale.setScalar(1.003);trace.renderOrder=2;
          node.userData.trace=trace;node.add(trace);
        }
        container.add(node);return node;
      };
      const oval=(x,y,z,sx,sy,sz,material,part,rz=0,rx=0)=>add(ball,material,x,y,z,sx,sy,sz,[rx,0,rz],part);
      const muscle=(part,x,y,z,sx,sy,sz,rz=0,rx=0)=>oval(x,y,z,sx,sy,sz,materials[part],part,rz,rx);
      const pinchBody=new T.LatheGeometry([[.39,2.04],[.47,2.27],[.41,2.66],[.50,3.00],[.64,3.32],[.57,3.62],[.30,3.85],[.12,3.92]].map(([x,y])=>new T.Vector2(x,y)),16);
      add(pinchBody,shade,0,0,0,1,1,.53);
      oval(0,2.15,0,.49,.40,.32,shade);
      oval(0,4.250,.005,.233,.348,.237,skin);
      oval(0,4.441,-.035,.235,.174,.246,hair);
      oval(0,4.099,.055,.173,.163,.18,skin);
      oval(0,4.216,.246,.046,.082,.043,skin);
      muscle('upper-traps',0,3.91,-.045,.191,.30,.193);
      for(const side of [-1,1]){
        const m=(part,x,y,z,sx,sy,sz,a=0,rx=0)=>muscle(part,x*side,y,z,sx,sy,sz,a*side,rx);
        oval(.225*side,4.236,-.02,.054,.085,.07,skin);
        oval(.096*side,4.272,.213,.055,.02,.022,shade);
        m('chest',.262,3.54,.246,.315,.185,.125,.16);
        m('upper-traps',.22,3.773,-.230,.25,.103,.149,-.27);
        m('mid-traps',.17,3.553,-.278,.213,.128,.176,-.10);
        m('lower-traps',.099,3.32,-.279,.108,.213,.169,-.28);
        m('lats',.371,3.215,-.235,.197,.354,.148,-.29);
        m('erectors',.084,2.963,-.256,.084,.323,.146,.07);
        m('rear-delts',.588,3.548,-.187,.176,.186,.148,-.28);
        m('core',.322,2.941,.133,.168,.374,.13,-.25);
        for(let k=0;k<3;k++)m('core',.111,3.279-k*.221,.227-k*.007,.125-k*.011,.133,.076,.06);
        m('shoulders',.594,3.545,.005,.237,.256,.260,-.24);
        m('arms',.711,3.177,.125,.164,.306,.150,.25);
        m('arms',.716,3.157,-.139,.166,.340,.142,.30);
        oval(.807*side,2.88,-.025,.145,.146,.155,skin,null,.18*side);
        m('arms',.877,2.649,.037,.152,.297,.147,.28);
        oval(.966*side,2.365,.039,.103,.177,.111,skin,null,-.08*side);
        oval(.895*side,2.392,.111,.050,.101,.061,skin,null,-.23*side);
        m('hip-abductors',.408,2.36,-.123,.137,.224,.199,.22);
        m('glute-max',.256,2.20,-.213,.245,.239,.173,-.10);
        m('quads',.28,1.90,.151,.243,.412,.184,.12);
        m('quads',.22,1.602,.163,.166,.278,.136,-.12);
        m('hamstrings',.303,1.824,-.154,.215,.420,.186,.05);
        oval(.286*side,1.29,.030,.154,.166,.158,skin);
        m('calves',.311,.984,-.089,.186,.312,.170,.10);
        m('calves',.308,.891,.051,.142,.337,.136,-.03);
        oval(.321*side,.577,-.016,.109,.209,.112,skin);
        oval(.343*side,.405,.116,.151,.117,.286,shoe,null,-.09*side);
        oval(.344*side,.405,.186,.125,.040,.210,hair);
      }
      const plinth=add(barrel,clay(0x414750),0,.29,0,1.04,.12,.67,null,null,scene);
      const ring=add(new T.TorusGeometry(1.03,.014,7,32),new T.MeshBasicMaterial({color:0x2584dc,toneMapped:false}),0,.351,0,1,1,.66,[-Math.PI/2,0,0],null,scene);
      ring.scale.y=.66; plinth.receiveShadow=false;
      // Stage calibration marks are separate from the click targets.
      const guideVertices=[];
      const segment=(x,y,z,x2,y2,z2)=>guideVertices.push(x,y,z,x2,y2,z2);
      for(const side of [-1,1]){
        const x=1.14*side, z=-.34;
        segment(x,.51,z,x,4.61,z);
        for(let i=0;i<=16;i++){
          const y=.55+i*.25;
          segment(x,y,z,x-side*(i%4===0?.11:.05),y,z);
        }
      }
      const guideGeometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(guideVertices,3));
      scene.add(new T.LineSegments(guideGeometry,new T.LineBasicMaterial({color:0x8bb0cf,transparent:true,opacity:.28,toneMapped:false})));
      scene.add(new T.HemisphereLight(0xf2f3f4,0x494f60,2.0));
      const key=new T.DirectionalLight(0xf2f8ff,2.10);key.position.set(3,4,5);scene.add(key);
      const rim=new T.DirectionalLight(0xc4def7,1.95);rim.position.set(-3,4,-3);scene.add(rim);
      const motion=matchMedia('(prefers-reduced-motion: reduce)');
      const ray=new T.Raycaster(),pointer=new T.Vector2();
      let over=null,frame=0,onscreen=false,angle=.10,w=0,h=0,lastW,lastH;
      const schedule=()=>{if(onscreen&&!frame)frame=requestAnimationFrame(draw);};
      function draw(){
        frame=0;if(!onscreen||!w||!h)return;
        if(lastW!==w||lastH!==h){
          lastW=w;lastH=h;renderer.setSize(w,h,false);
          const aspect=w/h, half=Math.max(2.43,1.28/aspect);
          camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
        }
        const target=view==='back'?Math.PI+.10:.10;
        angle=motion.matches?target:angle+(target-angle)*.20;
        body.rotation.y=angle;
        for(const mesh of pickable){
          const part=mesh.userData.part;
          const selected=isSelected(part);
          // Raycasting stays on the original mesh; selection only changes its translucent trace.
          mesh.userData.trace.material=selected?wireHot:part===over?wireHover:wireNeutral;
        }
        renderer.render(scene,camera);
        viewport.dataset.render='3d';
        if(Math.abs(target-angle)>.002)schedule();
      }
      const dimensions=new ResizeObserver(([entry])=>{w=entry.contentRect.width;h=entry.contentRect.height;schedule();});
      dimensions.observe(viewport);
      const display=new IntersectionObserver(([entry])=>{onscreen=entry.isIntersecting;schedule();});
      display.observe(viewport);
      render3D=schedule;
      function hit(event){
        if(viewport.dataset.render!=='3d')return null;
        const r=canvas.getBoundingClientRect();
        if(!r.width||!r.height)return null;
        pointer.set(((event.clientX-r.left)/r.width)*2-1,-((event.clientY-r.top)/r.height)*2+1);
        ray.setFromCamera(pointer,camera);
        return ray.intersectObjects(pickable,false)[0]?.object.userData.part || null;
      }
      canvas.addEventListener('pointermove',event=>{
        if(event.pointerType==='touch')return;
        const next=hit(event);
        if(next!==over){over=next;canvas.style.cursor=over?'pointer':'default';schedule();}
      },{passive:true});
      canvas.addEventListener('pointerleave',()=>{over=null;canvas.style.cursor='default';schedule();});
      canvas.addEventListener('click',event=>{const region=hit(event);if(region)choose(region,false);});
      motion.addEventListener('change',schedule);
      canvas.addEventListener('webglcontextlost',()=>{
        delete viewport.dataset.render;
        onscreen=false;dimensions.disconnect();display.disconnect();
      });
    }catch{
      delete viewport.dataset.render;
    }
  }
  return {setLifts(next){activeLifts=[...next];render();}};
}


