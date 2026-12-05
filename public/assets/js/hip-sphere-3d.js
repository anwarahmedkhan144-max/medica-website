/* Hip surgery alternative page, "Conditions it may help" sphere: the real hip bones (ivory, lit like a medical model) turning
   in the middle of the word sphere, in step with it (angles read from root._saAng, set by assets/js/sa-motion.js). The word
   that is picked names a spot (root.dataset.spot: joint | rim | troch | flexor) and that part of the bone glows red.
   Models: assets/models/hip-parts.bin (BodyParts3D, CC BY-SA 2.1 JP — see assets/models/SOURCES.txt).
   Mounted by condition.js ([data-glass3d]); adds .is-3d once drawn. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";

const VERT = `varying vec3 vN; varying vec3 vW; varying vec3 vL;
  void main(){ vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const BONE = `uniform vec3 uCol, uHotP; uniform float uR, uW, uHot, uT;
  varying vec3 vN; varying vec3 vW; varying vec3 vL;
  void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
    if (dot(n, v) < 0.0) n = -n;
    vec3 L1 = normalize(vec3(-.5, .8, .6)), L2 = normalize(vec3(.7, -.1, .6));
    float d = max(dot(n, L1), 0.0) * .8 + max(dot(n, L2), 0.0) * .3 + .22;
    float f = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 c = uCol * d + vec3(.4, .76, 1.0) * f * .9;
    float h = uHot * exp(-pow(length(vL - uHotP), 2.0) / 420.0) * (.75 + .25 * sin(uT * 4.0));
    c = mix(c, vec3(1.0, .36, .28), clamp(h, 0.0, 1.0) * .8);
    float fade = 1.0 - smoothstep(uR, uR + uW, length(vL));
    if (fade < .01) discard;
    gl_FragColor = vec4(c, fade); }`;

function glowTex() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, "rgba(255,110,80,.95)"); q.addColorStop(.35, "rgba(255,110,80,.35)"); q.addColorStop(1, "rgba(255,110,80,0)");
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
  const canvas = root.querySelector(".sa-sphere__canvas");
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
  // the spots the words point at
  const lat = new THREE.Vector3(sockN.x, 0, sockN.z).normalize();
  let troch = new THREE.Vector3(), best = -1e9;
  pts(gFem, (v) => v.y < -10 && v.y > -90).forEach((v) => { const d = v.dot(lat); if (d > best) { best = d; troch = v; } });
  const spots = {
    joint: new THREE.Vector3(0, 0, 0),
    rim: sockN.clone().multiplyScalar(headR * .55).add(new THREE.Vector3(0, headR * .55, 0)),
    troch,
    flexor: new THREE.Vector3(0, -headR * .9, 0).addScaledVector(new THREE.Vector3(0, 0, 1), headR * 1.1),
  };

  /* ---------- scene ---------- */
  const scene = new THREE.Scene(), grp = new THREE.Group(); scene.add(grp);
  const hotL = new THREE.Vector3();
  const mat = (col, r, w) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BONE, transparent: true, side: THREE.DoubleSide,
    uniforms: { uCol: { value: new THREE.Color(col) }, uHotP: { value: hotL }, uR: { value: r }, uW: { value: w }, uHot: { value: 0 }, uT: { value: 0 } } });
  const pelM = mat(0xe9dece, 70, 40), femM = mat(0xf3eadb, 85, 50);
  const pel = new THREE.Mesh(gHip, pelM), fem = new THREE.Mesh(gFem, femM);
  pel.renderOrder = 1; fem.renderOrder = 2; grp.add(pel, fem);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  glow.renderOrder = 5; grp.add(glow);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(28, 1, 5, 4000);
  let W = 0, H = 0;
  const size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === W && h === H) return; W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(canvas);
  const look = new THREE.Vector3(-6, -14, 0);
  const tanF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

  let hot = 0, spotKey = "", t = 0, raf = 0, visible = true, shown = false;
  const clock = new THREE.Clock();
  function frame() {
    raf = 0; if (!visible || document.hidden) return;
    const dt = Math.min(.1, clock.getDelta()); t += dt; size();
    const ang = root._saAng || { ax: .2, ay: t * .2 };
    grp.rotation.set(ang.ax * .5, ang.ay, 0, "YXZ");
    const key = root.dataset.spot || "";
    if (key !== spotKey) { spotKey = key; hot = 0; if (spots[key]) hotL.copy(spots[key]); }
    hot = Math.min(1, hot + dt * 2.5) * (spots[key] ? 1 : 0);
    pelM.uniforms.uHot.value = femM.uniforms.uHot.value = hot; pelM.uniforms.uT.value = femM.uniforms.uT.value = t;
    glow.position.copy(hotL); glow.material.opacity = .8 * hot * (.7 + .3 * Math.sin(t * 4)); glow.scale.setScalar(26 + 6 * Math.sin(t * 4));
    const dist = 290 / 2 / tanF;
    camera.position.set(look.x, look.y + 30, look.z + dist); camera.lookAt(look);
    renderer.render(scene, camera);
    if (!shown) { shown = true; root.classList.add("is-3d"); }
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "60px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
