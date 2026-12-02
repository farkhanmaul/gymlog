const canvas=document.querySelector('#scene');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
if(canvas){
  const mast=canvas.closest('.mast');
  let visible=false, started=false, refresh=()=>{};
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(!visible) return;
    if(started){refresh();return;}
    started=true;
    if('requestIdleCallback' in window) requestIdleCallback(init,{timeout:650});
    else requestAnimationFrame(init);
  }).observe(mast);

  async function init(){
    try{
      const T=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
      const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.27;
      const scene=new T.Scene();
      const camera=new T.OrthographicCamera(-2,2,2,-2,.1,50);
      camera.position.set(0,2.2,9.5);
      camera.lookAt(0,1.29,0);
      const cabinet=new T.Group();
      const rig=new T.Group();
      rig.add(cabinet);scene.add(rig);
      const paint=(color,roughness=.68,metalness=.06)=>new T.MeshStandardMaterial({color,roughness,metalness});
      const red=paint(0xe04735), side=paint(0xa92c26), trim=paint(0xf9d8a1), violet=paint(0x2a2237), black=paint(0x15121f), lime=paint(0xbce84a,.3), steel=paint(0x9ca1aa,.36,.6);
      const redButton=paint(0xff4d35,.28), ivory=paint(0xffebbb,.6);
      const add=(geometry,material,x,y,z,rx=0,parent=cabinet)=>{
        const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.rotation.x=rx;parent.add(m);return m;
      };
      const box=(w,h,d,material,x,y,z,rx=0,parent=cabinet)=>add(new T.BoxGeometry(w,h,d),material,x,y,z,rx,parent);
      const profile=[[-.58,.08],[.58,.08],[.58,1.12],[.77,1.39],[.58,1.54],[.43,1.55],[.24,2.40],[.27,2.67],[-.56,2.67]];
      const path=new T.Shape();
      profile.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
      function shell(depth,material,x){
        const mesh=add(new T.ExtrudeGeometry(path,{depth,bevelEnabled:false}),material,x,0,0);
        mesh.rotation.y=-Math.PI/2;
      }
      shell(1.41,side,.705);shell(.065,red,.77);shell(.065,red,-.705);
      box(1.57,.15,1.27,violet,0,.08,.02);
      box(1.53,.075,1.19,black,0,.179,.038);
      box(1.51,.075,.95,red,0,2.655,-.14);
      box(1.36,.315,.085,black,0,2.48,.275);
      box(1.38,.93,.10,black,0,1.94,.365,-.23);
      box(1.22,.73,.025,violet,0,1.949,.442,-.23);
      box(1.45,.09,.53,violet,0,1.485,.514,.02);
      box(1.45,.105,.13,red,0,1.426,.768,.04);
      box(1.38,.83,.065,red,0,.714,.595);
      box(1.26,.64,.025,trim,0,.674,.641);
      function texture(w,h,paintImage){
        const c=document.createElement('canvas');c.width=w;c.height=h;paintImage(c.getContext('2d'),w,h);
        const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
        return new T.MeshBasicMaterial({map,toneMapped:false});
      }
      add(new T.PlaneGeometry(1.27,.255),texture(640,136,(c,w,h)=>{
        c.fillStyle='#ffe9b1';c.fillRect(0,0,w,h);
        c.fillStyle='#c73529';c.fillRect(0,0,w,12);c.fillRect(0,h-12,w,12);
        c.font='900 72px monospace';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#2b2239';c.fillText('GYM / LOG',w/2,h/2+3);
      }),0,2.483,.322);
      add(new T.PlaneGeometry(1.13,.65),texture(512,310,(c,w,h)=>{
        c.fillStyle='#282842';c.fillRect(0,0,w,h);
        c.strokeStyle='#565778';c.lineWidth=1;
        for(let x=0;x<w;x+=24){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
        for(let y=0;y<h;y+=24){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
        c.textAlign='center';c.font='700 24px monospace';c.fillStyle='#deff60';c.fillText('TRAINING SYSTEM',w/2,66);
        c.fillRect(120,146,272,16);c.fillRect(148,118,18,72);c.fillRect(176,103,22,101);c.fillRect(314,103,22,101);c.fillRect(346,118,18,72);
        c.fillStyle='#fff0bc';c.font='700 18px monospace';c.fillText('01 / POWER TRACKER',w/2,252);
        c.fillStyle='#15152237';for(let y=0;y<h;y+=5)c.fillRect(0,y,w,2);
      }),0,1.955,.462,-.23);
      add(new T.PlaneGeometry(1.16,.55),texture(460,220,(c,w,h)=>{
        c.fillStyle='#fbe2ae';c.fillRect(0,0,w,h);
        for(let i=0;i<4;i++){const x=125+i*62;c.fillStyle=i===3?'#393043':'#d8503a';c.beginPath();c.moveTo(x,34);c.lineTo(x+29,34);c.lineTo(x-59,185);c.lineTo(x-88,185);c.fill();}
        c.fillStyle='#342b3f';c.font='700 17px monospace';c.fillText('GL / 01',359,188);
      }),0,.677,.656);
      for(const x of [-.57,.57]){
        for(const y of [2.54,1.68,.36]) add(new T.CylinderGeometry(.018,.018,.012,10),steel,x,y,y>2?.324:y<1?.65:.49,Math.PI/2);
      }
      const button=(x,z,material)=>{
        add(new T.CylinderGeometry(.081,.081,.03,24),black,x,1.54,z);
        add(new T.CylinderGeometry(.064,.071,.027,24),material,x,1.563,z);
      };
      button(.24,.57,lime);button(.42,.6,redButton);button(.57,.49,ivory);
      add(new T.CylinderGeometry(.087,.087,.036,18),black,-.40,1.545,.59);
      add(new T.CylinderGeometry(.029,.036,.19,12),steel,-.40,1.63,.59);
      add(new T.SphereGeometry(.078,20,16),lime,-.40,1.742,.59);
      const shadow=texture(128,128,(c,w,h)=>{
        const g=c.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);g.addColorStop(0,'#100b1ca0');g.addColorStop(1,'#100b1c00');c.fillStyle=g;c.fillRect(0,0,w,h);
      });
      shadow.transparent=true;shadow.depthWrite=false;
      add(new T.PlaneGeometry(3.6,2.6),shadow,0,.012,.3,-Math.PI/2,rig);
      scene.add(new T.HemisphereLight(0xffeacf,0x6d547f,2.1));
      const key=new T.DirectionalLight(0xffead1,3);key.position.set(3,5,4);scene.add(key);
      const edge=new T.DirectionalLight(0xd3bcff,2.1);edge.position.set(-3,3,-4);scene.add(edge);
      const stage=canvas.closest('.arc-stage')||mast;
      stage.style.touchAction='pan-y';
      let width=0,height=0,lastW,lastH,frame=0,pointerX=0,pointerY=0,angle=.52,tilt=0;
      let ready=false;
      function render(){
        frame=0;
        if(!visible||!width||!height) return;
        if(lastW!==width||lastH!==height){
          lastW=width;lastH=height;renderer.setSize(width,height,false);
          const aspect=width/height;
          const view=Math.max(width<480?3.7:3.24,2.64/aspect);
          camera.left=-view*aspect/2;camera.right=view*aspect/2;
          camera.top=view/2;camera.bottom=-view/2;camera.updateProjectionMatrix();
        }
        const reduce=motion.matches;
        const scroll=Math.min(Math.max(-mast.getBoundingClientRect().top,0)/Math.max(height,1),1);
        const aim=reduce?.52:.52+pointerX*.28+scroll*.48;
        const aimTilt=reduce?0:pointerY*.065;
        angle+= (aim-angle)*(reduce?1:.19);
        tilt+= (aimTilt-tilt)*(reduce?1:.19);
        rig.rotation.y=angle;cabinet.rotation.z=-.075+tilt;
        renderer.render(scene,camera);
        if(!ready){stage.dataset.webgl='ready';ready=true;}
        if(Math.abs(aim-angle)>.002||Math.abs(aimTilt-tilt)>.002) refresh();
      }
      refresh=()=>{if(visible&&!frame)frame=requestAnimationFrame(render);};
      new ResizeObserver(([entry])=>{({width,height}=entry.contentRect);refresh();}).observe(canvas);
      stage.addEventListener('pointermove',e=>{
        if(motion.matches||e.pointerType==='touch') return;
        const b=stage.getBoundingClientRect();
        pointerX=(e.clientX-b.left)/b.width-.5;pointerY=(e.clientY-b.top)/b.height-.5;refresh();
      },{passive:true});
      stage.addEventListener('pointerleave',()=>{pointerX=0;pointerY=0;refresh();});
      addEventListener('scroll',()=>{if(!motion.matches)refresh();},{passive:true});
      motion.addEventListener('change',refresh);
      canvas.addEventListener('webglcontextlost',()=>{delete stage.dataset.webgl;});
    }catch{canvas.hidden=true;}
  }
}
