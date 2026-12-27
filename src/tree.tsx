// The 3D scene: tree, decorations, gifts, snow and camera (uses the global THREE from vendor/three.min.js).
import type { Gift, Style } from './types';

declare const THREE: any;

export const COLORS: Record<string, string> = {forest:'#1f4a34',sage:'#5f7d68',navy:'#24365a',wine:'#7a2a26',cream:'#d9d1bd',plum:'#4f3159',rose:'#c3878e',teal:'#3a7a80',lilac:'#9a90bb',emerald:'#1f7048',frost:'#dfe8e6',champagne:'#b89c66',sky:'#96b9c9',charcoal:'#2c2b27',silver:'#a3a8ad'};
export type Scene = {
  el: HTMLCanvasElement;
  build(style: Style, gifts: Gift[]): void;
  onPick(f: (id: number) => void): void;
  shift(x: number, y: number, z?: number): void;
  front(): void;
};

export function createScene(stage: HTMLElement): Scene {
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const el = renderer.domElement;
  stage.append(el);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a48, .75));
  const sun = new THREE.DirectionalLight(0xfff0d8, .7); sun.position.set(5,9,6); sun.castShadow = true; scene.add(sun);
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({color:c, roughness:.7}, o));
  function mesh(g, m, x, y, z, parent) { const o = new THREE.Mesh(g, m); o.position.set(x,y,z); o.castShadow = true; parent.add(o); return o; }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let tree: any, bulbs: any[] = [], clickable: any[] = [], pick: (id: number) => void = () => {}, shiftX = 0, shiftY = 0;
  const known = new Set<number>();
  let popping: { o: any; born: number }[] = [];
  const radius = y => 2.05 * (1 - (y - .8) / 4.4);
  const spot = (y, a, k = 1) => new THREE.Vector3(Math.cos(a)*radius(y)*k, y, Math.sin(a)*radius(y)*k);
  const flat = (pts, color) => new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(pts), {depth:.1, bevelEnabled:false}), mat(color, {emissive:color, emissiveIntensity:.3}));
  const v2 = (x, y) => new THREE.Vector2(x, y);
  const poly = (n, R, r) => Array.from({length:n*2}, (_, i) => { const a = i*Math.PI/n + Math.PI/2, q = i%2 ? r : R; return v2(Math.cos(a)*q, Math.sin(a)*q); });

  function topper(kind) {
    const g = new THREE.Group(), gold = '#e9b53c';
    if (kind === 'parol') {
      g.add(flat(poly(5,.5,.2), gold));
      mesh(new THREE.TorusGeometry(.5,.028,8,40), mat('#d8453a'), 0,0,.05, g);
      for (const x of [-.3,.3]) mesh(new THREE.ConeGeometry(.09,.36,8), mat('#d8453a'), x,-.56,.05, g);
    } else if (kind === 'star') g.add(flat(poly(5,.45,.19), gold));
    else if (kind === 'diamond') g.add(flat([v2(0,.5),v2(.3,0),v2(0,-.5),v2(-.3,0)], '#9fd4e8'));
    else if (kind === 'heart') g.add(flat(Array.from({length:40}, (_, i) => { const a = i/40*Math.PI*2; return v2(16*Math.sin(a)**3*.025, (13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.025); }), '#d8455f'));
    else if (kind === 'moon') {
      const s = new THREE.Shape(); s.absarc(0,0,.42,Math.PI*.35,Math.PI*1.65,false); s.quadraticCurveTo(-.05,0,Math.cos(Math.PI*.35)*.42,Math.sin(Math.PI*.35)*.42);
      g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.1,bevelEnabled:false}), mat(gold,{emissive:gold,emissiveIntensity:.3})));
    } else {
      for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(.18,16,12), mat('#eaa0b4'), Math.cos(i*Math.PI/3)*.25, Math.sin(i*Math.PI/3)*.25, 0, g).scale.z = .4;
      mesh(new THREE.SphereGeometry(.14,16,12), mat(gold), 0,0,.06, g);
    }
    return g;
  }

  function ornament(kind, i) {
    const g = new THREE.Group();
    if (kind === 'candy') {
      const curve = new THREE.CatmullRomCurve3([[0,-.17,0],[0,.06,0],[.04,.13,0],[.1,.12,0],[.12,.05,0]].map(p => new THREE.Vector3(...p)));
      mesh(new THREE.TubeGeometry(curve,24,.03,8), mat(i%2 ? '#f4f1ea' : '#c4262c', {roughness:.3}), 0,0,0, g);
      for (const y of [-.11,-.02,.06]) mesh(new THREE.TorusGeometry(.031,.009,6,16), mat(i%2 ? '#c4262c' : '#f4f1ea'), 0,y,0, g).rotation.x = Math.PI/2;
    } else if (kind === 'gingerbread') {
      const m = mat('#a8662f'), white = mat('#fff');
      mesh(new THREE.SphereGeometry(.075,12,10), m, 0,.11,0, g);
      mesh(new THREE.BoxGeometry(.11,.15,.06), m, 0,0,0, g);
      mesh(new THREE.BoxGeometry(.26,.055,.06), m, 0,.025,0, g);
      for (const s of [-1,1]) mesh(new THREE.BoxGeometry(.055,.13,.06), m, s*.045,-.11,0, g).rotation.z = s*.3;
      for (const y of [.02,-.03]) mesh(new THREE.SphereGeometry(.015,8,8), white, 0,y,.035, g);
    } else {
      const set = {glass:['#c0272d','#e7b44c','#2e6fd6','#dfe6ee'], vintage:['#c98d6f','#8fa383','#d4ac52','#e4ddd0'], ceramic:['#f3ead9','#e2d3ba','#cbd8d2']}[kind];
      const o = mesh(new THREE.SphereGeometry(.11,20,16), mat(set[i%set.length], {metalness:kind==='ceramic'?0:.6, roughness:kind==='ceramic'?.5:.22}), 0,0,0, g);
      if (kind === 'vintage' && i%3 === 0) o.scale.y = 1.4;
    }
    return g;
  }

  function build(style, gifts) {
    if (tree) { scene.remove(tree); tree.traverse(o => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); }); }
    tree = new THREE.Group(); scene.add(tree); bulbs = []; clickable = []; popping = []; seed = 7;
    const floors = {plaster:'#cfccc5', wood:'#8a5a35', grass:'#5a8a3c', snow:'#c9d6e4', skirt:'#9c2b27'};
    mesh(new THREE.CylinderGeometry(3.3,3.1,.35,64), mat(floors[style.floor], {roughness:.95}), 0,-.18,0, tree).receiveShadow = true;
    if (style.floor === 'skirt') mesh(new THREE.TorusGeometry(3.18,.09,10,80), mat('#f4efe4'), 0,0,0, tree).rotation.x = Math.PI/2;
    mesh(new THREE.CylinderGeometry(.22,.3,1.4,16), mat('#4a2f1c'), 0,.6,0, tree);
    const base = new THREE.Color(COLORS[style.color]);
    mesh(new THREE.ConeGeometry(1.25,3.9,24), mat(base.clone().multiplyScalar(.55)), 0,2.8,0, tree);
    const N = 5200, leaves = new THREE.InstancedMesh(new THREE.ConeGeometry(.035,.34,4), mat('#ffffff'), N);
    const d = new THREE.Object3D(), c = new THREE.Color(), up = new THREE.Vector3(0,1,0);
    for (let i = 0; i < N; i++) {
      const y0 = .95 + Math.floor(rnd()*11)*.34, a = rnd()*Math.PI*2, k = .35 + Math.sqrt(rnd())*.68;
      d.position.copy(spot(y0,a,k)); d.position.y = y0 + (1-k)*.45 + rnd()*.12;
      d.quaternion.setFromUnitVectors(up, new THREE.Vector3(Math.cos(a)+rnd()-.5, -.15+rnd()*.7, Math.sin(a)+rnd()-.5).normalize());
      d.scale.setScalar(.7 + rnd()*.8); d.updateMatrix(); leaves.setMatrixAt(i, d.matrix);
      leaves.setColorAt(i, c.copy(base).offsetHSL(0, 0, (rnd()-.5)*.1 + (k>.9 ? .05 : 0)));
    }
    leaves.castShadow = true; tree.add(leaves);
    if (style.ornaments !== 'none') for (let i = 0; i < 36; i++) {
      const a = i*2.4, o = ornament(style.ornaments, i);
      o.position.copy(spot(1.1 + i/36*3, a, 1.1)); o.rotation.y = Math.PI/2 - a; tree.add(o);
    }
    if (style.lights !== 'off') {
      const pts = Array.from({length:301}, (_, i) => spot(1 + i/300*3.6, i/300*Math.PI*11, 1.09));
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),600,.008,4), mat('#17241a'), 0,0,0, tree);
      const cols = style.lights === 'warm' ? ['#ffc45c'] : ['#ff4747','#ffc41f','#3d8fff','#35c862','#ff5fc0'];
      for (let i = 0; i < 100; i++) {
        const col = cols[i%cols.length], p = pts[i*3];
        bulbs.push(mesh(new THREE.SphereGeometry(.048,8,8), new THREE.MeshStandardMaterial({color:col, emissive:col}), p.x,p.y-.05,p.z, tree));
      }
    }
    const top = topper(style.topper); top.position.y = 5.3; tree.add(top);
    // letters hang on the branches like the balls; the first ones face the front
    const heights = [2.25, 3.05, 1.55, 3.7, 2.65, 1.2];
    const seals = ['#b3262e','#2b3b60','#2f7d46','#8a4fa0','#d08a24'];
    gifts.forEach((gift, i) => {
      const row = Math.floor(i/8), n = i%8, y = heights[(i + row)%6];
      const a = Math.PI/2 + (n%2 ? 1 : -1)*Math.ceil(n/2)*.78 + row*.31;
      const g = new THREE.Group(), R = radius(y) + .27;
      g.position.set(Math.cos(a)*R, y, Math.sin(a)*R); g.rotation.y = Math.PI/2 - a; tree.add(g);
      const env = new THREE.Group(); env.rotation.z = (rnd() - .5)*.3; env.scale.setScalar(1.3); g.add(env);
      // a letter not seen before pops up, and the tree turns to show it
      if (!known.has(gift.id)) {
        known.add(gift.id); popping.push({ o: env, born: performance.now() });
        yaw = Math.PI/2 - a; idle = 0;
      }
      const paper = c => mat(c, {emissive:c, emissiveIntensity:.25});
      mesh(new THREE.BoxGeometry(.4,.27,.035), paper('#fff6e0'), 0,0,0, env);
      const flap = new THREE.Shape([v2(-.2,.135), v2(.2,.135), v2(0,-.015)]);
      mesh(new THREE.ShapeGeometry(flap), paper('#e8d5a8'), 0,0,.019, env);
      const gold = mat('#e9b53c', {metalness:.5, roughness:.35});
      mesh(new THREE.CylinderGeometry(.007,.007,.17,6), gold, 0,.22,0, env);
      mesh(new THREE.TorusGeometry(.028,.008,6,16), gold, 0,.32,0, env);
      // unopened letters keep their seal, opened ones show the paper sticking out
      if (!gift.opened) mesh(new THREE.SphereGeometry(.045,14,10), mat(seals[i%5], {roughness:.35}), 0,-.01,.03, env).scale.z = .5;
      else mesh(new THREE.BoxGeometry(.3,.13,.012), paper('#ffffff'), 0,.17,-.012, env);
      g.traverse(m => { if (m.isMesh) { m.userData.id = gift.id; clickable.push(m); } });
    });
  }

  const snow = new Float32Array(600*3);
  for (let i = 0; i < 600; i++) snow.set([(Math.random()-.5)*16, Math.random()*9, (Math.random()-.5)*16], i*3);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(snow,3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({color:0xffffff, size:.055, transparent:true, opacity:.9})));

  let yaw = 0, pitch = .2, zoom = 1, last = 0, moved = 0, pinch = 0, idle = 0;
  const pointers = new Map();
  const dist = () => { const [a,b] = [...pointers.values()]; return Math.hypot(a.x-b.x, a.y-b.y); };
  const clamp = z => Math.min(3, Math.max(.55, z));
  el.onpointerdown = e => { el.setPointerCapture(e.pointerId); pointers.set(e.pointerId,{x:e.clientX,y:e.clientY}); moved = pointers.size>1 ? 99 : 0; if (pointers.size===2) pinch = dist(); };
  el.onpointermove = e => {
    const p = pointers.get(e.pointerId); if (!p) return;
    const dx = e.clientX-p.x, dy = e.clientY-p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx)+Math.abs(dy); idle = 0;
    if (pointers.size === 2) { const n = dist(); zoom = clamp(zoom*pinch/(n||1)); pinch = n; return; }
    yaw -= dx*.008; pitch = Math.min(1.3, Math.max(0, pitch+dy*.006));
  };
  el.onpointercancel = e => pointers.delete(e.pointerId);
  el.onpointerup = e => {
    pointers.delete(e.pointerId); if (moved > 6) return;
    const ray = new THREE.Raycaster();
    ray.setFromCamera({x:e.clientX/innerWidth*2-1, y:-e.clientY/innerHeight*2+1}, camera);
    const hit = ray.intersectObjects(clickable)[0]; if (hit) pick(hit.object.userData.id);
  };
  el.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom+e.deltaY*.001); }, {passive:false});
  function resize() {
    renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth/innerHeight;
    camera.setViewOffset(innerWidth, innerHeight, -innerWidth*shiftX, innerHeight*shiftY, innerWidth, innerHeight);
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  function frame(time) {
    const dt = Math.min((time-last)/1000, .05) || 0; last = time; idle += dt;
    if (idle > 4) yaw += dt*.12;
    const R = 13.5*zoom*Math.max(1, .85/camera.aspect);
    camera.position.set(Math.sin(yaw)*Math.cos(pitch)*R, 2.5+Math.sin(pitch)*R, Math.cos(yaw)*Math.cos(pitch)*R);
    camera.lookAt(0, 2.4, 0);
    bulbs.forEach((b,i) => b.material.emissiveIntensity = .5 + .4*Math.sin(time/350+i*1.7));
    for (let i = 1; i < snow.length; i += 3) { snow[i] -= dt*.45; if (snow[i] < 0) snow[i] = 9; }
    sg.attributes.position.needsUpdate = true;
    popping = popping.filter(p => {
      const k = Math.min(1, (time - p.born)/2200);
      p.o.scale.setScalar(1.3 * Math.max(.01, k < .3 ? k/.3*2.4 : k < .7 ? 2.4 : 2.4 - 1.4*(k - .7)/.3));
      return k < 1;
    });
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return {
    build, el,
    onPick: f => pick = f,
    shift(x, y, z = 1) { shiftX = x; shiftY = y; zoom = z; resize(); },
    front() { yaw = 0; idle = 0; }
  };
}
