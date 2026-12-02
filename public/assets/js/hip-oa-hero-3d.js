/* Hip osteoarthritis banner (osteoarthritis-treatment.html): a live 3D hip drawn as a teal hologram of points, so it looks
   different from the glass hip on hip-surgery-alternative.html (hip-joint-3d.js).
   Models: assets/models/hip-parts.bin (BodyParts3D, CC BY-SA 2.1 JP — see assets/models/SOURCES.txt).
   On load the hip assembles from scattered particles. Scroll steps (knee-hero.js writes --msc-p on the section, 0..1):
     1 (0 – .33)   the hologram hip turns slowly through a wide arc
     2 (.33 – .66) "Looking beneath the surface": a laser sheet scans up and down the hip, lighting each slice; the worn
                   joint heats up amber-red and inflammation embers rise from it
     3 (.66 – 1)   front close-up of the joint inside a turning reticle; the thigh bone makes small, stiff movements and the
                   five parts are pointed out one by one ([data-glass-label] tags)
   Same API as hip-joint-3d.js: mount(root), canvas[data-glass-view="hero"], .msc-knee__labels--glass, adds .is-3d. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";

// points: assemble from aScat, brighter at the silhouette, lit by the scan sheet (uScanY) and heated near uHotP
const PT_VERT = `attribute float aSeed; attribute vec3 aScat;
  uniform float uTime, uAsm, uSize, uOp, uHot, uHotR, uScanY, uScan; uniform vec3 uHotP, uCol; uniform vec2 uFadeY;
  varying float vA; varying vec3 vC;
  void main(){
    float k = clamp(uAsm * 1.7 - aSeed * .7, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
    vec3 p = mix(position + aScat, position, k);
    vec4 w = modelMatrix * vec4(p, 1.0);
    vec3 n = normalize(mat3(modelMatrix) * normal), v = normalize(cameraPosition - w.xyz);
    float f = pow(1.0 - abs(dot(n, v)), 1.5);
    float tw = .7 + .3 * sin(uTime * 2.3 + aSeed * 50.0);
    float scan = uScan * exp(-pow((w.y - uScanY) / 5.0, 2.0));
    float h = uHot * exp(-pow(length(w.xyz - uHotP), 2.0) / (uHotR * uHotR));
    vec3 c = mix(uCol * .5, mix(uCol, vec3(.85, 1.0, 1.0), .4), f);
    c = mix(c, vec3(1.0, .42, .16), clamp(h, 0.0, 1.0) * .95); c = mix(c, vec3(1.0), clamp(scan, 0.0, 1.0));
    vC = c;
    float fade = smoothstep(uFadeY.x, uFadeY.y, w.y);
    vA = ((.16 + .84 * f) * tw * (.35 + .65 * k) + scan * .9 + h * .45) * fade * uOp;
    vec4 mv = viewMatrix * w;
    gl_PointSize = uSize * (300.0 / -mv.z) * (.75 + .55 * f + scan * 1.6 + h * .7);
    gl_Position = projectionMatrix * mv; }`;
const PT_FRAG = `varying float vA; varying vec3 vC;
  void main(){ float r = length(gl_PointCoord - .5); float a = smoothstep(.5, .08, r) * vA; if (a < .01) discard; gl_FragColor = vec4(vC, min(a, 1.0)); }`;
// faint ghost surface under the points so the bones read as solid shapes
const GHOST_VERT = `varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const GHOST_FRAG = `uniform float uOp; uniform vec3 uCol; uniform vec2 uFadeY; uniform float uHot; uniform vec3 uHotP; uniform float uHotR;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); float fade = smoothstep(uFadeY.x, uFadeY.y, vW.y);
    float h = uHot * exp(-pow(length(vW - uHotP), 2.0) / (uHotR * uHotR));
    vec3 c = mix(uCol, vec3(1.0, .5, .2), h * .8) * (.25 + f * .75); float a = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0) * (.12 + .55 * f) * fade * uOp;
    gl_FragColor = vec4(c / max(max(c.r, max(c.g, c.b)), .001), a); }`;
// the laser scan sheet: concentric rings + radial lines, fading to the edge
const SHEET_FRAG = `uniform float uOp; uniform float uTime; varying vec2 vUv;
  void main(){ vec2 q = vUv - .5; float r = length(q) * 2.0; float ang = atan(q.y, q.x);
    float rings = smoothstep(.9, 1.0, abs(sin(r * 34.0 - uTime * 3.0))); float spokes = smoothstep(.97, 1.0, abs(sin(ang * 18.0)));
    float edge = smoothstep(1.0, .2, r); float a = (.07 + rings * .3 + spokes * .14) * edge * uOp;
    gl_FragColor = vec4(vec3(.45, 1.0, .92), a); }`;
const SHEET_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// rising embers (inflammation) around the joint
const EMB_VERT = `attribute float aSeed; uniform float uTime, uSize, uOp; varying float vA;
  void main(){ float k = fract(uTime * (.18 + aSeed * .22) + aSeed * 9.0); vec3 p = position; p.y += k * 70.0; p.x += sin(uTime * 1.3 + aSeed * 30.0) * 6.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0); vA = sin(k * 3.14159) * uOp; gl_PointSize = uSize * (300.0 / -mv.z) * (.6 + aSeed); gl_Position = projectionMatrix * mv; }`;
const EMB_FRAG = `varying float vA; void main(){ float r = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, r) * vA; if (a < .01) discard; gl_FragColor = vec4(1.0, .55 + .25 * (1.0 - r * 2.0), .25, a); }`;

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
  const sockN = mean(sockPts.map((p) => p.clone().normalize())).normalize().negate();

  /* ---------- scene ---------- */
  const scene = new THREE.Scene(), hip = new THREE.Group(), femG = new THREE.Group(); hip.add(femG); scene.add(hip);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const shared = { uTime: { value: 0 }, uAsm: { value: 0 }, uScanY: { value: 0 }, uScan: { value: 0 }, uHotP: { value: new THREE.Vector3() }, uHotR: { value: headR * 1.5 } };
  const mats = {};
  // a point cloud (and optional ghost surface) for one part
  const addPart = (key, g, grp, col, o = {}) => {
    const n = g.getAttribute("position").count, sd = new Float32Array(n), sc = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      sd[i] = rnd();
      const d = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(70 + rnd() * 230);
      sc[i * 3] = d.x; sc[i * 3 + 1] = d.y; sc[i * 3 + 2] = d.z;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", g.getAttribute("position")); pg.setAttribute("normal", g.getAttribute("normal"));
    pg.setAttribute("aSeed", new THREE.BufferAttribute(sd, 1)); pg.setAttribute("aScat", new THREE.BufferAttribute(sc, 3));
    const fadeY = new THREE.Vector2(...(o.fadeY || [-999, -998]));
    const u = Object.assign({}, shared, { uOp: { value: 1 }, uHot: { value: 0 }, uCol: { value: new THREE.Color(col) }, uSize: { value: (o.size || 1) * (small ? 5.2 : 6) }, uFadeY: { value: fadeY } });
    const pm = new THREE.Points(pg, new THREE.ShaderMaterial({ vertexShader: PT_VERT, fragmentShader: PT_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u }));
    pm.renderOrder = 3; grp.add(pm);
    if (o.ghost) {
      const gu = { uOp: u.uOp, uCol: u.uCol, uFadeY: u.uFadeY, uHot: u.uHot, uHotP: shared.uHotP, uHotR: shared.uHotR };
      const gm = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: GHOST_VERT, fragmentShader: GHOST_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: gu }));
      gm.renderOrder = 1; grp.add(gm);
    }
    mats[key] = u; return pm;
  };
  const TEAL = 0x3fe6d4, PEARL = 0xe6fffb, MUS = 0xff6f8a;
  addPart("pelvis", gHip, hip, TEAL, { ghost: true });
  addPart("sacrum", gSac, hip, TEAL, { ghost: true, size: .9 });
  addPart("femur", gFem, femG, TEAL, { ghost: true, fadeY: [-330, -200] });
  addPart("gmed", gGmed, hip, MUS, { size: .8 }); addPart("gmin", gGmin, hip, MUS, { size: .8 });
  addPart("ilia", gIlia, hip, MUS, { size: .75 }); addPart("psoas", gPsoas, hip, MUS, { size: .75 });
  // soft parts built here, also as points: cartilage cap, labrum ring, bursa
  const soft = (key, geo, grp, col, size) => { geo.computeVertexNormals(); return addPart(key, geo, grp, col, { size }); };
  const cart = soft("cart", new THREE.SphereGeometry(headR + .8, 44, 24, 0, Math.PI * 2, 0, Math.PI * .62), femG, PEARL, 1.1);
  cart.lookAt(sockN.clone().negate()); cart.rotateX(Math.PI / 2);
  const lab = soft("labrum", new THREE.TorusGeometry(headR + 2.5, 3.2, 14, 110), hip, PEARL, 1);
  lab.position.copy(sockN.clone().multiplyScalar(headR * .38)); lab.lookAt(lab.position.clone().add(sockN)); lab.scale.setScalar(.93);
  const bursa = soft("bursa", new THREE.SphereGeometry(13, 30, 22), femG, PEARL, 1);
  bursa.scale.set(.32, 1.15, .95); bursa.position.set(gtOut - 1.5, GT.y - 6, GT.z + 3);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(90, 235, 215), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .3 }));
  halo.scale.setScalar(320); halo.renderOrder = 0; scene.add(halo);
  const heat = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 120, 40), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  heat.renderOrder = 9; femG.add(heat);
  // laser scan sheet (step 2)
  const sheetU = { uOp: { value: 0 }, uTime: shared.uTime };
  const sheet = new THREE.Mesh(new THREE.CircleGeometry(170, 96), new THREE.ShaderMaterial({ vertexShader: SHEET_VERT, fragmentShader: SHEET_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: sheetU }));
  sheet.rotation.x = -Math.PI / 2; sheet.renderOrder = 6; scene.add(sheet);
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x8ffff0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(170, .7, 6, 160), rimMat); rim.rotation.x = Math.PI / 2; rim.renderOrder = 6; scene.add(rim);
  // inflammation embers rising from the joint (steps 2-3)
  const NE = small ? 70 : 120, ep = new Float32Array(NE * 3), es = new Float32Array(NE);
  for (let i = 0; i < NE; i++) { const a = rnd() * Math.PI * 2, r = rnd() * headR * 1.1; ep[i * 3] = Math.cos(a) * r; ep[i * 3 + 1] = (rnd() - .5) * headR; ep[i * 3 + 2] = Math.sin(a) * r; es[i] = rnd(); }
  const egeo = new THREE.BufferGeometry(); egeo.setAttribute("position", new THREE.BufferAttribute(ep, 3)); egeo.setAttribute("aSeed", new THREE.BufferAttribute(es, 1));
  const embU = { uTime: shared.uTime, uSize: { value: small ? 9 : 11 }, uOp: { value: 0 } };
  const embers = new THREE.Points(egeo, new THREE.ShaderMaterial({ vertexShader: EMB_VERT, fragmentShader: EMB_FRAG, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: embU }));
  embers.renderOrder = 10; femG.add(embers);
  // reticle around the joint (step 3): two broken rings turning in opposite directions, always facing the camera
  const ret = new THREE.Group(); scene.add(ret);
  const retMat = new THREE.MeshBasicMaterial({ color: 0x8ffff0, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const retMat2 = new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const r1 = new THREE.Group(), r2 = new THREE.Group(); ret.add(r1, r2);
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(headR * 1.75, .45, 4, 60, Math.PI * .5), retMat); m.rotation.z = k * Math.PI * 2 / 3; r1.add(m); }
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(headR * 2.15, .3, 4, 40, Math.PI * .22), retMat2); m.rotation.z = k * Math.PI / 2; r2.add(m); }
  ret.renderOrder = 11; r1.children.concat(r2.children).forEach((m) => { m.renderOrder = 11; });

  /* ---------- label anchors (same five parts as the hip page) ---------- */
  const A = (grp, p) => { const o = new THREE.Object3D(); o.position.copy(p); grp.add(o); return o; };
  const psoasNear = mean(pts(gPsoas, (v) => Math.abs(v.y - 8) < 14));
  const gmedLow = mean(pts(gGmed, (v) => v.y > -10 && v.y < 25));
  const anchors = {
    joint: A(femG, sockN.clone().multiplyScalar(-headR * .2)),
    labrum: A(hip, lab.position.clone().add(new THREE.Vector3(0, headR + 2, 0).applyQuaternion(lab.quaternion))),
    tendons: A(hip, gmedLow.clone().add(new THREE.Vector3(-4, 0, 0))),
    bursa: A(femG, bursa.position.clone().add(new THREE.Vector3(-4, 0, 0))),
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

  /* ---------- labels (same layout rules as hip-joint-3d.js) ---------- */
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
  let ps = progress(), asmT = 0;
  const AZ3 = THREE.MathUtils.degToRad(-14);
  const hp = new THREE.Vector3(), tgt = new THREE.Vector3();
  function pose(t, dt) {
    const a = sm(.27, .4, ps), b = sm(.61, .72, ps), mobile = v.w <= 820;
    asmT = Math.min(1, asmT + dt / 2.8); shared.uAsm.value = asmT;
    // step 1: a wide, slow turn; settles to a near-front view for the close-up
    const settle = sm(.2, .5, ps);
    const wide = Math.sin(t * .22) * .75 - .35;
    hip.rotation.y = wide * (1 - settle) + (THREE.MathUtils.degToRad(-30) + Math.sin(t * .3) * .12) * settle * (1 - b) + (AZ3 + Math.sin(t * .35) * .05) * b;
    // step 3: small, stiff movements of the thigh bone (a short swing that stops and starts)
    const jerk = Math.sin(t * 1.1) * Math.abs(Math.sin(t * .55));
    femG.rotation.set(0, 0, THREE.MathUtils.degToRad(4) * jerk * b);
    // muscles fade back while scanning, and partly back for the labels
    const mus = 1 - .85 * a * (1 - b) - .45 * b;
    for (const k of ["gmed", "gmin", "ilia", "psoas"]) mats[k].uOp.value = mus * .75;
    // the worn joint heats up from step 2
    const pulse = .5 + .5 * Math.sin(t * 2.4), hot = Math.max(a, b) * (.7 + .3 * pulse);
    scene.updateMatrixWorld(true); head.getWorldPosition(hp); shared.uHotP.value.copy(hp);
    for (const k of ["pelvis", "femur", "sacrum"]) mats[k].uHot.value = hot * .85;
    mats.cart.uHot.value = hot * 1.6; mats.labrum.uHot.value = hot * .6; mats.cart.uOp.value = .55; mats.labrum.uOp.value = .7; mats.bursa.uHot.value = 0;
    heat.material.opacity = .5 * hot; heat.scale.setScalar(80 + 24 * pulse);
    embU.uOp.value = Math.max(a * (1 - b) * .9, b * .7);
    // step 2: the laser sheet sweeps up and down the hip
    const sc = a * (1 - b);
    const sy = Math.sin(t * .9) * 150 - 40; shared.uScanY.value = sy; shared.uScan.value = sc;
    sheet.position.y = sy; rim.position.y = sy; sheetU.uOp.value = sc; rimMat.opacity = .8 * sc;
    // step 3: the reticle locks on to the joint
    ret.position.copy(hp); ret.quaternion.copy(camera.quaternion);
    r1.rotation.z = t * .6; r2.rotation.z = -t * .35; const lock = 1 + .25 * (1 - sm(.7, .8, ps));
    ret.scale.setScalar(lock); retMat.opacity = .85 * b; retMat2.opacity = .7 * b;
    halo.position.copy(hp); halo.material.opacity = (.26 + .1 * Math.sin(t * 1.3)) * (1 + .3 * b);
    // camera: whole hip, then the joint close up; frames the free area below the header
    const hdr = Math.min(v.h * .3, hdrH()), free = Math.max(.4, (v.h - hdr) / v.h);
    const tanF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const span = (mobile ? 470 : 440) * (1 + .06 * a * (1 - b)) * (1 - .45 * b);
    const dist = (span / free) / 2 / tanF / (mobile ? Math.min(1, camera.aspect * 1.6) : 1);
    const el = THREE.MathUtils.degToRad(6 + 10 * b);
    tgt.set(0, -62 * (1 - b) + 4 * b, 0);
    camera.position.set(tgt.x, tgt.y + Math.sin(el) * dist, tgt.z + Math.cos(el) * dist); camera.lookAt(tgt);
    const ax = mobile ? .5 : .72 - .02 * b, ay = mobile ? (hdr / v.h) + free * .34 : (hdr / v.h) + free * .5;
    camera.setViewOffset(v.w, v.h, -(ax - .5) * v.w, -(ay - .5) * v.h, v.w, v.h);
  }

  /* ---------- loop (only while on screen) ---------- */
  const clock = new THREE.Clock(); let raf = 0, t = 0, shown = false, visible = true;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) asmT = 1;
  function frame() {
    raf = 0; if (!visible || document.hidden) return;
    const dt = Math.min(.05, clock.getDelta()); t += reduce ? 0 : dt; shared.uTime.value = t;
    ps += (progress() - ps) * Math.min(1, dt * 11);
    v.size(); pose(t, dt); renderer.render(scene, camera);
    if (labels.length) placeLabels();
    if (!shown) { shown = true; root.classList.add("is-3d"); }
    raf = requestAnimationFrame(frame);
  }
  if (/[?&]msc-debug\b/.test(location.search)) window.__oaAt = (p, at) => { ps = p; if (at != null) t = at; asmT = 1; v.size(); pose(t, 0); renderer.render(scene, camera); if (labels.length) placeLabels(); };
  const start = () => { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "80px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
