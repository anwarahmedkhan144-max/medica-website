/* Hip banner: a live, slowly turning 3D hip joint (hip-surgery-alternative.html), the hip counterpart of knee-joint-3d.js.
   Models: assets/models/hip-parts.bin = BodyParts3D right hip bone, sacrum, right femur, gluteus medius + minimus, iliacus,
   psoas (CC BY-SA 2.1 JP, see assets/models/SOURCES.txt), packed by scripts/pack-hip-models.mjs. Built here: cartilage on the
   femoral head, labrum (ring on the socket rim), trochanteric bursa. Same shaders as the hip render tool, so it matches the stills.
   Scroll steps (knee-hero.js writes --msc-p on the section, 0..1):
     1 (0 – .33)   the whole hip in glowing glass, swaying slowly
     2 (.33 – .66) "Looking beneath the surface": muscles fade back, the thigh bone eases out of the socket, a scan ring sweeps
                   and the worn joint (cartilage + socket) glows red
     3 (.66 – 1)   closer three-quarter view, held; the five parts are pointed out one by one ([data-glass-label] tags)
   Same API as knee-joint-3d.js: mount(root), canvas[data-glass-view="hero"], .msc-knee__labels--glass, adds .is-3d. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";

const VERT = `varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec3 vL;
  void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vL = position; vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`;
// glass bone; uHot tints red near uHotP (radius uHotR); uFadeY fades the thigh bone out towards the knee
const BONE = `uniform float uOp; uniform float uHot; uniform vec3 uHotP; uniform float uHotR; uniform vec2 uFadeY; uniform float uPulse;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ vec3 n=normalize(vN), v=normalize(vV); float f=pow(1.0-abs(dot(n,v)),2.0); vec3 p=vW*.05;
    float grain=.5+.5*sin(p.x*3.1+sin(p.y*2.3))*sin(p.y*4.7+sin(p.z*2.9));
    float fade=smoothstep(uFadeY.x,uFadeY.y,vW.y);
    vec3 core=mix(vec3(.10,.32,.58),vec3(.36,.70,.98),grain); vec3 c=mix(core,vec3(.86,.97,1.0),f);
    float h=uHot*exp(-pow(length(vW-uHotP),2.0)/(uHotR*uHotR)); c=mix(c,vec3(1.0,.36,.32)+f*.3,h*.85);
    gl_FragColor=vec4(c*uPulse,(.10+.78*f+grain*.06+h*.25)*fade*uOp); }`;
const GLOW = `uniform float uOp; uniform vec2 uFadeY; uniform float uPulse; varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){ float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.4); float fade=smoothstep(uFadeY.x,uFadeY.y,vW.y);
    vec3 c=vec3(.25,.62,1.0)*f*.6*fade*uOp*uPulse; float a=clamp(max(c.r,max(c.g,c.b)),0.0,1.0); gl_FragColor=vec4(c/max(a,.001),a); }`;
const MUSCLE = `uniform float uOp; uniform float uHot; uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vL;
  void main(){ float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.6); float s=.5+.5*sin(vL.x*1.3+vL.z*.35); float fib=smoothstep(.65,1.0,s);
    float shimmer=.5+.5*sin(vL.y*.08-uTime*1.1);
    vec3 c=mix(vec3(.62,.16,.2),vec3(1.0,.56,.5),clamp(f*.9+fib*.35,0.0,1.0)); c=mix(c,vec3(1.0,.35,.3),uHot*.6);
    float band=1.0-smoothstep(110.0,170.0,abs(vL.y+10.0));
    gl_FragColor=vec4(c,clamp(.06+f*.42+fib*.1+shimmer*.04+uHot*.3,0.0,1.0)*uOp*band); }`;
const PEARL = `uniform float uOp; uniform float uHot; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying vec3 vL;
  void main(){ float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),1.7); vec3 c=mix(uCol,vec3(1.0),f*.7+.1);
    float crack=step(.82,fract(sin(dot(floor(vL*.6),vec3(12.9,78.2,37.7)))*43758.5)); c=mix(c,vec3(1.0,.38,.34),uHot*(.75+.25*crack));
    gl_FragColor=vec4(c,clamp(.28+f*.45+uHot*.25,0.0,1.0)*uOp); }`;
const DOT_VERT = `uniform float uTime; uniform float uSize; attribute float aSeed; varying float vA;
  void main(){ vec3 p = position; p.y += mod(uTime * (6.0 + aSeed * 10.0) + aSeed * 400.0, 520.0) - 260.0; p.x += sin(uTime * .3 + aSeed * 20.0) * 8.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0); vA = (.35 + .65 * fract(aSeed * 7.3)) * (1.0 - smoothstep(190.0, 260.0, abs(p.y)));
    gl_PointSize = uSize * (300.0 / -mv.z) * (.6 + fract(aSeed * 3.1)); gl_Position = projectionMatrix * mv; }`;
const DOT_FRAG = `varying float vA; void main(){ vec2 q = gl_PointCoord - .5; float r = length(q); gl_FragColor = vec4(vec3(.55, .85, 1.0), smoothstep(.5, .0, r) * vA * .55); }`;

function glowTex(r, g, b) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, `rgba(${r},${g},${b},.95)`); q.addColorStop(.35, `rgba(${r},${g},${b},.35)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = q; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// hip-parts.bin -> { key: BufferGeometry } in three.js space (y up, front = +z), BodyParts3D mm
async function loadParts(url) {
  const filesUrl = window.__MSC_FILES && window.__MSC_FILES["hip-parts.bin"];   // single-file share copy
  const buf = await (await fetch(filesUrl || url)).arrayBuffer();
  const dv = new DataView(buf);
  if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== "HIP1") throw new Error("hip-parts.bin: bad file");
  const jlen = dv.getUint32(4, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jlen))), base = 8 + jlen, out = {};
  for (const m of info.meshes) {
    const q = new Int16Array(buf, base + m.pos, m.vcount * 3), pos = new Float32Array(m.vcount * 3);
    for (let i = 0; i < m.vcount; i++) {
      const x = q[i * 3] * m.q + m.center[0], y = q[i * 3 + 1] * m.q + m.center[1], z = q[i * 3 + 2] * m.q + m.center[2];
      pos[i * 3] = x; pos[i * 3 + 1] = z; pos[i * 3 + 2] = -y;   // z up -> y up (rotate -90 deg about x)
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

  // centre everything on the femoral head (the top of the thigh bone nearest the midline)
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
  const U = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
  const shared = { uPulse: { value: 1 }, uTime: { value: 0 } }, mats = {};
  const addBone = (key, g, grp, fadeY) => {
    const u = Object.assign(U({ uOp: 1, uHot: 0, uHotP: new THREE.Vector3(), uHotR: 20, uFadeY: new THREE.Vector2(fadeY[0], fadeY[1]) }), { uPulse: shared.uPulse });
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BONE, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u })); m.renderOrder = 1; grp.add(m);
    const gl = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u })); gl.renderOrder = 5; grp.add(gl);
    mats[key] = u;
  };
  addBone("pelvis", gHip, hip, [-999, -998]); addBone("sacrum", gSac, hip, [-999, -998]); addBone("femur", gFem, femG, [-330, -200]);
  const addMuscle = (key, g, grp) => { const u = Object.assign(U({ uOp: 1, uHot: 0 }), { uTime: shared.uTime }); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: MUSCLE, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u })); m.renderOrder = 3; grp.add(m); mats[key] = u; };
  addMuscle("gmed", gGmed, hip); addMuscle("gmin", gGmin, hip); addMuscle("ilia", gIlia, hip); addMuscle("psoas", gPsoas, hip);
  const addSoft = (key, geo, grp, col) => { const u = U({ uOp: 1, uHot: 0, uCol: new THREE.Color(col) }); const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: PEARL, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u })); m.renderOrder = 4; grp.add(m); mats[key] = u; return m; };
  const cart = addSoft("cart", new THREE.SphereGeometry(headR + .6, 48, 32, 0, Math.PI * 2, 0, Math.PI * .62), femG, 0xc6e8ff);
  cart.lookAt(sockN.clone().negate()); cart.rotateX(Math.PI / 2);
  const lab = addSoft("labrum", new THREE.TorusGeometry(headR + 2.5, 3.2, 16, 80), hip, 0xd9f1ff);
  lab.position.copy(sockN.clone().multiplyScalar(headR * .38)); lab.lookAt(lab.position.clone().add(sockN)); lab.scale.setScalar(.93);
  const bursa = addSoft("bursa", new THREE.SphereGeometry(13, 32, 24), femG, 0xcfeeff);
  bursa.scale.set(.32, 1.15, .95); bursa.position.set(gtOut - 1.5, GT.y - 6, GT.z + 3);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(150, 215, 255), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .4 }));
  halo.scale.setScalar(300); halo.renderOrder = 0; scene.add(halo);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 70, 60), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  flash.renderOrder = 9; femG.add(flash);
  // scan ring (step 2) + floating particles
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(120, 1, 8, 140), ringMat); ring.rotation.x = Math.PI / 2; ring.renderOrder = 7; scene.add(ring);
  const NP = small ? 90 : 170, dp = new Float32Array(NP * 3), ds = new Float32Array(NP);
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < NP; i++) { const a = rnd() * Math.PI * 2, r = 90 + rnd() * 230; dp[i * 3] = Math.cos(a) * r; dp[i * 3 + 1] = (rnd() - .5) * 520; dp[i * 3 + 2] = Math.sin(a) * r; ds[i] = rnd(); }
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute("position", new THREE.BufferAttribute(dp, 3)); dgeo.setAttribute("aSeed", new THREE.BufferAttribute(ds, 1));
  const dots = new THREE.Points(dgeo, new THREE.ShaderMaterial({ vertexShader: DOT_VERT, fragmentShader: DOT_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: shared.uTime, uSize: { value: small ? 5 : 6 } } }));
  dots.renderOrder = 0; scene.add(dots);

  /* ---------- label anchors (keys = the data-glass-label tags: the hip area's five parts) ---------- */
  const A = (grp, p) => { const o = new THREE.Object3D(); o.position.copy(p); grp.add(o); return o; };
  const psoasNear = mean(pts(gPsoas, (v) => Math.abs(v.y - 8) < 14));
  const gmedLow = mean(pts(gGmed, (v) => v.y > -10 && v.y < 25));
  const hipTop = mean(pts(gHip, (v) => v.y > gHip.boundingBox.max.y - 40));
  const anchors = {
    joint: A(femG, sockN.clone().multiplyScalar(-headR * .2)),                         // ball and socket (worn cartilage)
    labrum: A(hip, lab.position.clone().add(new THREE.Vector3(0, headR + 2, 0).applyQuaternion(lab.quaternion))),
    tendons: A(hip, gmedLow.clone().add(new THREE.Vector3(-4, 0, 0))),
    bursa: A(femG, bursa.position.clone().add(new THREE.Vector3(-4, 0, 0))),
    flexors: A(hip, psoasNear.clone().add(new THREE.Vector3(0, 0, 8))),
    pelvis: A(hip, hipTop.clone().lerp(new THREE.Vector3(), .35)),
    femur: A(femG, new THREE.Vector3(GT.x * .5, -120, GT.z * .3)),
  };
  const head = A(femG, new THREE.Vector3());

  /* ---------- renderer / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: small ? "default" : "low-power" });
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.25)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(26, 1, 5, 8000);
  const v = { w: 0, h: 0 };
  v.size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === v.w && h === v.h) return; v.w = w; v.h = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  v.size(); if ("ResizeObserver" in window) new ResizeObserver(v.size).observe(canvas);

  /* ---------- labels (same layout rules as the knee banner) ---------- */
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
  let ps = progress();
  const AZ0 = THREE.MathUtils.degToRad(-25), AZ3 = THREE.MathUtils.degToRad(-38);
  const hp = new THREE.Vector3(), tgt = new THREE.Vector3();
  function pose(t) {
    const a = sm(.27, .4, ps), b = sm(.61, .72, ps), mobile = v.w <= 820;
    const open = a * (1 - b) + b * .35;                      // the thigh bone eases out of the socket
    // swaying in step 1, settling to a held three-quarter view
    const settle = sm(.2, .45, ps);
    hip.rotation.y = AZ0 + Math.sin(t * .28) * .38 * (1 - settle) + (AZ3 - AZ0) * b + Math.sin(t * .35) * .04 * settle;
    femG.position.copy(sockN).multiplyScalar(-9 * open); femG.position.y -= 6 * open;
    // muscles step back while looking inside, part-way back for the labelled view
    const mus = 1 - .82 * a * (1 - b) - .4 * b;
    for (const k of ["gmed", "gmin"]) { mats[k].uOp.value = mus; mats[k].uHot.value = 0; }
    for (const k of ["ilia", "psoas"]) { mats[k].uOp.value = mus * .7; mats[k].uHot.value = 0; }
    // worn joint glows red from step 2 on, pulsing gently
    const pulse = .5 + .5 * Math.sin(t * 2.2), hot = Math.max(a, b) * (.7 + .3 * pulse);
    mats.cart.uHot.value = hot; mats.labrum.uHot.value = hot * .35; mats.bursa.uHot.value = 0;
    scene.updateMatrixWorld(true); head.getWorldPosition(hp);
    for (const k of ["femur", "pelvis"]) { mats[k].uHot.value = hot * .8; mats[k].uHotP.value.copy(hp); mats[k].uHotR.value = headR * 1.4; }
    flash.material.opacity = .55 * hot; flash.scale.setScalar(70 + 18 * pulse);
    shared.uPulse.value = .92 + Math.sin(t * 1.5) * .08;
    // scan ring sweeps up and down the joint in step 2
    const sc = a * (1 - b); ring.position.y = Math.sin(t * 1.1) * 110; ringMat.opacity = .7 * sc; ring.scale.setScalar(1 + .05 * Math.sin(t * 2.2));
    halo.position.copy(hp); halo.material.opacity = (.38 + .14 * Math.sin(t * 1.4)) * (1 + .4 * b);
    // camera: whole hip, then closer on the joint; frames the free area below the header
    const hdr = Math.min(v.h * .3, hdrH()), free = Math.max(.4, (v.h - hdr) / v.h);
    const tanF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // (whole hip from the top of the hip bone, ~+150 mm, to mid-thigh in steps 1-2; the joint close up in step 3)
    const span = (mobile ? 470 : 440) * (1 + .06 * a * (1 - b)) * (1 - .42 * b);
    const dist = (span / free) / 2 / tanF / (mobile ? Math.min(1, camera.aspect * 1.6) : 1);
    const el = THREE.MathUtils.degToRad(8 + 4 * b);
    tgt.set(0, -62 * (1 - b) + 4 * b, 0);
    camera.position.set(tgt.x, tgt.y + Math.sin(el) * dist, tgt.z + Math.cos(el) * dist); camera.lookAt(tgt);
    const ax = mobile ? .5 : .72 - .02 * b, ay = mobile ? (hdr / v.h) + free * .34 : (hdr / v.h) + free * .5;
    camera.setViewOffset(v.w, v.h, -(ax - .5) * v.w, -(ay - .5) * v.h, v.w, v.h);
  }

  /* ---------- loop (only while on screen) ---------- */
  const clock = new THREE.Clock(); let raf = 0, t = 0, shown = false, visible = true;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame() {
    raf = 0; if (!visible || document.hidden) return;
    const dt = Math.min(.05, clock.getDelta()); t += reduce ? 0 : dt; shared.uTime.value = t;
    ps += (progress() - ps) * Math.min(1, dt * 11);
    v.size(); pose(t); renderer.render(scene, camera);
    if (labels.length) placeLabels();
    if (!shown) { shown = true; root.classList.add("is-3d"); }
    raf = requestAnimationFrame(frame);
  }
  if (/[?&]msc-debug\b/.test(location.search)) window.__hipAt = (p, at) => { ps = p; if (at != null) t = at; v.size(); pose(t); renderer.render(scene, camera); if (labels.length) placeLabels(); };
  const start = () => { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "80px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
