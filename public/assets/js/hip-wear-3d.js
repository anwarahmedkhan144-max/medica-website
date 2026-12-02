/* Hip page, "Wear in the ball and socket" card: how load and age wear the hip joint, in 3D (live, looping ~9 s).
   Models: assets/models/hip-parts.bin (BodyParts3D, CC BY-SA 2.1 JP — see assets/models/SOURCES.txt), the same as the
   3D hip banner (hip-joint-3d.js). Close-up of the ball and socket from the front-outer side. The card's four steps:
     1  cushion  thick, pearly cartilage on the ball; the hip moves gently                       [data-phase="1"]
     2  thin     body-weight arrows press down; the cartilage thins (% in [data-twist])           [data-phase="2"]
     3  rub      the ball settles into the socket; sparks where bone meets bone                    [data-phase="3"]
     4  pain     the joint glows and pulses red; the "Worn hip joint" flag shows (.is-torn)          [data-phase="4"]
   then it eases back and starts again. Mounted by condition.js ([data-glass3d]); adds .is-3d once drawn. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";

const VERT = `varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vL;
  void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vL = position; vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`;
const BONE = `uniform float uHot; uniform vec3 uHotP; uniform float uHotR; uniform float uFade;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ vec3 n=normalize(vN), v=normalize(vV); float f=pow(1.0-abs(dot(n,v)),2.0); vec3 p=vW*.05;
    float grain=.5+.5*sin(p.x*3.1+sin(p.y*2.3))*sin(p.y*4.7+sin(p.z*2.9));
    float d=length(vW-uHotP); float fade=1.0-smoothstep(uFade*.55,uFade,d);
    vec3 core=mix(vec3(.10,.32,.58),vec3(.36,.70,.98),grain); vec3 c=mix(core,vec3(.86,.97,1.0),f);
    float h=uHot*exp(-d*d/(uHotR*uHotR)); c=mix(c,vec3(1.0,.36,.32)+f*.3,h*.85);
    gl_FragColor=vec4(c,(.10+.78*f+grain*.06+h*.25)*fade); }`;
const GLOW = `uniform vec3 uHotP; uniform float uFade; varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.4); float fade=1.0-smoothstep(uFade*.55,uFade,length(vW-uHotP));
    vec3 c=vec3(.25,.62,1.0)*f*.6*fade; float a=clamp(max(c.r,max(c.g,c.b)),0.0,1.0); gl_FragColor=vec4(c/max(a,.001),a); }`;
const MUSCLE = `uniform float uOp; varying vec3 vN; varying vec3 vV; varying vec3 vL;
  void main(){ float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.6); float s=.5+.5*sin(vL.x*1.3+vL.z*.35); float fib=smoothstep(.65,1.0,s);
    vec3 c=mix(vec3(.62,.16,.2),vec3(1.0,.56,.5),clamp(f*.9+fib*.35,0.0,1.0));
    float band=1.0-smoothstep(60.0,110.0,length(vL)); gl_FragColor=vec4(c,clamp(.05+f*.35+fib*.08,0.0,1.0)*uOp*band); }`;
// cartilage: pearly white-cyan when healthy; uWear dulls it to a yellowed, cracked look; uHot turns it red
const CART = `uniform float uWear; uniform float uHot; varying vec3 vN; varying vec3 vV; varying vec3 vL;
  void main(){ float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.7);
    vec3 healthy=mix(vec3(.80,.93,1.0),vec3(1.0),f*.7+.1), worn=mix(vec3(.86,.78,.62),vec3(.98,.92,.8),f*.6);
    float crack=step(.78,fract(sin(dot(floor(vL*.55),vec3(12.9,78.2,37.7)))*43758.5));
    vec3 c=mix(healthy,worn,uWear); c=mix(c,c*.72,crack*uWear); c=mix(c,vec3(1.0,.38,.34),uHot*(.75+.25*crack));
    gl_FragColor=vec4(c,clamp(.34+f*.45+uHot*.2,0.0,1.0)); }`;

function glowTex(r, g, b) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, `rgba(${r},${g},${b},.95)`); q.addColorStop(.35, `rgba(${r},${g},${b},.35)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = q; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// hip-parts.bin -> { key: BufferGeometry } (y up, front = +z), mm   (same reader as hip-joint-3d.js)
async function loadParts(url) {
  const filesUrl = window.__MSC_FILES && window.__MSC_FILES["hip-parts.bin"];
  const buf = await (await fetch(filesUrl || url)).arrayBuffer(), dv = new DataView(buf);
  const jlen = dv.getUint32(4, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jlen))), base = 8 + jlen, out = {};
  for (const m of info.meshes) {
    const q = new Int16Array(buf, base + m.pos, m.vcount * 3), pos = new Float32Array(m.vcount * 3);
    for (let i = 0; i < m.vcount; i++) {
      const x = q[i * 3] * m.q + m.center[0], y = q[i * 3 + 1] * m.q + m.center[1], z = q[i * 3 + 2] * m.q + m.center[2];
      pos[i * 3] = x; pos[i * 3 + 1] = z; pos[i * 3 + 2] = -y;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.BufferAttribute(m.idx32 ? new Uint32Array(buf, base + m.ind, m.icount) : new Uint16Array(buf, base + m.ind, m.icount), 1));
    g.computeVertexNormals(); out[m.key] = g;
  }
  return out;
}

export async function mount(root) {
  const canvas = root.querySelector("canvas");
  if (!canvas) return;
  const P = await loadParts(new URL("assets/models/hip-parts.bin", document.baseURI).href);
  const gHip = P.pelvis, gFem = P.femur, gGmed = P.gmed, gGmin = P.gmin;
  const pts = (g, keep) => { const a = g.getAttribute("position"), v = new THREE.Vector3(), out = []; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (keep(v)) out.push(v.clone()); } return out; };
  const mean = (arr) => arr.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, arr.length));
  gFem.computeBoundingBox(); const fTop = gFem.boundingBox.max.y;
  const headPts = pts(gFem, (v) => v.y > fTop - 46 && v.x > -98);
  const H0 = mean(headPts), headR = headPts.reduce((s, p) => s + p.distanceTo(H0), 0) / headPts.length * 1.02;
  for (const g of [gHip, gFem, gGmed, gGmin]) g.translate(-H0.x, -H0.y, -H0.z);
  const sockPts = pts(gHip, (v) => { const d = v.length(); return d > headR - 4 && d < headR + 7; });
  const sockN = mean(sockPts.map((p) => p.clone().normalize())).normalize().negate();   // socket opening (points outwards)

  /* ---------- scene ---------- */
  const scene = new THREE.Scene(), hip = new THREE.Group(), femG = new THREE.Group(); hip.add(femG); scene.add(hip);
  const hot = { value: 0 }, hotP = { value: new THREE.Vector3() };
  const boneU = (fade) => ({ uHot: hot, uHotP: hotP, uHotR: { value: headR * 1.5 }, uFade: { value: fade } });
  const addBone = (g, grp, fade) => {
    const u = boneU(fade);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BONE, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u })); m.renderOrder = 1; grp.add(m);
    const gl = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u })); gl.renderOrder = 5; grp.add(gl);
  };
  addBone(gHip, hip, 130); addBone(gFem, femG, 120);
  const mus = { value: .7 };
  for (const g of [gGmed, gGmin]) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: MUSCLE, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uOp: mus } })); m.renderOrder = 2; hip.add(m); }
  // cartilage cap on the ball (dome facing into the socket); its thickness is animated by scaling
  const cartU = { uWear: { value: 0 }, uHot: { value: 0 } };
  const cart = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 36, 0, Math.PI * 2, 0, Math.PI * .6), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: CART, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: cartU }));
  cart.renderOrder = 4; femG.add(cart);
  cart.lookAt(sockN.clone().negate()); cart.rotateX(Math.PI / 2);
  // contact point (top of the ball, inside the socket) + sparks + red glow
  const contact = sockN.clone().negate().multiplyScalar(headR * .92);
  const NS = 46, sp = new Float32Array(NS * 3), sv = [];
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < NS; i++) sv.push(new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(2 + rnd() * 9));
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const smat = new THREE.PointsMaterial({ color: 0xffb08a, size: 5.5, sizeAttenuation: true, transparent: true, opacity: 0, depthTest: false, blending: THREE.AdditiveBlending, map: glowTex(255, 200, 160) });
  const sparks = new THREE.Points(sgeo, smat); sparks.renderOrder = 9; hip.add(sparks);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 70, 60), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  flash.position.copy(contact); flash.renderOrder = 8; hip.add(flash);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(150, 215, 255), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .45 }));
  halo.scale.setScalar(170); halo.renderOrder = 0; scene.add(halo);
  // load arrows: three chevrons above the joint pressing down (body weight)
  const arrows = new THREE.Group(); hip.add(arrows);
  const arrMat = new THREE.MeshBasicMaterial({ color: 0x7fd3f7, transparent: true, opacity: 0, depthTest: false, blending: THREE.AdditiveBlending });
  for (let i = -1; i <= 1; i++) {
    const a = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 16, 10), arrMat); shaft.position.y = 9;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(3.2, 7, 16), arrMat); tip.rotation.x = Math.PI;
    a.add(shaft, tip); a.position.set(i * 16, headR + 34, i === 0 ? 4 : 0); a.renderOrder = 9; arrows.add(a);
  }

  /* ---------- renderer / camera ---------- */
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(26, 1, 5, 5000);
  let W = 0, H = 0;
  const size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === W && h === H) return; W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(canvas);

  /* ---------- animation ---------- */
  const pctEl = root.querySelector("[data-twist]"), steps = [...root.querySelectorAll("[data-phase]")];
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const LOOP = 9;
  let lastPct = -1, lastPhase = -1;
  const v = new THREE.Vector3();
  function pose(t) {
    const u = t % LOOP;
    const back = 1 - sm(7.4, 8.7, u);
    const thin = sm(2.0, 4.0, u) * back;                    // 2: cartilage thins
    const rub = sm(4.0, 5.2, u) * back;                     // 3: ball settles, bone meets bone
    const pain = sm(5.4, 6.0, u) * back;                    // 4: red, pulsing
    const load = sm(1.8, 2.3, u) * (1 - sm(5.2, 5.8, u));   // weight arrows during 2-3
    // the hip moves gently (flexes a little) while healthy, then stiffens
    const swing = Math.sin(t * 1.4) * THREE.MathUtils.degToRad(9) * (1 - .85 * rub);
    femG.rotation.set(-swing, 0, 0);
    // cartilage thickness: 4 mm healthy -> 0.6 mm worn (shown as a % on the card)
    const th = 4 - 3.4 * thin;
    cart.scale.setScalar(headR + th);
    cartU.uWear.value = thin;
    // the ball settles into the socket as the cushion goes
    femG.position.copy(sockN).multiplyScalar(-2.4 * rub);
    const pulse = .5 + .5 * Math.sin(t * 5);
    hot.value = pain * (.65 + .35 * pulse);
    cartU.uHot.value = Math.max(rub * .35, pain * (.7 + .3 * pulse));
    scene.updateMatrixWorld(true); hotP.value.copy(contact).applyMatrix4(hip.matrixWorld);
    // sparks at the contact point while bone rubs on bone
    const sOn = rub * (1 - pain * .4), sp2 = sgeo.attributes.position.array;
    for (let i = 0; i < NS; i++) { const k = ((t * 1.7 + i * .37) % 1); v.copy(sv[i]).multiplyScalar(.3 + k).add(contact); sp2[i * 3] = v.x; sp2[i * 3 + 1] = v.y; sp2[i * 3 + 2] = v.z; }
    sgeo.attributes.position.needsUpdate = true; smat.opacity = .9 * sOn * (.6 + .4 * Math.sin(t * 13));
    flash.material.opacity = .8 * pain * (.6 + .4 * pulse) + .25 * rub; flash.scale.setScalar(46 + 26 * pain * pulse);
    // weight arrows bob down
    arrMat.opacity = .85 * load; arrows.position.y = -5 * ((t * 1.3) % 1) * load;
    mus.value = .55 - .3 * thin;
    halo.position.copy(hotP.value); halo.material.opacity = .35 + .1 * Math.sin(t * 1.4);
    // camera: front-outer three-quarter close-up of the ball and socket
    hip.rotation.y = THREE.MathUtils.degToRad(-38) + Math.sin(t * .3) * .06;
    const fitW = 150, fitH = 150, tanF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(fitH / 2 / tanF, fitW / 2 / tanF / camera.aspect), el = THREE.MathUtils.degToRad(10);
    camera.position.set(0, 6 + Math.sin(el) * dist, Math.cos(el) * dist); camera.lookAt(0, 6, 0);
    // readout + steps
    const pct = Math.round(100 - 85 * thin);
    if (pctEl && pct !== lastPct) { pctEl.textContent = pct; lastPct = pct; }
    const phase = u < .3 || u > 7.4 ? 0 : u < 2.0 ? 1 : u < 4.0 ? 2 : u < 5.4 ? 3 : 4;
    if (phase !== lastPhase) { steps.forEach((s) => s.classList.toggle("is-on", +s.getAttribute("data-phase") <= phase && phase > 0)); root.classList.toggle("is-torn", phase === 4); lastPhase = phase; }
  }

  /* ---------- loop, only while on screen ---------- */
  const clock = new THREE.Clock(); let raf = 0, t = 0, visible = true, shown = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame() {
    raf = 0; if (!visible || document.hidden) return;
    t += Math.min(.1, clock.getDelta());
    size(); pose(reduced ? 6.2 : t); renderer.render(scene, camera);
    if (!shown) { shown = true; root.classList.add("is-3d"); }
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  if (/[?&]msc-debug\b/.test(location.search)) window.__hipWearAt = (u) => { size(); pose(u); renderer.render(scene, camera); };
  const start = () => { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "60px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
