/* Hip bursitis page, "Pressure on the outer hip" card: a live 3D view of the real hip bones from the front and outer side
   (ivory, lit like a medical model, as on the tendon and labrum cards) with the gluteus medius and minimus running from the
   pelvis to the bony point on the outer thigh bone (greater trochanter). Between that bony point and the tendons sits the
   trochanteric bursa, a small fluid-filled sac. Loops ~10 s. Models: assets/models/hip-parts.bin (BodyParts3D,
   CC BY-SA 2.1 JP — see assets/models/SOURCES.txt). The tendon end of each muscle is bound to the thigh bone.
   The card's four steps:
     1  the bursa cushions the tendons: a calm, cool-blue sac on the bony point                    [data-phase="1"]
     2  repeated friction: the leg swings back and forth, the tendons rub over the bursa (flashes)  [data-phase="2"]
     3  the bursa swells, warming to amber                                                         [data-phase="3"]
     4  inflamed: red, throbbing, heat sparks — outer-hip pain (.is-torn on the card)              [data-phase="4"]
   [data-twist] shows the bursa swelling in %. Mounted by condition.js ([data-glass3d]); adds .is-3d once drawn. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";

const VERT = `varying vec3 vN; varying vec3 vW;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
// ivory bone (as on the labrum card): two soft lights, a cool rim, a fade with distance from the joint
const BONE = `uniform vec3 uCol, uC; uniform float uR, uW, uOp, uHot; uniform vec3 uHotP;
  varying vec3 vN; varying vec3 vW;
  void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
    if (dot(n, v) < 0.0) n = -n;
    vec3 L1 = normalize(vec3(-.55, .75, .45)), L2 = normalize(vec3(.6, -.15, .75));
    float d = max(dot(n, L1), 0.0) * .75 + max(dot(n, L2), 0.0) * .28 + .3;
    float f = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 c = uCol * d + vec3(.45, .75, 1.0) * f * .55;
    float h = uHot * exp(-pow(length(vW - uHotP), 2.0) / 220.0); c = mix(c, vec3(1.0, .45, .35), h * .6);
    float fade = 1.0 - smoothstep(uR, uR + uW, length(vW - uC));
    if (fade < .01) discard;
    gl_FragColor = vec4(c, fade * uOp); }`;
// gluteal muscle + tendon: s runs from the top of the muscle (0) to its attachment (1). The end (w) follows the thigh bone
// (uFem), so the tendon stretches as the thigh swings in.
const MUS_VERT = `uniform vec3 uTop, uAx; uniform float uLen; uniform mat4 uFem; varying vec3 vN; varying vec3 vW; varying vec3 vP; varying float vS;
  void main(){ vS = dot(position - uTop, uAx) / uLen; float w = smoothstep(.35, .95, vS);
    vec3 p = mix(position, (uFem * vec4(position, 1.0)).xyz, w); vP = position;
    vec4 wp = modelMatrix * vec4(p, 1.0); vW = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * wp; }`;
const MUS_FRAG = `uniform float uT, uOn, uFlow, uStrain, uTear, uOp; uniform vec3 uE1, uE2;
  varying vec3 vN; varying vec3 vW; varying vec3 vP; varying float vS;
  float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main(){ float s = clamp(vS, 0.0, 1.0), tz = smoothstep(.6, .88, s);
    vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.0) n = -n;
    float d = max(dot(n, normalize(vec3(-.55, .75, .45))), 0.0) * .7 + .35, f = pow(1.0 - max(dot(n, v), 0.0), 2.0);
    float fib = .5 + .5 * sin(dot(vP, uE1) * .7 + sin(dot(vP, uE2) * .2) * 2.0);
    vec3 mus = mix(vec3(.72, .30, .32), vec3(.9, .48, .46), fib) * d;                   /* muscle: soft red with fibre lines */
    vec3 ten = mix(vec3(.95, .92, .86), vec3(1.0, 1.0, .97), fib) * (d + .1);           /* tendon: pale, glossy */
    vec3 c = mix(mus, ten, tz) + vec3(.6, .85, 1.0) * f * .35;
    c += vec3(1.0, .55, .5) * uOn * .18 * (1.0 - tz);                                  /* muscle switched on */
    float p1 = fract(s * 1.4 - uT * .6), pulse = exp(-pow(p1 - .5, 2.0) / .006) * uFlow;
    c += pulse * vec3(1.0, .85, .5) * .5;
    c = mix(c, vec3(1.0, .62, .22) * (d + .25), tz * uStrain * (1.0 - uTear) * .85);    /* stretched: amber */
    c = mix(c, vec3(1.0, .22, .2) * (d + .35 + .25 * sin(uT * 6.0)), tz * uTear);       /* torn: red */
    gl_FragColor = vec4(c, uOp * mix(.8, .95, tz)); }`;
// the bursa: a glossy fluid-filled sac; uHeat 0 = calm (cool blue) .. 1 = inflamed (red), with fluid swirling inside
const SAC = `uniform float uOp, uT, uHeat, uRub; varying vec3 vN; varying vec3 vW;
  void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.0) n = -n;
    float d = max(dot(n, normalize(vec3(-.55, .75, .45))), 0.0) * .6 + .4, f = pow(1.0 - max(dot(n, v), 0.0), 1.6);
    float flow = .5 + .5 * sin(vW.y * .35 + uT * 1.8 + sin(vW.z * .3 - uT * 1.2) * 2.4);
    vec3 cool = vec3(.3, .58, .92), hot = vec3(.96, .24, .2);
    vec3 c = mix(cool, hot, uHeat) * (.55 + .35 * d + .25 * flow) + mix(vec3(.85, .96, 1.0), vec3(1.0, .72, .55), uHeat) * f * .55;
    c += vec3(1.0, .8, .55) * uRub * .35;
    gl_FragColor = vec4(c, (.66 + .32 * f) * uOp); }`;
const SPARK_VERT = `attribute float aSeed; attribute vec3 aDir; uniform float uT0, uSize, uOp; varying float vA;
  void main(){ float k = clamp(uT0 * (.7 + aSeed * .6), 0.0, 1.0); vec3 p = position + aDir * (6.0 + 30.0 * k) * (.4 + aSeed);
    vec4 mv = modelViewMatrix * vec4(p, 1.0); vA = (1.0 - k) * uOp; gl_PointSize = uSize * (300.0 / -mv.z) * (.5 + aSeed); gl_Position = projectionMatrix * mv; }`;
const SPARK_FRAG = `varying float vA; void main(){ float r = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, r) * vA; if (a < .01) discard; gl_FragColor = vec4(1.0, .55 + .4 * (1.0 - r * 2.0), .45, a); }`;

function glowTex(r, g, b) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, `rgba(${r},${g},${b},.95)`); q.addColorStop(.35, `rgba(${r},${g},${b},.35)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = q; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
async function loadParts(url) {
  const filesUrl = window.__MSC_FILES && window.__MSC_FILES["hip-parts.bin"];
  const buf = await (await fetch(filesUrl || url)).arrayBuffer(), dv = new DataView(buf);
  if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== "HIP1") throw new Error("hip-parts.bin: bad file");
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
  const canvas = root.querySelector(".cd-tear__canvas");
  if (!canvas) return;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const P = await loadParts(new URL("assets/models/hip-parts.bin", document.baseURI).href);
  const gHip = P.pelvis, gFem = P.femur, gGmed = P.gmed, gGmin = P.gmin;
  const pts = (g, keep) => { const a = g.getAttribute("position"), v = new THREE.Vector3(), out = []; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (keep(v)) out.push(v.clone()); } return out; };
  const mean = (arr) => arr.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, arr.length));
  gFem.computeBoundingBox(); const fTop = gFem.boundingBox.max.y;
  const headPts = pts(gFem, (v) => v.y > fTop - 46 && v.x > -98);
  const H0 = mean(headPts);
  for (const g of [gHip, gFem, gGmed, gGmin]) { g.translate(-H0.x, -H0.y, -H0.z); g.computeBoundingBox(); }
  const gtPts = pts(gFem, (v) => v.y > -40 && v.y < 20 && v.x < -55);
  const GT = mean(gtPts);
  const fibre = (g) => {
    const top = mean(pts(g, (v) => v.y > g.boundingBox.max.y - 26));
    let ins = pts(g, (v) => v.distanceTo(GT) < 34); if (ins.length < 8) ins = pts(g, (v) => v.y < g.boundingBox.min.y + 22);
    const end = mean(ins), ax = end.clone().sub(top), len = ax.length(); ax.normalize();
    const e1 = new THREE.Vector3(0, 0, 1).sub(ax.clone().multiplyScalar(ax.z)).normalize(), e2 = ax.clone().cross(e1);
    return { top, end, ax, len, e1, e2 };
  };
  const fMed = fibre(gGmed), fMin = fibre(gGmin);

  /* ---------- scene ---------- */
  const scene = new THREE.Scene(), femG = new THREE.Group(); scene.add(femG);
  const hotP = new THREE.Vector3();
  const boneMat = (col, r, w) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BONE, transparent: true, side: THREE.DoubleSide,
    uniforms: { uCol: { value: new THREE.Color(col) }, uC: { value: new THREE.Vector3() }, uR: { value: r }, uW: { value: w }, uOp: { value: 1 }, uHot: { value: 0 }, uHotP: { value: hotP } } });
  const pelM = boneMat(0xe9dfcf, 150, 50), femM = boneMat(0xf1e8da, 150, 60);
  const pel = new THREE.Mesh(gHip, pelM); pel.renderOrder = 1; scene.add(pel);
  const fem = new THREE.Mesh(gFem, femM); fem.renderOrder = 2; femG.add(fem);
  const shared = { uT: { value: 0 }, uOn: { value: 0 }, uFlow: { value: 0 }, uStrain: { value: 0 }, uTear: { value: 0 }, uFem: { value: new THREE.Matrix4() } };
  for (const [g, f, op, order] of [[gGmin, fMin, .85, 3], [gGmed, fMed, .9, 4]]) {
    const u = Object.assign({ uOp: { value: op }, uTop: { value: f.top }, uAx: { value: f.ax }, uLen: { value: f.len }, uE1: { value: f.e1 }, uE2: { value: f.e2 } }, shared);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: MUS_VERT, fragmentShader: MUS_FRAG, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.renderOrder = order; m.frustumCulled = false; scene.add(m);
  }
  // the bursa: a flat sac on the outer face of the trochanter, under the tendons (moves with the thigh bone)
  const gtOut = gtPts.reduce((m, p) => Math.min(m, p.x), 0);
  const sacU = { uOp: { value: 0 }, uT: shared.uT, uHeat: { value: 0 }, uRub: { value: 0 } };
  const sac = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SAC, uniforms: sacU, transparent: true, depthWrite: false }));
  sac.position.set(gtOut - 4, GT.y - 8, GT.z + 2); sac.renderOrder = 5; femG.add(sac);
  // the hot point: the outer surface of the bursa, facing out to the side
  const tearPt = new THREE.Object3D(); tearPt.position.copy(sac.position).add(new THREE.Vector3(-6, 0, 0)); tearPt.rotation.y = -Math.PI / 2; femG.add(tearPt);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 120, 70), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  glow.renderOrder = 8; tearPt.add(glow);
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const NS = small ? 26 : 40, sp = new Float32Array(NS * 3), sd = new Float32Array(NS * 3), ss = new Float32Array(NS);
  for (let i = 0; i < NS; i++) { const d = new THREE.Vector3(rnd() - .5, rnd() - .6, rnd() * .9 + .1).normalize(); sd.set([d.x, d.y, d.z], i * 3); ss[i] = rnd(); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("aDir", new THREE.BufferAttribute(sd, 3)); sg.setAttribute("aSeed", new THREE.BufferAttribute(ss, 1));
  const sparkU = { uT0: { value: 0 }, uSize: { value: small ? 7 : 8 }, uOp: { value: 0 } };
  const sparks = new THREE.Points(sg, new THREE.ShaderMaterial({ vertexShader: SPARK_VERT, fragmentShader: SPARK_FRAG, uniforms: sparkU, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparks.renderOrder = 9; tearPt.add(sparks);

  /* ---------- renderer / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(30, 1, 5, 4000);
  let W = 0, H = 0, freeL = 0;
  const readEl = root.querySelector(".cd-tear__read");
  const size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === W && h === H) return; W = w; H = h; renderer.setSize(w, h, false);
    const cr = canvas.getBoundingClientRect(), rr = readEl ? readEl.getBoundingClientRect() : null;
    freeL = rr && rr.bottom > cr.top + 20 && rr.top < cr.bottom - 20 ? Math.max(0, Math.min(w * .45, rr.right - cr.left + 8)) : 0;
    camera.aspect = w / h; if (freeL) camera.setViewOffset(w, h, -freeL / 2, 0, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); };
  size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(canvas);

  /* ---------- animation ---------- */
  const degEl = root.querySelector("[data-twist]"), steps = [...root.querySelectorAll("[data-phase]")];
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const LOOP = 10, D2R = Math.PI / 180;
  // frame the muscles from their top on the pelvis down to just below the trochanter; seen from the front and outer side
  const lo = GT.y - 55, hi = Math.max(fMed.top.y, fMin.top.y) + 12;
  const look = new THREE.Vector3((GT.x + 10) * .6, (lo + hi) / 2, GT.z * .5);
  const view = new THREE.Vector3(-.75, .12, 1).normalize();
  let lastDeg = -1, lastPhase = -1;
  function pose(t) {
    const u = t % LOOP, back = 1 - sm(8.4, 9.7, u);
    const on = sm(.4, 1.2, u) * back;                                   // 1: the bursa appears
    const rub = sm(2.0, 2.4, u) * (1 - sm(5.4, 6.0, u)) * back;          // 2: the leg swings, the tendons rub over it
    const swell = sm(4.0, 6.2, u) * back, hot = sm(6.0, 6.6, u) * back;  // 3: it swells; 4: inflamed
    const ph = (u - 2.0) / 1.25 * Math.PI * 2, fr = rub * Math.abs(Math.cos(ph));
    // the thigh swings forwards and back (flexion / extension about the side-to-side axis), as in walking
    femG.rotation.set(-Math.sin(ph) * 15 * D2R * rub, 0, 0);
    scene.updateMatrixWorld(true); shared.uFem.value.copy(femG.matrixWorld);
    const beat = .5 + .5 * Math.sin(t * 5);
    shared.uT.value = t; shared.uOn.value = .6 * rub; shared.uFlow.value = rub; shared.uStrain.value = .3 * swell; shared.uTear.value = 0;
    sacU.uOp.value = on; sacU.uHeat.value = Math.min(1, .12 * rub + .6 * swell + .3 * hot * (.6 + .4 * beat)); sacU.uRub.value = fr * (1 - swell);
    const sw = swell + .12 * hot * beat;
    sac.scale.set(4 + 5 * sw, 19 + 6 * sw, 14 + 5 * sw);
    tearPt.position.x = sac.position.x - 4 - 5 * sw - 2;
    tearPt.getWorldPosition(hotP);
    femM.uniforms.uHot.value = .35 * swell + .45 * hot * beat; pelM.uniforms.uHot.value = 0;
    glow.material.opacity = .3 * fr * (1 - swell) + .65 * hot * (.6 + .4 * beat); glow.scale.setScalar(16 + 14 * hot + 5 * beat);
    sparkU.uT0.value = sm(6.1, 7.8, u); sparkU.uOp.value = hot;
    // camera: drifts gently
    const fitH = (hi - lo) * 1.2, fitW = 190, tanF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(fitH / 2 / tanF, fitW / 2 / tanF / ((W - freeL) / Math.max(1, H)));
    const dir = view.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(t * .3) * .1);
    camera.position.copy(look).addScaledVector(dir, dist); camera.lookAt(look);
    // readout + steps: swelling of the bursa rises with the rubbing, then as it swells
    const deg = Math.round(6 * on + 24 * sm(2.0, 4.0, u) * back + 70 * swell);
    if (degEl && deg !== lastDeg) { degEl.textContent = deg; lastDeg = deg; }
    const phase = u < .4 || u > 8.4 ? 0 : u < 2.0 ? 1 : u < 4.0 ? 2 : u < 6.0 ? 3 : 4;
    if (phase !== lastPhase) { steps.forEach((s) => s.classList.toggle("is-on", +s.getAttribute("data-phase") <= phase && phase > 0)); root.classList.toggle("is-torn", phase === 4); lastPhase = phase; }
  }

  /* ---------- loop, only while on screen ---------- */
  const clock = new THREE.Clock(); let raf = 0, t = 0, visible = true, shown = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame() {
    raf = 0; if (!visible || document.hidden) return;
    t += Math.min(.1, clock.getDelta());
    size(); pose(reduced ? 7 : t); renderer.render(scene, camera);
    if (!shown) { shown = true; root.classList.add("is-3d"); }
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  if (/[?&]msc-debug\b/.test(location.search)) window.__burCauseAt = (u) => { t = u; size(); pose(u); renderer.render(scene, camera); };
  const start = () => { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "60px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
