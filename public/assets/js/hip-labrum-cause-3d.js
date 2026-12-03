/* Hip labrum tear page, "Bend and twist" card: a live 3D side view of the real hip bones (ivory, lit like a medical model)
   showing how a labral tear happens, looping ~10 s. Models: assets/models/hip-parts.bin (BodyParts3D, CC BY-SA 2.1 JP —
   see assets/models/SOURCES.txt); the labrum is built here as a ring on the rim of the socket.
   The card's four steps:
     1  the hip bends deeply (flexion, shown in degrees in [data-twist])                     [data-phase="1"]
     2  the thigh turns inwards (internal rotation)                                          [data-phase="2"]
     3  the neck of the thigh bone levers on the front of the socket rim; the labrum pinches  [data-phase="3"]
     4  the labrum splits and glows red (.is-torn on the card)                               [data-phase="4"]
   then the leg straightens and the loop starts again. Mounted by condition.js ([data-glass3d]); adds .is-3d once drawn. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";

const VERT = `varying vec3 vN; varying vec3 vW;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
// ivory bone: two soft lights, a cool rim, and a fade with distance from the joint so only the region of interest shows
const BONE = `uniform vec3 uCol, uC; uniform float uR, uW, uOp, uHot; uniform vec3 uHotP;
  varying vec3 vN; varying vec3 vW;
  void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
    if (dot(n, v) < 0.0) n = -n;
    vec3 L1 = normalize(vec3(-.55, .75, .45)), L2 = normalize(vec3(.6, -.15, .75));
    float d = max(dot(n, L1), 0.0) * .75 + max(dot(n, L2), 0.0) * .28 + .3;
    float f = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 c = uCol * d + vec3(.45, .75, 1.0) * f * .55;
    float h = uHot * exp(-pow(length(vW - uHotP), 2.0) / 140.0); c = mix(c, vec3(1.0, .45, .35), h * .6);
    float fade = 1.0 - smoothstep(uR, uR + uW, length(vW - uC));
    if (fade < .01) discard;
    gl_FragColor = vec4(c, fade * uOp); }`;
// the labrum ring: pinched near uTearA (uPinch), split there (uTear); pale cartilage turning amber then red
const RING_VERT = `uniform float uTearA, uPinch, uTear, uR0; varying vec3 vN; varying vec3 vW; varying float vD;
  float wrap(float a){ return atan(sin(a), cos(a)); }
  void main(){ float a = atan(position.y, position.x); float d = wrap(a - uTearA); vD = d;
    vec3 c = vec3(cos(a), sin(a), 0.0) * uR0; vec3 off = position - c;
    float z = exp(-d * d / .18);
    vec3 p = c + off * (1.0 - .55 * uPinch * z);                            /* squeezed flat where it is pinched */
    p += vec3(cos(a), sin(a), 0.0) * (-1.6 * uPinch * z);                   /* pushed in towards the socket */
    p.z += sign(d) * uTear * z * 2.2;                                       /* torn ends curl apart */
    vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const RING_FRAG = `uniform float uPinch, uTear, uT; varying vec3 vN; varying vec3 vW; varying float vD;
  void main(){ if (abs(vD) < .24 * uTear) discard;
    vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.0) n = -n;
    float d = max(dot(n, normalize(vec3(-.55, .75, .45))), 0.0) * .7 + .4, f = pow(1.0 - max(dot(n, v), 0.0), 2.0);
    float z = exp(-vD * vD / .5);
    vec3 c = vec3(.78, .9, 1.0) * d + vec3(.6, .85, 1.0) * f * .6;
    c = mix(c, vec3(1.0, .66, .3) * (d + .2), z * uPinch * (1.0 - uTear) * .85);
    c = mix(c, vec3(1.0, .28, .26) * (d + .35 + .25 * sin(uT * 6.0)), z * uTear);
    gl_FragColor = vec4(c, .96); }`;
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
  const gHip = P.pelvis, gFem = P.femur;
  const pts = (g, keep) => { const a = g.getAttribute("position"), v = new THREE.Vector3(), out = []; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (keep(v)) out.push(v.clone()); } return out; };
  const mean = (arr) => arr.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, arr.length));
  gFem.computeBoundingBox(); const fTop = gFem.boundingBox.max.y;
  const headPts = pts(gFem, (v) => v.y > fTop - 46 && v.x > -98);
  const H0 = mean(headPts), headR = headPts.reduce((s, p) => s + p.distanceTo(H0), 0) / headPts.length * 1.02;
  for (const g of [gHip, gFem]) g.translate(-H0.x, -H0.y, -H0.z);
  const sockPts = pts(gHip, (v) => { const d = v.length(); return d > headR - 4 && d < headR + 7; });
  const sockN = mean(sockPts.map((p) => p.clone().normalize())).normalize().negate();

  /* ---------- scene ---------- */
  const scene = new THREE.Scene(), femG = new THREE.Group(); scene.add(femG);
  const hotP = new THREE.Vector3();
  const boneMat = (col, r, w) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BONE, transparent: true, side: THREE.DoubleSide,
    uniforms: { uCol: { value: new THREE.Color(col) }, uC: { value: new THREE.Vector3() }, uR: { value: r }, uW: { value: w }, uOp: { value: 1 }, uHot: { value: 0 }, uHotP: { value: hotP } } });
  const pelM = boneMat(0xe9dfcf, 78, 46), femM = boneMat(0xf1e8da, 120, 60);
  const pel = new THREE.Mesh(gHip, pelM); pel.renderOrder = 1; scene.add(pel);
  const fem = new THREE.Mesh(gFem, femM); fem.renderOrder = 2; femG.add(fem);
  // labrum ring on the socket rim
  const LR = headR + 2.4;
  const ringU = { uTearA: { value: 0 }, uPinch: { value: 0 }, uTear: { value: 0 }, uR0: { value: LR }, uT: { value: 0 } };
  const lab = new THREE.Mesh(new THREE.TorusGeometry(LR, 4, 18, 200), new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: ringU, transparent: true, depthTest: false }));
  lab.position.copy(sockN.clone().multiplyScalar(headR * .38)); lab.lookAt(lab.position.clone().add(sockN)); lab.scale.setScalar(.94); lab.renderOrder = 4; scene.add(lab);
  const want = new THREE.Vector3(0, 1, 1).normalize(); want.sub(sockN.clone().multiplyScalar(want.dot(sockN))).normalize();
  const loc = want.clone().applyQuaternion(lab.quaternion.clone().invert()); const tearA = Math.atan2(loc.y, loc.x); ringU.uTearA.value = tearA;
  const tearPt = new THREE.Object3D(); tearPt.position.set(Math.cos(tearA) * LR, Math.sin(tearA) * LR, 0); lab.add(tearPt);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 120, 70), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  glow.renderOrder = 8; tearPt.add(glow);
  // sparks when it tears
  let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const NS = small ? 26 : 40, sp = new Float32Array(NS * 3), sd = new Float32Array(NS * 3), ss = new Float32Array(NS);
  for (let i = 0; i < NS; i++) { const d = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() * .9 + .1).normalize(); sd.set([d.x, d.y, d.z], i * 3); ss[i] = rnd(); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("aDir", new THREE.BufferAttribute(sd, 3)); sg.setAttribute("aSeed", new THREE.BufferAttribute(ss, 1));
  const sparkU = { uT0: { value: 0 }, uSize: { value: small ? 7 : 8 }, uOp: { value: 0 } };
  const sparks = new THREE.Points(sg, new THREE.ShaderMaterial({ vertexShader: SPARK_VERT, fragmentShader: SPARK_FRAG, uniforms: sparkU, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparks.renderOrder = 9; tearPt.add(sparks);

  /* ---------- renderer / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(30, 1, 5, 4000);
  let W = 0, H = 0, freeL = 0;   // freeL: px on the canvas's left covered by the step list (the joint is centred in the rest)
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
  // camera looks straight into the socket (a little from above), so the labrum ring and its front-top tear stay in view
  const look = lab.position.clone().add(new THREE.Vector3(0, 0, 14)), view = sockN.clone().add(new THREE.Vector3(0, .35, .1)).normalize();
  let lastDeg = -1, lastPhase = -1;
  function pose(t) {
    const u = t % LOOP, back = 1 - sm(8.4, 9.7, u);
    const flex = sm(.5, 2.5, u) * back, rot = sm(2.6, 4.2, u) * back, lever = sm(4.3, 5.7, u) * back, tear = sm(5.7, 6.1, u) * back;
    // the thigh bone: bend (flexion about the side-to-side axis), turn inwards (about its own long axis), then a small extra lever
    femG.rotation.set(-(95 * flex + 6 * lever) * D2R, 28 * rot * D2R, -4 * lever * D2R, "XYZ");
    ringU.uT.value = t; ringU.uPinch.value = lever; ringU.uTear.value = tear;
    const beat = .5 + .5 * Math.sin(t * 5);
    scene.updateMatrixWorld(true); tearPt.getWorldPosition(hotP);
    pelM.uniforms.uHot.value = femM.uniforms.uHot.value = .8 * lever * (1 - tear * .3) + .5 * tear * beat;
    glow.material.opacity = (.35 * lever * (1 - tear) + .7 * tear * (.6 + .4 * beat)); glow.scale.setScalar(16 + 10 * tear + 4 * beat);
    sparkU.uT0.value = sm(5.75, 7.2, u); sparkU.uOp.value = tear;
    pelM.uniforms.uC.value.set(0, 0, 0); femM.uniforms.uC.value.set(0, 0, 0);
    // camera: from the outer side, a little in front and above; drifts gently
    const fitW = freeL ? 200 : 250, fitH = freeL ? 160 : 190, tanF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(fitH / 2 / tanF, fitW / 2 / tanF / ((W - freeL) / Math.max(1, H)));
    const sway = Math.sin(t * .3) * .12;
    const dir = view.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), sway);
    camera.position.copy(look).addScaledVector(dir, dist); camera.lookAt(look);
    // readout + steps
    const deg = Math.round(95 * flex + 6 * lever);
    if (degEl && deg !== lastDeg) { degEl.textContent = deg; lastDeg = deg; }
    const phase = u < .5 || u > 8.4 ? 0 : u < 2.6 ? 1 : u < 4.3 ? 2 : u < 5.7 ? 3 : 4;
    if (phase !== lastPhase) { steps.forEach((s) => s.classList.toggle("is-on", +s.getAttribute("data-phase") <= phase && phase > 0)); root.classList.toggle("is-torn", phase === 4); lastPhase = phase; }
  }

  /* ---------- loop, only while on screen ---------- */
  const clock = new THREE.Clock(); let raf = 0, t = 0, visible = true, shown = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame() {
    raf = 0; if (!visible || document.hidden) return;
    t += Math.min(.1, clock.getDelta());
    size(); pose(reduced ? 6.6 : t); renderer.render(scene, camera);
    if (!shown) { shown = true; root.classList.add("is-3d"); }
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  if (/[?&]msc-debug\b/.test(location.search)) window.__labCauseAt = (u) => { t = u; size(); pose(u); renderer.render(scene, camera); };
  const start = () => { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "60px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
