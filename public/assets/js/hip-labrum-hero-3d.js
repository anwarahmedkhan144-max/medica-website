/* Hip labrum tear banner (hip-labrum-tear.html): a live 3D hip in dark crystal, with the labrum (the ring of cartilage on the
   rim of the socket) drawn as a ring of light. Different from the glass hip (hip-joint-3d.js) and the teal hologram
   (hip-oa-hero-3d.js). Models: assets/models/hip-parts.bin (BodyParts3D, CC BY-SA 2.1 JP — see assets/models/SOURCES.txt).
   On load the labrum ring draws itself around the socket, then the bones fade in.
   Scroll steps (knee-hero.js writes --msc-p on the section, 0..1):
     1 (0 – .33)   the hip turns slowly; a pulse of light runs round the labrum and flashes red as it crosses the tear
     2 (.33 – .66) "Looking beneath the surface": the hip turns to show the socket face-on, the bones turn to ghosts, the thigh
                   bone eases out, and red ripples spread from the torn edge of the labrum
     3 (.66 – 1)   three-quarter close-up; the five parts are pointed out one by one ([data-glass-label] tags)
   Same API as hip-joint-3d.js: mount(root), canvas[data-glass-view="hero"], .msc-knee__labels--glass, adds .is-3d. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";

const VERT = `varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
// dark crystal bone: deep indigo core, ice-blue to lavender edges that shift slowly with the view
const CRYSTAL = `uniform float uOp, uT, uIn; uniform vec3 uHotP; uniform float uHot, uHotR; uniform vec2 uFade; uniform vec3 uFadeC;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ vec3 n = normalize(vN), v = normalize(vV); float f = pow(1.0 - abs(dot(n, v)), 1.8);
    float shift = .5 + .5 * sin(f * 5.0 + vW.y * .012 + uT * .25);
    vec3 edge = mix(vec3(.62, .84, 1.0), vec3(.78, .70, 1.0), shift);
    vec3 c = mix(vec3(.05, .09, .26), edge, f);
    float band = smoothstep(.0, .02, sin(vW.y * .16 + uT * .6)) * .06;          /* faint horizontal facet lines */
    float h = uHot * exp(-pow(length(vW - uHotP), 2.0) / (uHotR * uHotR)); c = mix(c, vec3(1.0, .42, .4), h * .7);
    float fade = 1.0 - smoothstep(uFade.x, uFade.y, length(vW - uFadeC));
    gl_FragColor = vec4(c, (.07 + .8 * f + band + h * .2) * fade * uOp * uIn); }`;
// soft tissue (muscles): faint rose shells
const SOFT = `uniform float uOp; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4); gl_FragColor = vec4(uCol * (.4 + .6 * f), (.03 + .42 * f) * uOp); }`;
// the labrum ring: a light pulse runs round it (uPulse), the torn sector glows red with a gap (uTearA, uTear); uDraw draws it on
const RING_VERT = `varying vec3 vN; varying vec3 vV; varying float vA;
  void main(){ vA = atan(position.y, position.x); vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const RING_FRAG = `uniform float uOp, uT, uPulse, uTearA, uTear, uDraw, uRed; varying vec3 vN; varying vec3 vV; varying float vA;
  float wrap(float a){ return atan(sin(a), cos(a)); }
  void main(){ float d = wrap(vA - uTearA);
    float drawn = step(fract((vA - uTearA) / 6.28318 + 1.0), uDraw); if (drawn < .5) discard;
    if (abs(d) < .2 * uTear) discard;                                        /* the split */
    float zone = exp(-d * d / .4) * uTear;
    float p = wrap(vA - uPulse), pulse = exp(-p * p / .035);
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.4);
    float flash = uRed * exp(-pow(wrap(uPulse - uTearA), 2.0) / .08);
    vec3 c = mix(vec3(.55, .93, 1.0), vec3(1.0, .30, .30), clamp(zone * (1.25 + .25 * sin(uT * 5.0)) + flash * zone * 2.0, 0.0, 1.0));
    c += pulse * vec3(.75, 1.0, 1.0) * (1.0 - zone);
    gl_FragColor = vec4(c, clamp((.45 + .55 * f + pulse * .9 + zone * .5) * uOp, 0.0, 1.0)); }`;
// frayed fibres drifting off the torn edge
const FRAY_VERT = `attribute float aSeed; attribute vec3 aDir; uniform float uT, uSize, uOp; varying float vA;
  void main(){ float k = fract(uT * (.12 + aSeed * .16) + aSeed * 7.0); vec3 p = position + aDir * (k * 26.0) + vec3(0.0, sin(uT + aSeed * 20.0) * 2.0, 0.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0); vA = sin(k * 3.14159) * uOp; gl_PointSize = uSize * (300.0 / -mv.z) * (.5 + aSeed); gl_Position = projectionMatrix * mv; }`;
const FRAY_FRAG = `varying float vA; void main(){ float r = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, r) * vA; if (a < .01) discard; gl_FragColor = vec4(1.0, .5 + .4 * (1.0 - r * 2.0), .45, a); }`;

function glowTex(r, g, b) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, `rgba(${r},${g},${b},.95)`); q.addColorStop(.35, `rgba(${r},${g},${b},.35)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = q; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// hip-parts.bin -> { key: BufferGeometry } in three.js space (y up, front = +z), mm   (same reader as hip-joint-3d.js)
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
  const canvas = root.querySelector('canvas[data-glass-view="hero"]');
  if (!canvas) return;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const P = await loadParts(new URL("assets/models/hip-parts.bin", document.baseURI).href);
  const gHip = P.pelvis, gSac = P.sacrum, gFem = P.femur, gGmed = P.gmed, gGmin = P.gmin, gIlia = P.ilia, gPsoas = P.psoas;

  const pts = (g, keep) => { const a = g.getAttribute("position"), v = new THREE.Vector3(), out = []; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (keep(v)) out.push(v.clone()); } return out; };
  const mean = (arr) => arr.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, arr.length));
  gFem.computeBoundingBox(); const fTop = gFem.boundingBox.max.y;
  const headPts = pts(gFem, (v) => v.y > fTop - 46 && v.x > -98);
  const H0 = mean(headPts), headR = headPts.reduce((s, p) => s + p.distanceTo(H0), 0) / headPts.length * 1.02;
  for (const g of [gHip, gSac, gFem, gGmed, gGmin, gIlia, gPsoas]) { g.translate(-H0.x, -H0.y, -H0.z); g.computeBoundingBox(); }
  const gtPts = pts(gFem, (v) => v.y > -40 && v.y < 20 && v.x < -55);
  const GT = mean(gtPts), gtOut = gtPts.reduce((m, p) => Math.min(m, p.x), 0);
  const sockPts = pts(gHip, (v) => { const d = v.length(); return d > headR - 4 && d < headR + 7; });
  const sockN = mean(sockPts.map((p) => p.clone().normalize())).normalize().negate();   // out of the socket opening

  /* ---------- scene ---------- */
  const scene = new THREE.Scene(), hip = new THREE.Group(), femG = new THREE.Group(); hip.add(femG); scene.add(hip);
  const shared = { uT: { value: 0 }, uIn: { value: 0 }, uHotP: { value: new THREE.Vector3() }, uHot: { value: 0 }, uHotR: { value: headR * 1.1 },
    uFadeC: { value: new THREE.Vector3(0, -40, 0) } };
  const bone = (g, grp, fade, order) => {
    const u = Object.assign({ uOp: { value: 1 }, uFade: { value: new THREE.Vector2(...fade) } }, shared);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: CRYSTAL, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    m.renderOrder = order; grp.add(m); return u;
  };
  const uPel = bone(gHip, hip, [230, 320], 2), uSac = bone(gSac, hip, [230, 320], 1), uFem = bone(gFem, femG, [200, 300], 3);
  const softU = { uOp: { value: .6 }, uCol: { value: new THREE.Color(0xff8fb0) } };
  for (const g of [gGmed, gGmin, gIlia, gPsoas]) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SOFT, uniforms: softU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.renderOrder = 1; hip.add(m); }
  // cartilage cap on the ball: a faint pearl shell
  const capU = { uOp: { value: .55 }, uCol: { value: new THREE.Color(0xdff6ff) } };
  const cap = new THREE.Mesh(new THREE.SphereGeometry(headR + .8, 48, 26, 0, Math.PI * 2, 0, Math.PI * .62), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: SOFT, uniforms: capU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  cap.lookAt(sockN.clone().negate()); cap.rotateX(Math.PI / 2); cap.renderOrder = 4; femG.add(cap);
  // bursa (for the label) — a small soft lens on the outer hip
  const bursa = new THREE.Object3D(); bursa.position.set(gtOut - 2, GT.y - 6, GT.z + 3); femG.add(bursa);

  // the labrum: a ring of light on the socket rim; the tear sits at the front-top (anterior-superior), where most tears happen
  const LR = headR + 2.5;
  const ringU = { uOp: { value: 1 }, uT: shared.uT, uPulse: { value: 0 }, uTearA: { value: 0 }, uTear: { value: 1 }, uDraw: { value: 0 }, uRed: { value: 1 } };
  const lab = new THREE.Mesh(new THREE.TorusGeometry(LR, 3.7, 16, 180), new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: ringU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  lab.position.copy(sockN.clone().multiplyScalar(headR * .38)); lab.lookAt(lab.position.clone().add(sockN)); lab.scale.setScalar(.93); lab.renderOrder = 6; hip.add(lab);
  // which angle round the ring points front-top?
  const want = new THREE.Vector3(0, 1, 1).normalize(); want.sub(sockN.clone().multiplyScalar(want.dot(sockN))).normalize();
  const loc = want.clone().applyQuaternion(lab.quaternion.clone().invert()); const tearA = Math.atan2(loc.y, loc.x); ringU.uTearA.value = tearA;
  const tearLocal = new THREE.Vector3(Math.cos(tearA) * LR, Math.sin(tearA) * LR, 0);
  const tearPt = new THREE.Object3D(); tearPt.position.copy(tearLocal); lab.add(tearPt);
  // red glow + ripples spreading from the tear (in the plane of the ring)
  const tearGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 90, 80), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  tearGlow.renderOrder = 9; tearPt.add(tearGlow);
  const ripMat = []; const ripples = [];
  for (let k = 0; k < 3; k++) {
    const m = new THREE.MeshBasicMaterial({ color: 0xff6a60, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
    const r = new THREE.Mesh(new THREE.TorusGeometry(10, .35, 6, 64), m); r.renderOrder = 8; tearPt.add(r); ripMat.push(m); ripples.push(r);
  }
  // frayed fibres
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const NF = small ? 40 : 70, fp = new Float32Array(NF * 3), fd = new Float32Array(NF * 3), fs = new Float32Array(NF);
  for (let i = 0; i < NF; i++) { const d = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() * .8 + .2).normalize(); fd.set([d.x, d.y, d.z], i * 3); fp.set([(rnd() - .5) * 6, (rnd() - .5) * 6, 0], i * 3); fs[i] = rnd(); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.BufferAttribute(fp, 3)); fg.setAttribute("aDir", new THREE.BufferAttribute(fd, 3)); fg.setAttribute("aSeed", new THREE.BufferAttribute(fs, 1));
  const frayU = { uT: shared.uT, uSize: { value: small ? 7 : 8.5 }, uOp: { value: 0 } };
  const fray = new THREE.Points(fg, new THREE.ShaderMaterial({ vertexShader: FRAY_VERT, fragmentShader: FRAY_FRAG, uniforms: frayU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
  fray.renderOrder = 10; tearPt.add(fray);
  // a soft blue halo behind the joint
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(110, 150, 255), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .28 }));
  halo.scale.setScalar(300); halo.renderOrder = 0; scene.add(halo);

  /* ---------- label anchors ---------- */
  const A = (grp, p) => { const o = new THREE.Object3D(); o.position.copy(p); grp.add(o); return o; };
  const psoasNear = mean(pts(gPsoas, (v) => Math.abs(v.y - 8) < 14));
  const gmedLow = mean(pts(gGmed, (v) => v.y > -10 && v.y < 25));
  const anchors = {
    joint: A(femG, sockN.clone().multiplyScalar(-headR * .2)),
    labrum: tearPt,
    tendons: A(hip, gmedLow.clone().add(new THREE.Vector3(-4, 0, 0))),
    bursa: A(femG, bursa.position.clone()),
    flexors: A(hip, psoasNear.clone().add(new THREE.Vector3(0, 0, 8))),
  };
  const head = A(femG, new THREE.Vector3());

  /* ---------- renderer / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: small ? "default" : "low-power" });
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.25)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(26, 1, 5, 8000);
  const v = { w: 0, h: 0 };
  v.size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === v.w && h === v.h) return; v.w = w; v.h = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  v.size(); if ("ResizeObserver" in window) new ResizeObserver(v.size).observe(canvas);

  /* ---------- labels (same layout rules as hip-oa-hero-3d.js) ---------- */
  const NS = "http://www.w3.org/2000/svg", lineSvg = root.querySelector(".msc-knee__labels--glass .msc-knee__lines");
  const labels = [...root.querySelectorAll("[data-glass-label]")].map((tag, i) => {
    const L = { tag, key: tag.getAttribute("data-glass-label"), i, line: null, dot: null };
    if (lineSvg) { L.line = document.createElementNS(NS, "line"); L.dot = document.createElementNS(NS, "circle"); L.dot.setAttribute("r", "3.5"); lineSvg.append(L.line, L.dot); }
    return L;
  }).filter((L) => anchors[L.key]);
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const pv = new THREE.Vector3(), jw = new THREE.Vector3();
  const hdrH = () => { const h = document.querySelector("[data-site-header]"); return h ? h.offsetHeight : 80; };
  function placeLabels() {
    const p = ps, W = v.w, H = v.h, mobile = W <= 820;
    if (lineSvg) lineSvg.setAttribute("viewBox", "0 0 " + W + " " + H);
    head.getWorldPosition(jw); jw.project(camera); const kx = (jw.x + 1) / 2 * W;
    const placed = { l: [], r: [] }, pts2 = [];
    for (const L of labels) {
      const o = sm(.71 + L.i * .014, .76 + L.i * .014, p);
      L.tag.style.opacity = o.toFixed(3);
      if (L.line) { L.line.style.opacity = o.toFixed(3); L.dot.style.opacity = o.toFixed(3); }
      if (o <= 0) continue;
      anchors[L.key].getWorldPosition(pv).project(camera);
      pts2.push({ L, x: (pv.x + 1) / 2 * W, y: (1 - pv.y) / 2 * H });
    }
    pts2.sort((a, b) => a.y - b.y);
    const hdr = hdrH();
    let textR = 0, textT = H;
    const cr = canvas.getBoundingClientRect();
    for (const el of root.querySelectorAll(".msc-knee__station--end > *")) {
      const r = el.getBoundingClientRect(); if (!r.width) continue;
      if (mobile) textT = Math.min(textT, r.top - cr.top); else textR = Math.max(textR, r.right - cr.left);
    }
    const gapD = 110;
    for (const P2 of pts2) P2.left = P2.x < kx && (!textR || P2.x - gapD - P2.L.tag.offsetWidth > textR + 16);
    const fan = {};
    for (const side of ["l", "r"]) {
      const S = pts2.filter((Q) => Q.left === (side === "l")); if (!S.length) continue;
      const step = (S[0].L.tag.offsetHeight || 30) + (mobile ? 14 : 40), mid = S.reduce((s, Q) => s + Q.y, 0) / S.length;
      S.forEach((Q, k) => { fan[Q.L.key] = mid + (k - (S.length - 1) / 2) * step; });
    }
    for (const Q of pts2) {
      const L = Q.L, tw = L.tag.offsetWidth, th = L.tag.offsetHeight, gap = mobile ? 24 : gapD, left = Q.left;
      let tx = left ? Q.x - gap - tw : Math.max(Q.x, kx + 40) + gap * (Q.x < kx ? .6 : 1);
      tx = Math.max(8, Math.min(W - tw - 8, tx));
      const bottom = mobile ? Math.max(hdr + 12 + th * 2, Math.min(H * .56, textT - 10) - th) : H - th - (left ? 16 : 96);
      let ty = Math.max(hdr + 12, Math.min(bottom, fan[L.key] - th / 2)); const list = placed[left ? "l" : "r"];
      for (const y of list) if (Math.abs(y - ty) < th + 6) ty = y + th + 6;
      if (ty > bottom) { ty = bottom; for (let k = list.length - 1; k >= 0 && Math.abs(list[k] - ty) < th + 6; k--) ty = list[k] - th - 6; }
      list.push(ty);
      L.tag.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0)";
      if (L.line) {
        L.line.setAttribute("x1", Q.x.toFixed(1)); L.line.setAttribute("y1", Q.y.toFixed(1));
        L.line.setAttribute("x2", (left ? tx + tw : tx).toFixed(1)); L.line.setAttribute("y2", (ty + th / 2).toFixed(1));
        L.dot.setAttribute("cx", Q.x.toFixed(1)); L.dot.setAttribute("cy", Q.y.toFixed(1));
      }
    }
  }

  /* ---------- per-frame pose ---------- */
  const progress = () => parseFloat(root.style.getPropertyValue("--msc-p")) || 0;
  let ps = progress(), intro = 0;
  // the turn that shows the socket face-on (socket opening pointing at the camera)
  // (yaw about y brings the opening round to +z; a tilt about x then levels it)
  const FACE = Math.atan2(-sockN.x, sockN.z), FACE_EL = THREE.MathUtils.clamp(Math.atan2(sockN.y, Math.hypot(sockN.x, sockN.z)), -.5, .5);
  const hp = new THREE.Vector3(), tp = new THREE.Vector3(), tgt = new THREE.Vector3();
  function pose(t, dt) {
    const a = sm(.27, .4, ps), b = sm(.61, .72, ps), mobile = v.w <= 820, s2 = a * (1 - b);
    // intro: the ring draws itself, then the bones fade in
    intro = Math.min(1, intro + dt / 3.2);
    ringU.uDraw.value = sm(0, .55, intro) * 1.001; shared.uIn.value = sm(.35, 1, intro);
    softU.uOp.value = .6 * sm(.5, 1, intro) * (1 - .9 * s2) * (1 - .5 * b);
    // turn: slow sway (1), socket face-on (2), three-quarter (3)
    const sway = Math.sin(t * .2) * .55 - .25;
    hip.rotation.y = sway * (1 - a) + (FACE + Math.sin(t * .25) * .08) * s2 + (FACE * .55 + Math.sin(t * .3) * .05) * b;
    hip.rotation.x = FACE_EL * .8 * s2;
    // step 2: bones become ghosts; the thigh bone eases out of the socket
    uPel.uOp.value = 1 - .55 * s2; uSac.uOp.value = 1 - .7 * s2; uFem.uOp.value = 1 - .6 * s2;
    femG.position.copy(sockN).multiplyScalar(-16 * s2);
    capU.uOp.value = .55 * (1 - .5 * s2);
    // the light pulse runs round the ring (one lap every ~4 s), flashing red as it crosses the tear
    ringU.uPulse.value = tearA + 2.2 + t * 1.55; ringU.uRed.value = 1;
    ringU.uOp.value = 1;
    // tear glow, ripples and fibres
    const beat = .5 + .5 * Math.sin(t * 3.2), tearOn = .7 + .3 * Math.max(s2, b);
    tearGlow.material.opacity = (.22 + .2 * beat) * tearOn * sm(.5, .8, intro); tearGlow.scale.setScalar(20 + 8 * beat + 8 * s2);
    ripples.forEach((r, k) => { const u = (t * .45 + k / 3) % 1; r.scale.setScalar(.4 + u * 3.2); ripMat[k].opacity = (1 - u) * .5 * s2; });
    frayU.uOp.value = (.35 + .65 * Math.max(s2, b * .6)) * sm(.6, 1, intro);
    scene.updateMatrixWorld(true); head.getWorldPosition(hp); tearPt.getWorldPosition(tp);
    shared.uHotP.value.copy(tp); shared.uHot.value = .6 * Math.max(s2, b * .5) * (.7 + .3 * beat);
    shared.uFadeC.value.set(hp.x, hp.y - 40, hp.z);
    halo.position.copy(hp); halo.material.opacity = (.24 + .08 * Math.sin(t * 1.1)) * (1 + .3 * s2);
    // camera: whole hip, closer on the socket, then a joint close-up; frames the free area below the header
    const hdr = Math.min(v.h * .3, hdrH()), free = Math.max(.4, (v.h - hdr) / v.h);
    const tanF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const span = (mobile ? 470 : 440) * (1 - .32 * s2) * (1 - .45 * b);
    const dist = (span / free) / 2 / tanF / (mobile ? Math.min(1, camera.aspect * 1.6) : 1);
    const el = THREE.MathUtils.degToRad(8 + 8 * b);
    tgt.set(0, -62 * (1 - Math.max(a, b)) + 2 * b, 0);
    camera.position.set(tgt.x, tgt.y + Math.sin(el) * dist, tgt.z + Math.cos(el) * dist); camera.lookAt(tgt);
    const ax = mobile ? .5 : .72 - .02 * b, ay = mobile ? (hdr / v.h) + free * .34 : (hdr / v.h) + free * .5;
    camera.setViewOffset(v.w, v.h, -(ax - .5) * v.w, -(ay - .5) * v.h, v.w, v.h);
  }

  /* ---------- loop (only while on screen) ---------- */
  const clock = new THREE.Clock(); let raf = 0, t = 0, shown = false, visible = true;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) intro = 1;
  function frame() {
    raf = 0; if (!visible || document.hidden) return;
    const dt = Math.min(.05, clock.getDelta()); t += reduce ? 0 : dt; shared.uT.value = t;
    ps += (progress() - ps) * Math.min(1, dt * 11);
    v.size(); pose(t, reduce ? 1 : dt); renderer.render(scene, camera);
    if (labels.length) placeLabels();
    if (!shown) { shown = true; root.classList.add("is-3d"); }
    raf = requestAnimationFrame(frame);
  }
  if (/[?&]msc-debug\b/.test(location.search)) window.__labDbg = { lab, tearPt, head, cap, camera, LR, headR, tearA, sockN };
  if (/[?&]msc-debug\b/.test(location.search)) window.__labAt =(p, at) => { ps = p; if (at != null) t = at; intro = 1; v.size(); pose(t, 0); renderer.render(scene, camera); if (labels.length) placeLabels(); };
  const start = () => { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "80px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
