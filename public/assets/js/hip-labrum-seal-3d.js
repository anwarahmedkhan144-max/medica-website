/* Hip labrum tear page, "The labrum seals the joint": the real hip bones (ivory, lit like a medical model) seen from the
   front and outer side, the labrum as a glowing ring on the rim of the socket and the joint fluid as points of light in
   the gap between the ball and the socket. Models: assets/models/hip-parts.bin (BodyParts3D, CC BY-SA 2.1 JP — see
   assets/models/SOURCES.txt).
   Follows the section's state (data-state on [data-lm-seal], switched by assets/js/labrum-motion.js):
     healthy — ring intact and blue, fluid sloshes gently inside the joint
     torn    — the ring splits at the front-top and glows red, fluid streams out through the gap, the ball catches
   Mounted by condition.js ([data-glass3d]); adds .is-3d once drawn (and .has-3d on the stage, which hides the drawing).
   Labels ([data-lm-tag]) are placed on the projected 3D points each frame. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";

const VERT = `varying vec3 vN; varying vec3 vW;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
// ivory bone: key + fill light, cool rim; fades out with distance from the joint so only the region of interest shows
const BONE = `uniform vec3 uCol; uniform float uR, uW, uOp, uHot; uniform vec3 uHotP;
  varying vec3 vN; varying vec3 vW;
  void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
    if (dot(n, v) < 0.0) n = -n;
    vec3 L1 = normalize(vec3(-.5, .8, .5)), L2 = normalize(vec3(.65, -.2, .7));
    float d = max(dot(n, L1), 0.0) * .78 + max(dot(n, L2), 0.0) * .3 + .26;
    float f = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 c = uCol * d + vec3(.45, .78, 1.0) * f * .7;
    float h = uHot * exp(-pow(length(vW - uHotP), 2.0) / 160.0); c = mix(c, vec3(1.0, .42, .32), h * .65);
    float fade = 1.0 - smoothstep(uR, uR + uW, length(vW));
    if (fade < .01) discard;
    gl_FragColor = vec4(c, fade * uOp); }`;
// labrum ring: split at uTearA when uTear > 0 (ends curl apart), blue → red near the tear
const RING_VERT = `uniform float uTearA, uTear, uR0; varying vec3 vN; varying vec3 vW; varying float vD;
  float wrap(float a){ return atan(sin(a), cos(a)); }
  void main(){ float a = atan(position.y, position.x); float d = wrap(a - uTearA); vD = d;
    float z = exp(-d * d / .2);
    vec3 p = position; p.z += sign(d) * uTear * z * 3.0; p.xy *= 1.0 + uTear * z * .04;
    vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const RING_FRAG = `uniform float uTear, uT; varying vec3 vN; varying vec3 vW; varying float vD;
  void main(){ if (abs(vD) < .2 * uTear) discard;
    vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0.0) n = -n;
    float d = max(dot(n, normalize(vec3(-.5, .8, .5))), 0.0) * .6 + .45, f = pow(1.0 - max(dot(n, v), 0.0), 2.0);
    float z = exp(-vD * vD / .45);
    vec3 c = vec3(.35, .78, 1.0) * d + vec3(.6, .9, 1.0) * f * .9;
    c = mix(c, vec3(1.0, .32, .26) * (d + .35 + .25 * sin(uT * 6.0)), z * uTear);
    gl_FragColor = vec4(c, .95); }`;
// joint fluid: points on a thin shell between ball and socket that slosh about the socket axis; the "leak" points
// stream out through the tear while torn
const FLUID_VERT = `attribute float aSeed, aLeak; uniform float uT, uTear, uSize; uniform vec3 uAx, uTearP, uOut;
  varying float vA; varying float vHot;
  vec3 rot(vec3 p, vec3 k, float a){ return p * cos(a) + cross(k, p) * sin(a) + k * dot(k, p) * (1.0 - cos(a)); }
  void main(){
    vec3 p = rot(position, uAx, sin(uT * (.9 + uTear * 1.4) + aSeed * 6.28) * (.18 + uTear * .12));
    float a = .55 + .45 * sin(uT * 2.0 + aSeed * 30.0);
    vHot = 0.0;
    if (aLeak > .5) {
      float k = fract(uT * .45 + aSeed);
      vec3 q = uTearP + uOut * (3.0 + 46.0 * k) + vec3(sin(aSeed * 40.0), cos(aSeed * 23.0), sin(aSeed * 11.0)) * 9.0 * k;
      p = mix(p, q, uTear); a = mix(a, (1.0 - k) * 1.2, uTear); vHot = uTear;
    } else { a *= 1.0 - uTear * .35; }
    vec4 mv = modelViewMatrix * vec4(p, 1.0); vA = a;
    gl_PointSize = uSize * (300.0 / -mv.z) * (.6 + aSeed * .6); gl_Position = projectionMatrix * mv; }`;
const FLUID_FRAG = `varying float vA; varying float vHot;
  void main(){ float r = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, r) * vA; if (a < .01) discard;
    vec3 c = mix(vec3(.62, .9, 1.0), vec3(1.0, .6, .48), vHot); gl_FragColor = vec4(c, a); }`;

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
  const canvas = root.querySelector(".lm-seal__canvas");
  if (!canvas) return;
  const section = root.closest("[data-lm-seal]"), stage = root.closest(".lm-seal__stage");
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
  const sockN = mean(sockPts.map((p) => p.clone().normalize())).normalize().negate();   // the way the socket opens

  /* ---------- scene ---------- */
  const scene = new THREE.Scene(), femG = new THREE.Group(); scene.add(femG);
  const hotP = new THREE.Vector3();
  const boneMat = (col, r, w, op) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BONE, transparent: true, side: THREE.DoubleSide,
    uniforms: { uCol: { value: new THREE.Color(col) }, uR: { value: r }, uW: { value: w }, uOp: { value: op }, uHot: { value: 0 }, uHotP: { value: hotP } } });
  const pelM = boneMat(0xeadfcc, 52, 40, .94), femM = boneMat(0xf3eadb, 66, 46, 1);
  const pel = new THREE.Mesh(gHip, pelM); pel.renderOrder = 1; scene.add(pel);
  const fem = new THREE.Mesh(gFem, femM); fem.renderOrder = 2; femG.add(fem);

  const LR = headR + 2.4;
  const ringU = { uTearA: { value: 0 }, uTear: { value: 0 }, uR0: { value: LR }, uT: { value: 0 } };
  const lab = new THREE.Mesh(new THREE.TorusGeometry(LR, 3.4, 18, 220), new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: ringU, transparent: true, depthTest: false }));
  lab.position.copy(sockN.clone().multiplyScalar(headR * .38)); lab.lookAt(lab.position.clone().add(sockN)); lab.scale.setScalar(.94); lab.renderOrder = 5; scene.add(lab);
  const want = new THREE.Vector3(0, 1, 1).normalize(); want.sub(sockN.clone().multiplyScalar(want.dot(sockN))).normalize();
  const loc = want.clone().applyQuaternion(lab.quaternion.clone().invert()); const tearA = Math.atan2(loc.y, loc.x); ringU.uTearA.value = tearA;
  const tearPt = new THREE.Object3D(); tearPt.position.set(Math.cos(tearA) * LR, Math.sin(tearA) * LR, 0); lab.add(tearPt);
  const labPt = new THREE.Object3D(); labPt.position.set(Math.cos(tearA + Math.PI * 1.05) * LR, Math.sin(tearA + Math.PI * 1.05) * LR, 0); lab.add(labPt);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 110, 80), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  glow.renderOrder = 8; tearPt.add(glow);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(80, 190, 255), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .22 }));
  halo.renderOrder = 0; halo.scale.setScalar(headR * 4.2); scene.add(halo);

  // fluid shell
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const NF = small ? 90 : 140, NL = small ? 22 : 34, N = NF + NL;
  const fp = new Float32Array(N * 3), fs = new Float32Array(N), fl = new Float32Array(N), cosMax = Math.cos(78 * Math.PI / 180);
  for (let i = 0; i < N; i++) {
    let d; do { d = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); } while (d.lengthSq() > 1 || d.lengthSq() < .01 || d.clone().normalize().dot(sockN.clone().negate()) < cosMax);
    d.normalize().multiplyScalar(headR + .8 + rnd() * 1.6);
    fp.set([d.x, d.y, d.z], i * 3); fs[i] = rnd(); fl[i] = i >= NF ? 1 : 0;
  }
  const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.BufferAttribute(fp, 3)); fg.setAttribute("aSeed", new THREE.BufferAttribute(fs, 1)); fg.setAttribute("aLeak", new THREE.BufferAttribute(fl, 1));
  const tearW = new THREE.Vector3(), outW = new THREE.Vector3();
  const fluidU = { uT: { value: 0 }, uTear: { value: 0 }, uSize: { value: small ? 6.5 : 7.5 }, uAx: { value: sockN.clone() }, uTearP: { value: tearW }, uOut: { value: outW } };
  const fluid = new THREE.Points(fg, new THREE.ShaderMaterial({ vertexShader: FLUID_VERT, fragmentShader: FLUID_FRAG, uniforms: fluidU, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  fluid.renderOrder = 6; scene.add(fluid);

  /* ---------- renderer / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(30, 1, 5, 4000);
  let W = 0, H = 0;
  const size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === W && h === H) return; W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(canvas);

  // labels on projected points
  const tags = {}; root.querySelectorAll("[data-lm-tag]").forEach((el) => { tags[el.getAttribute("data-lm-tag")] = el; });
  const anchors = {
    socket: () => new THREE.Vector3().copy(sockN).negate().add(new THREE.Vector3(0, .9, 0)).normalize().multiplyScalar(headR + 18),
    ball: () => { const v = new THREE.Vector3(); fem.localToWorld(v.copy(sockN).multiplyScalar(headR * .9)); return v; },
    labrum: () => labPt.getWorldPosition(new THREE.Vector3()),
    tear: () => tearPt.getWorldPosition(new THREE.Vector3()).addScaledVector(outW, 22).add(new THREE.Vector3(0, 8, 0)),
  };
  const place = () => {
    for (const k in tags) {
      const p = anchors[k] && anchors[k](); if (!p) continue;
      p.project(camera);
      const x = (p.x * .5 + .5) * W, y = (-p.y * .5 + .5) * H;
      const el = tags[k]; el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.classList.toggle("is-l", el.getAttribute("data-side") === "l");
    }
  };

  /* ---------- animation ---------- */
  const look = new THREE.Vector3(0, -6, 0);
  const view = new THREE.Vector3(0, 0, 1).addScaledVector(sockN, .75).add(new THREE.Vector3(0, .18, 0)).normalize();
  let tearK = 0, catchT = 0, lastState = "";
  function pose(t, dt) {
    const torn = section && section.getAttribute("data-state") === "torn";
    if ((torn ? "t" : "h") !== lastState) { lastState = torn ? "t" : "h"; root.classList.toggle("is-torn", torn); }
    tearK += ((torn ? 1 : 0) - tearK) * Math.min(1, dt * 3.2);
    // the ball catches every ~2.6 s while torn: a quick shudder
    catchT = (t % 2.6);
    const shake = tearK * (catchT > 1.5 && catchT < 1.9 ? Math.sin(catchT * 70) * Math.exp(-(catchT - 1.5) * 9) : 0);
    femG.rotation.set(shake * .035 + Math.sin(t * .6) * .02, Math.sin(t * .45) * .03, shake * .025, "XYZ");
    ringU.uT.value = t; ringU.uTear.value = tearK;
    fluidU.uT.value = t; fluidU.uTear.value = tearK;
    scene.updateMatrixWorld(true); tearPt.getWorldPosition(hotP); tearW.copy(hotP);
    outW.copy(hotP).normalize().addScaledVector(sockN, .6).normalize();
    const beat = .5 + .5 * Math.sin(t * 5);
    pelM.uniforms.uHot.value = femM.uniforms.uHot.value = .55 * tearK * (.6 + .4 * beat);
    glow.material.opacity = .75 * tearK * (.6 + .4 * beat); glow.scale.setScalar(18 + 8 * beat);
    halo.material.opacity = .22 * (1 - tearK * .6);
    const fitW = 150, fitH = 150, tanF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(fitH / 2 / tanF, fitW / 2 / tanF / (W / Math.max(1, H)));
    const dir = view.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(t * .25) * .1);
    camera.position.copy(look).addScaledVector(dir, dist); camera.lookAt(look);
    place();
  }

  /* ---------- loop, only while on screen ---------- */
  const clock = new THREE.Clock(); let raf = 0, t = 0, visible = true, shown = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame() {
    raf = 0; if (!visible || document.hidden) return;
    const dt = Math.min(.1, clock.getDelta()); t += dt;
    size(); pose(t, dt); renderer.render(scene, camera);
    if (!shown) { shown = true; root.classList.add("is-3d"); if (stage) stage.classList.add("has-3d"); }
    raf = requestAnimationFrame(frame);
  }
  if (/[?&]msc-debug\b/.test(location.search)) window.__labSealAt = (u, torn) => { if (section) section.setAttribute("data-state", torn ? "torn" : "healthy"); tearK = torn ? 1 : 0; t = u; size(); pose(u, 0); renderer.render(scene, camera); };
  const start = () => { if (!raf && !reduced) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "60px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
