/* Meniscus page, "How it tears" card: how a twist under load tears the meniscus, in 3D.
   Real CT knee bones (assets/knee-hero/knee-bones.glb: femur, tibia + fibula; NIH 3D, CC0; units mm, lateral side = +x)
   seen close up from the front-inner side, with both menisci on the shin bone. One loop (about 7 s):
     1  load   the thigh bone comes down onto the shin bone, the menisci squash          [data-phase="1"]
     2  plant  held under load (the foot stays planted)                                  [data-phase="2"]
     3  twist  the thigh bone twists on the shin bone (up to ~28°, shown in [data-twist])  [data-phase="3"]
     4  tear   a red split runs along the inner (medial) meniscus, with a flash            [data-phase="4"]
     then the joint unloads and untwists, the tear fades, and it starts again.
   Mounted by condition.js ([data-glass3d]); adds .is-3d to the root once the first frame is drawn (the still shows until then). */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js/+esm";
import { MeshoptDecoder } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/meshopt_decoder.module.js/+esm";

const VERT = `
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
// glass bone: ice-blue body with a bright rim; fades out away from the joint line (uFade, mm)
const BONE_FRAG = `
  uniform vec2 uFade; uniform float uStress;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    vec3 n = normalize(vN), v = normalize(vV);
    float f = pow(1.0 - abs(dot(n, v)), 2.0);
    vec3 p = vW * .06;
    float grain = .5 + .5 * sin(p.x * 3.1 + sin(p.y * 2.3)) * sin(p.y * 4.7 + sin(p.z * 2.9));
    float fade = 1.0 - smoothstep(uFade.x, uFade.y, abs(vW.y));
    float near = exp(-vW.y * vW.y / 500.0);
    vec3 core = mix(vec3(.10, .32, .58), vec3(.36, .70, .98), grain);
    vec3 c = mix(core, vec3(.86, .97, 1.0), f) + vec3(1.0, .35, .3) * near * uStress * .35;
    gl_FragColor = vec4(c, (.10 + .78 * f + grain * .06) * fade);
  }`;
const GLOW_FRAG = `
  uniform vec2 uFade;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4);
    float fade = 1.0 - smoothstep(uFade.x, uFade.y, abs(vW.y));
    vec3 c = vec3(.25, .62, 1.0) * f * .6 * fade;
    float a = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);
    gl_FragColor = vec4(c / max(a, .001), a);
  }`;
// menisci: pearly white-cyan, turning red where stressed (uHot = 0..1, only on the torn side)
const MEN_FRAG = `
  uniform float uHot; uniform float uAlpha;
  varying vec3 vN; varying vec3 vV;
  void main(){
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.8);
    vec3 base = mix(vec3(.85, .95, 1.0), vec3(1.0), f * .8);
    vec3 hot = mix(vec3(1.0, .45, .42), vec3(1.0, .8, .75), f);
    gl_FragColor = vec4(mix(base, hot, uHot), clamp(uAlpha + f * .45, 0.0, 1.0));
  }`;

function glowTexture(r, g, b) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), grd = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, `rgba(${r},${g},${b},.95)`); grd.addColorStop(.35, `rgba(${r},${g},${b},.35)`); grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = grd; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function mount(root) {
  const canvas = root.querySelector("canvas");
  if (!canvas) return;
  const base = new URL(root.getAttribute("data-assets") || "assets/knee-hero/", document.baseURI).href;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const filesUrl = window.__MSC_FILES && window.__MSC_FILES["knee-bones.glb"];   // single-file share copy
  const gltf = await loader.loadAsync(filesUrl || base + "knee-bones.glb");
  gltf.scene.updateMatrixWorld(true);
  const JOINT = new THREE.Vector3(190, -470, -235);
  const bake = (re) => {
    let src = null; gltf.scene.traverse((o) => { if (o.isMesh && re.test(o.name)) src = o; });
    if (!src) return null;
    const a = src.geometry.getAttribute("position"), out = new Float32Array(a.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(src.matrixWorld).sub(JOINT); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(out, 3));
    if (src.geometry.index) g.setIndex(Array.from(src.geometry.index.array));
    g.computeVertexNormals(); return g;
  };
  const gFem = bake(/femur/i), gTib = bake(/tibia|fibula/i);
  if (!gFem || !gTib) throw new Error("knee-bones.glb: femur / tibia not found");
  gTib.computeBoundingBox(); gFem.computeBoundingBox();
  const tibTop = gTib.boundingBox.max.y, femLow = gFem.boundingBox.min.y;

  /* ---------- scene ---------- */
  const stress = { value: 0 };
  const boneMat = (fade) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BONE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uFade: { value: new THREE.Vector2(fade[0], fade[1]) }, uStress: stress } });
  const glowMat = (fade) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uFade: { value: new THREE.Vector2(fade[0], fade[1]) } } });
  const scene = new THREE.Scene(), knee = new THREE.Group(), femG = new THREE.Group(), tibG = new THREE.Group();
  knee.add(femG, tibG); scene.add(knee);
  for (const [g, grp, fade] of [[gFem, femG, [55, 120]], [gTib, tibG, [50, 115]]]) {
    const m = new THREE.Mesh(g, boneMat(fade)); m.renderOrder = 1; grp.add(m);
    const gl = new THREE.Mesh(g, glowMat(fade)); gl.renderOrder = 5; grp.add(gl);
  }

  // menisci: two C-shaped rings on the plateau (medial = -x, wider C; lateral = +x, nearly an O)
  const plateau = (side) => {
    const a = gTib.getAttribute("position"), c = new THREE.Vector3(); let k = 0;
    for (let i = 0; i < a.count; i++) { const y = a.getY(i), x = a.getX(i); if (y > tibTop - 7 && Math.sign(x) === side) { c.x += x; c.y += y; c.z += a.getZ(i); k++; } }
    return c.multiplyScalar(1 / Math.max(1, k));
  };
  const menU = [{ uHot: { value: 0 }, uAlpha: { value: .42 } }, { uHot: { value: 0 }, uAlpha: { value: .36 } }];
  const menisci = [];
  [[-1, Math.PI * 1.55, 15], [1, Math.PI * 1.8, 13]].forEach(([side, arc, R], i) => {
    const c = plateau(side);
    const geo = new THREE.TorusGeometry(R, 3.4, 16, 72, arc); geo.rotateX(-Math.PI / 2); geo.scale(1, .8, 1);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: MEN_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: menU[i] }));
    m.renderOrder = 3; m.rotation.y = (side > 0 ? Math.PI : 0) + (Math.PI * 2 - arc) / 2;
    m.position.set(c.x, tibTop + 1.6, c.z); m.userData = { R, arc };
    tibG.add(m); menisci.push(m);
  });

  // the tear: a jagged red split along the top of the medial meniscus, on the part that faces the viewer
  const med = menisci[0], { R, arc } = med.userData;
  knee.rotation.y = .55;   // inner (medial) side turned towards the camera
  scene.updateMatrixWorld(true);
  const toWorld = (a, r, y) => med.localToWorld(new THREE.Vector3(r * Math.cos(a), y, -r * Math.sin(a)));
  let bestA = arc / 2, bestZ = -Infinity;
  for (let a = .25; a < arc - .25; a += .02) { const z = toWorld(a, R, 0).z; if (z > bestZ) { bestZ = z; bestA = a; } }
  const a0 = Math.max(.2, bestA - .75), a1 = Math.min(arc - .2, bestA + .75), pts = [];
  for (let i = 0; i <= 26; i++) { const t = i / 26, a = a0 + (a1 - a0) * t; pts.push(new THREE.Vector3((R + Math.sin(i * 2.7) * .9) * Math.cos(a), 2.5, -(R + Math.sin(i * 2.7) * .9) * Math.sin(a))); }
  const tearGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, .75, 8, false);
  const tearMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0, depthTest: false, blending: THREE.AdditiveBlending });
  const tear = new THREE.Mesh(tearGeo, tearMat); tear.renderOrder = 8; med.add(tear);
  const tearCount = tearGeo.index.count;
  const midP = pts[13].clone();
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(255, 70, 60), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  flash.position.copy(midP); flash.renderOrder = 9; med.add(flash);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(150, 215, 255), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 }));
  halo.scale.setScalar(150); halo.renderOrder = 0; scene.add(halo);
  // twist marker: a dashed arc around the thigh bone that fills as it twists
  const twistMat = new THREE.LineDashedMaterial({ color: 0x7fd3f7, dashSize: 3, gapSize: 2.4, transparent: true, opacity: 0, depthTest: false });
  const twistPts = []; for (let i = 0; i <= 48; i++) { const a = -Math.PI * .1 + i / 48 * Math.PI * 1.2; twistPts.push(new THREE.Vector3(Math.cos(a) * 46, 0, Math.sin(a) * 46)); }
  const twistLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(twistPts), twistMat); twistLine.computeLineDistances(); twistLine.renderOrder = 7;
  twistLine.position.set(0, femLow + 40, 0); knee.add(twistLine);

  /* ---------- renderer / camera ---------- */
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(26, 1, 5, 5000);
  let W = 0, H = 0;
  const size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === W && h === H) return; W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(canvas);

  /* ---------- readout ---------- */
  const degEl = root.querySelector("[data-twist]"), steps = [...root.querySelectorAll("[data-phase]")];
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const LOOP = 7.2;
  let lastDeg = -1, lastPhase = -1;
  function pose(t) {
    const u = t % LOOP;
    const load = sm(.3, 1.4, u) * (1 - sm(5.4, 6.4, u));
    const twist = sm(2.0, 3.6, u) * (1 - sm(5.2, 6.4, u));
    const tearK = sm(3.1, 3.9, u) * (1 - sm(6.2, 7.1, u));
    const fl = sm(3.5, 3.8, u) * (1 - sm(3.8, 4.8, u));
    // thigh bone: comes down (gap 12 mm -> 1 mm) and twists inwards; the menisci squash under it
    femG.position.y = 12 - 11 * load;
    femG.rotation.y = -THREE.MathUtils.degToRad(28) * twist;
    for (const m of menisci) { m.scale.set(1 + .05 * load, 1 - .32 * load, 1 + .05 * load); }
    menU[0].uHot.value = Math.min(1, .35 * load + .65 * tearK);
    stress.value = .4 * load * twist + .6 * fl;
    // the split runs along the meniscus as it opens (draw range grows), then glows until the joint unloads
    tearMat.opacity = .95 * tearK; tearGeo.setDrawRange(0, Math.floor(tearCount * sm(3.1, 3.7, u) / 3) * 3);
    flash.material.opacity = fl; flash.scale.setScalar(20 + 46 * fl);
    twistMat.opacity = .8 * twist; twistLine.rotation.y = femG.rotation.y;
    halo.material.opacity = .35 + .15 * Math.sin(t * 1.4);
    // camera: front-inner side, looking slightly down onto the shin bone so both menisci show
    const fitW = 135, fitH = 155, tanF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(fitH / 2 / tanF, fitW / 2 / tanF / camera.aspect);
    const el = .32, sway = Math.sin(t * .35) * .08;
    knee.rotation.y = .55 + sway;
    camera.position.set(0, Math.sin(el) * dist, Math.cos(el) * dist); camera.lookAt(0, 2, 0);
    // readout
    const deg = Math.round(28 * twist);
    if (degEl && deg !== lastDeg) { degEl.textContent = deg; lastDeg = deg; }
    const phase = u < .3 ? 0 : u < 2.0 ? (u < 1.4 ? 1 : 2) : u < 3.6 ? 3 : u < 5.4 ? 4 : 0;
    if (phase !== lastPhase) { steps.forEach((s) => s.classList.toggle("is-on", +s.getAttribute("data-phase") <= phase && phase > 0)); root.classList.toggle("is-torn", phase === 4); lastPhase = phase; }
  }

  /* ---------- loop, only while on screen ---------- */
  const clock = new THREE.Clock(); let raf = 0, t = 0, visible = true, shown = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame() {
    raf = 0; if (!visible || document.hidden) return;
    t += Math.min(.1, clock.getDelta());
    size(); pose(reduced ? 4.2 : t); renderer.render(scene, camera);
    if (!shown) { shown = true; root.classList.add("is-3d"); }
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  // ?msc-debug: draw one moment of the loop (seconds) for checking stills
  if (/[?&]msc-debug\b/.test(location.search)) window.__tearAt = (u) => { size(); pose(u); renderer.render(scene, camera); };
  const start = () => { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "60px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
