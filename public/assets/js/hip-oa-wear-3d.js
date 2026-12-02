/* Hip osteoarthritis page, "Cartilage thins and cracks" card: a live 3D close-up of the cartilage surface on the ball of the
   hip, cut away like a sample block (cartilage on top of bone), looping ~10 s. Built entirely here (no model file), so it
   looks different from the ball-and-socket animation on hip-surgery-alternative.html (hip-wear-3d.js).
   The card's four steps:
     1  smooth     glossy, even cartilage; joint fluid glides across it                       [data-phase="1"]
     2  rough      the surface roughens and dulls; thickness drops (% in [data-twist])         [data-phase="2"]
     3  cracks     fissures open and thin patches form; flakes break off                       [data-phase="3"]
     4  inflamed   cracks and bone below glow red, inflammatory cells float up (.is-torn)       [data-phase="4"]
   then it heals back and starts again. Mounted by condition.js ([data-glass3d]); adds .is-3d once drawn. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";

// shared surface maths: block footprint x -110..110, z -75..75 (curved like the ball of the hip)
const SURF = `uniform float uT, uThick, uRough, uCrack, uPatch, uHot;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
  float fbm(vec2 p){ float s = 0.0, a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= .5; } return s; }
  vec2 vor(vec2 p){ vec2 n = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)); vec2 o = vec2(hash(n + g), hash(n + g + 19.7));
      vec2 r = g + o - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    return vec2(sqrt(d1), sqrt(d2)); }
  float dome(vec2 q){ return -q.x * q.x * .0016 - q.y * q.y * .0012; }
  float crackM(vec2 q){ vec2 c = vor(q * .045 + vec2(3.7, 1.3)); float e = c.y - c.x;
    float m = 1.0 - smoothstep(0.0, .015 + .09 * uCrack, e); float g = smoothstep(.38, .62, fbm(q * .02 + 3.1));
    return m * smoothstep(0.0, .3, uCrack) * mix(.15, 1.0, g); }
  float patchM(vec2 q){ return smoothstep(.52, .7, fbm(q * .016 + 7.0)) * uPatch; }
  float thick(vec2 q){ float th = uThick * (1.0 - .8 * patchM(q)); float r = (fbm(q * .07) - .5) * 4.2 * uRough;
    return max(.35, th + r * (.4 + .6 * th / 14.0) - crackM(q) * th * 1.1 + .02 * sin(q.x * .2 + uT * 1.5)); }`;
const TOP_VERT = SURF + `
  varying vec3 vW; varying vec2 vQ; varying float vTh;
  void main(){ vec2 q = position.xz; float th = thick(q); vec3 p = vec3(q.x, dome(q) + th, q.y);
    vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vQ = q; vTh = th; gl_Position = projectionMatrix * viewMatrix * w; }`;
const TOP_FRAG = SURF + `
  uniform vec3 uLight; varying vec3 vW; varying vec2 vQ; varying float vTh;
  void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (n.y < 0.0) n = -n;
    vec3 v = normalize(cameraPosition - vW), l = normalize(uLight), h = normalize(l + v);
    float cm = crackM(vQ), pm = patchM(vQ), gr = fbm(vQ * .09);
    vec3 healthy = mix(vec3(.66, .84, .98), vec3(.90, .97, 1.0), gr);
    vec3 worn = mix(vec3(.72, .66, .52), vec3(.90, .84, .70), gr);
    vec3 c = mix(healthy, worn, uRough * .85);
    c = mix(c, vec3(.42, .52, .70), pm * .6);                              // thin patch: bone shows through
    float pulse = .5 + .5 * sin(uT * 4.0);
    vec3 crackC = mix(vec3(.10, .06, .10), vec3(1.0, .28, .18) * (1.0 + .6 * pulse), uHot);
    c = mix(c, crackC, cm);
    c = mix(c, vec3(.95, .35, .32), uHot * (.22 + .12 * pulse) * (1.0 - cm));
    float gloss = 1.0 - .85 * uRough;
    float dif = .45 + .55 * max(dot(n, l), 0.0), spec = pow(max(dot(n, h), 0.0), mix(18.0, 90.0, gloss)) * (.25 + .9 * gloss);
    float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 col = c * dif + vec3(spec) * (1.0 - cm) + vec3(.5, .8, 1.0) * fres * .35 * gloss + crackC * cm * uHot * .8;
    gl_FragColor = vec4(col, 1.0); }`;
// cut faces: cartilage layer over a tidemark line and porous bone
const WALL_VERT = SURF + `
  attribute float aTop; varying float vRel; varying float vTh; varying vec3 vW;
  void main(){ vec2 q = position.xz; float th = thick(q), d = dome(q); float y = mix(d - 30.0, d + th, aTop);
    vRel = y - d; vTh = th; vec4 w = modelMatrix * vec4(q.x, y, q.y, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const WALL_FRAG = SURF + `
  uniform float uShade; varying float vRel; varying float vTh; varying vec3 vW;
  void main(){ vec3 c; float pulse = .5 + .5 * sin(uT * 4.0);
    if (vRel > 0.0) {
      float s = .5 + .5 * sin(vRel * 2.4 + fbm(vW.xz * .08) * 3.0);
      c = mix(vec3(.62, .80, .96), vec3(.90, .97, 1.0), s * .4 + clamp(vRel / max(vTh, 1.0), 0.0, 1.0) * .5);
      c = mix(c, vec3(.80, .72, .56), uRough * .7); c = mix(c, vec3(.95, .35, .32), uHot * (.25 + .15 * pulse));
    } else {
      vec2 cc = vor(vec2(vW.x + vW.z, vW.y) * .2); float pore = smoothstep(.06, .3, cc.x);
      c = mix(vec3(.03, .10, .24), vec3(.26, .52, .88), pore);
      c = mix(c, vec3(.95, .28, .26), uHot * exp(vRel / 9.0) * (.55 + .25 * pulse));   // inflamed bone just below
    }
    c += vec3(.6, .9, 1.0) * exp(-pow(vRel / .7, 2.0)) * .7;                          // tidemark
    float a = smoothstep(-30.0, -17.0, vRel);
    gl_FragColor = vec4(c * uShade, a); }`;
// joint fluid (glides along the surface) / flakes and inflammatory cells (float up)
const PART_VERT = `attribute float aSeed; uniform float uT, uOp, uSize, uMode, uBase; varying float vA;
  float dome(vec2 q){ return -q.x * q.x * .0016 - q.y * q.y * .0012; }
  void main(){ vec3 p = position; float k = fract(uT * (.12 + aSeed * .18) + aSeed * 7.0);
    if (uMode < .5) { p.x = mod(p.x + uT * (16.0 + aSeed * 14.0) + 110.0, 220.0) - 110.0; p.y = dome(p.xz) + uBase + 1.6 + sin(uT * 2.0 + aSeed * 20.0) * 1.2;
      vA = uOp * (.35 + .65 * fract(aSeed * 5.3)) * smoothstep(110.0, 85.0, abs(p.x)); }
    else { p.y = dome(p.xz) + uBase + k * 60.0; p.x += sin(uT + aSeed * 40.0) * 5.0; vA = uOp * sin(k * 3.14159); }
    vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = uSize * (300.0 / -mv.z) * (.6 + aSeed); gl_Position = projectionMatrix * mv; }`;
const PART_FRAG = `uniform vec3 uCol; uniform float uRing; varying float vA;
  void main(){ float r = length(gl_PointCoord - .5); float a = mix(smoothstep(.5, .0, r), smoothstep(.5, .3, r) * (.4 + .6 * smoothstep(.15, .35, r)), uRing) * vA;
    if (a < .01) discard; gl_FragColor = vec4(uCol, a); }`;

function glowTex(r, g, b) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, `rgba(${r},${g},${b},.95)`); q.addColorStop(.35, `rgba(${r},${g},${b},.35)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = q; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function mount(root) {
  const canvas = root.querySelector("canvas");
  if (!canvas) return;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const X = 110, Z = 75, TH0 = 14;

  /* ---------- scene ---------- */
  const scene = new THREE.Scene(), block = new THREE.Group(); scene.add(block);
  const U = { uT: { value: 0 }, uThick: { value: TH0 }, uRough: { value: 0 }, uCrack: { value: 0 }, uPatch: { value: 0 }, uHot: { value: 0 } };
  // top surface
  const top = new THREE.PlaneGeometry(X * 2, Z * 2, small ? 130 : 190, small ? 88 : 130); top.rotateX(-Math.PI / 2);
  const topU = Object.assign({ uLight: { value: new THREE.Vector3(-.4, .9, .5) } }, U);
  const topM = new THREE.Mesh(top, new THREE.ShaderMaterial({ vertexShader: TOP_VERT, fragmentShader: TOP_FRAG, uniforms: topU, extensions: { derivatives: true } }));
  topM.renderOrder = 2; block.add(topM);
  // cut faces: front, left and right (each a strip of top/bottom vertex pairs)
  const wall = (x0, z0, x1, z1, shade) => {
    const N = 170, pos = new Float32Array((N + 1) * 2 * 3), at = new Float32Array((N + 1) * 2), idx = [];
    for (let i = 0; i <= N; i++) {
      const k = i / N, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k;
      pos.set([x, 0, z, x, 0, z], i * 6); at[i * 2] = 1; at[i * 2 + 1] = 0;
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aTop", new THREE.BufferAttribute(at, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: WALL_VERT, fragmentShader: WALL_FRAG, transparent: true, side: THREE.DoubleSide, uniforms: Object.assign({ uShade: { value: shade } }, U) }));
    m.renderOrder = 1; block.add(m);
  };
  wall(-X, Z, X, Z, 1); wall(-X, -Z, -X, Z, .72); wall(X, Z, X, -Z, .6);
  // particles
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const parts = (n, col, mode, size, ring) => {
    const p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { p[i * 3] = (rnd() * 2 - 1) * X * .95; p[i * 3 + 2] = (rnd() * 2 - 1) * Z * .9; s[i] = rnd(); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aSeed", new THREE.BufferAttribute(s, 1));
    const u = { uT: U.uT, uOp: { value: 0 }, uSize: { value: size }, uMode: { value: mode }, uBase: { value: TH0 }, uCol: { value: new THREE.Color(col) }, uRing: { value: ring } };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: PART_VERT, fragmentShader: PART_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u }));
    m.renderOrder = 5; block.add(m); return u;
  };
  const fluid = parts(small ? 90 : 150, 0x9fe4ff, 0, small ? 7 : 8, 0);
  const flakes = parts(small ? 40 : 60, 0xf1e2c2, 1, small ? 6 : 7, 0);
  const cells = parts(small ? 36 : 54, 0xff5a4a, 1, small ? 16 : 18, 1);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(120, 200, 255), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .35 }));
  halo.scale.set(420, 260, 1); halo.position.set(0, -10, -60); halo.renderOrder = 0; scene.add(halo);
  const red = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(255, 70, 60), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  red.scale.set(300, 170, 1); red.position.set(0, 4, 0); red.renderOrder = 6; block.add(red);

  /* ---------- renderer / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(30, 1, 5, 5000);
  let W = 0, H = 0, freeL = 0;   // freeL: px on the canvas's left covered by the step list (the block is centred in the rest)
  const readEl = root.querySelector(".cd-tear__read");
  const size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === W && h === H) return; W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h;
    const cr = canvas.getBoundingClientRect(), rr = readEl ? readEl.getBoundingClientRect() : null;
    freeL = rr && rr.bottom > cr.top + 20 && rr.top < cr.bottom - 20 ? Math.max(0, Math.min(w * .45, rr.right - cr.left + 8)) : 0;
    camera.aspect = w / h; if (freeL) camera.setViewOffset(w, h, -freeL / 2, 0, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); };
  size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(canvas);

  /* ---------- animation ---------- */
  const pctEl = root.querySelector("[data-twist]"), steps = [...root.querySelectorAll("[data-phase]")];
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const LOOP = 10;
  let lastPct = -1, lastPhase = -1;
  function pose(t) {
    const u = t % LOOP, back = 1 - sm(8.7, 9.8, u);
    const rough = sm(2.2, 4.0, u) * back, crack = sm(4.2, 6.0, u) * back, hot = sm(6.4, 7.0, u) * back;
    const th = TH0 - (4 * rough + 5 * crack + 2 * hot);                    // 14 -> 3 (shown as %)
    const pulse = .5 + .5 * Math.sin(t * 4);
    U.uT.value = t; U.uThick.value = th; U.uRough.value = rough; U.uCrack.value = crack; U.uPatch.value = crack; U.uHot.value = hot;
    fluid.uOp.value = .9 * (1 - rough) * sm(.2, .8, u); fluid.uBase.value = th;
    flakes.uOp.value = .8 * crack * (1 - hot * .6); flakes.uBase.value = th;
    cells.uOp.value = .85 * hot; cells.uBase.value = th;
    red.material.opacity = .45 * hot * (.6 + .4 * pulse);
    // the light sweeps slowly across the surface so the sheen moves
    topU.uLight.value.set(Math.sin(t * .5) * .8, .9, .45 + .3 * Math.cos(t * .5));
    // camera: front-above view of the block, turning gently
    block.rotation.y = Math.sin(t * .32) * .26 - .12;
    const fitW = freeL ? 232 : 300, fitH = freeL ? 170 : 220, tanF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(fitH / 2 / tanF, fitW / 2 / tanF / ((W - freeL) / Math.max(1, H))), el = THREE.MathUtils.degToRad(34 + 4 * Math.sin(t * .27));
    camera.position.set(0, Math.sin(el) * dist - 4, Math.cos(el) * dist); camera.lookAt(0, -4, 0);
    // readout + steps
    const pct = Math.round(th / TH0 * 100);
    if (pctEl && pct !== lastPct) { pctEl.textContent = pct; lastPct = pct; }
    const phase = u < .3 || u > 8.7 ? 0 : u < 2.2 ? 1 : u < 4.2 ? 2 : u < 6.4 ? 3 : 4;
    if (phase !== lastPhase) { steps.forEach((s) => s.classList.toggle("is-on", +s.getAttribute("data-phase") <= phase && phase > 0)); root.classList.toggle("is-torn", phase === 4); lastPhase = phase; }
  }

  /* ---------- loop, only while on screen ---------- */
  const clock = new THREE.Clock(); let raf = 0, t = 0, visible = true, shown = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame() {
    raf = 0; if (!visible || document.hidden) return;
    t += Math.min(.1, clock.getDelta());
    size(); pose(reduced ? 5.6 : t); renderer.render(scene, camera);
    if (!shown) { shown = true; root.classList.add("is-3d"); }
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  if (/[?&]msc-debug\b/.test(location.search)) window.__oaWearAt = (u) => { t = u; size(); pose(u); renderer.render(scene, camera); };
  const start = () => { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "60px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
