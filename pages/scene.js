const canvas = document.querySelector('#scene');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let visible = false;
let started = false;
let refresh = () => {};
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (!visible) return;
  if (started) { refresh(); return; }
  started = true;
  if ('requestIdleCallback' in window) window.requestIdleCallback(start, {timeout:600});
  else requestAnimationFrame(start);
}).observe(canvas);

async function start() {
  try {
    const T = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
    const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(36, 1, .1, 80);
    camera.position.set(0, 2.4, 10);
    camera.lookAt(0, 0, 0);
    const group = new T.Group();
    scene.add(group);
    const steel = new T.MeshStandardMaterial({color:0x91a3a5,metalness:.65,roughness:.29});
    const green = new T.MeshStandardMaterial({color:0x224b39,metalness:.25,roughness:.38});
    const cream = new T.MeshStandardMaterial({color:0xc4d3a6,roughness:.46});
    function cylinder(radius, length, at, material) {
      const object = new T.Mesh(new T.CylinderGeometry(radius,radius,length,64),material);
      object.rotation.z = Math.PI / 2;
      object.position.x = at;
      group.add(object);
    }
    cylinder(.16,5.8,0,steel);
    for (const side of [-1,1]) {
      cylinder(.87,.32,1.86*side,green);
      cylinder(.75,.29,2.19*side,green);
      cylinder(.62,.25,2.48*side,cream);
      cylinder(.23,.2,2.77*side,steel);
    }
    scene.add(new T.HemisphereLight(0xffffff,0x455a45,2.4));
    const key = new T.DirectionalLight(0xfff5da,3.6);
    key.position.set(3,5,6);
    scene.add(key);
    let lastProgress;
    let lastWidth;
    let lastHeight;
    let width;
    let height;
    function draw() {
      if (!visible || !width || !height) return;
      const progress = motion.matches ? 0 : Math.min(1, scrollY / 640);
      const resized = width !== lastWidth || height !== lastHeight;
      if (!resized && progress === lastProgress) return;
      if (resized) {
        renderer.setSize(width,height,false);
        camera.aspect = width/height;
        camera.updateProjectionMatrix();
        lastWidth = width;
        lastHeight = height;
      }
      lastProgress = progress;
      group.rotation.set(.14, -.35 + progress * 1.05, -.37 + progress * .54);
      group.position.y = -progress * .22;
      renderer.render(scene,camera);
    }
    let frame = 0;
    refresh = () => {
      if (!visible || frame) return;
      frame = requestAnimationFrame(() => { frame = 0; draw(); });
    };
    new ResizeObserver(([entry]) => {
      ({width,height} = entry.contentRect);
      refresh();
    }).observe(canvas);
    addEventListener('scroll', () => { if (!motion.matches) refresh(); }, {passive:true});
    motion.addEventListener('change',refresh);
  } catch {
    canvas.hidden = true;
  }
}
