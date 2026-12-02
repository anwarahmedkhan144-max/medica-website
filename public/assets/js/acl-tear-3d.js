/* ACL page, "How it tears" card: how a plant-and-pivot injury tears the ACL, in 3D.
   Real CT knee bones (assets/knee-hero/knee-bones.glb: femur, tibia + fibula, patella; NIH 3D, CC0; units mm, lateral side = +x,
   front = +z) seen from the outer side, a little from the front, so the ACL shows through the glass thigh bone. One loop (about 8 s):
     1  plant   the foot stays planted and the knee bends slightly                          [data-phase="1"]
     2  twist   the thigh bone turns on the shin bone (the knee turns inwards)              [data-phase="2"]
     3  shift   the shin bone slides forwards under the thigh bone (mm shown in [data-twist]); the ACL stretches and reddens  [data-phase="3"]
     4  tear    the ACL snaps in the middle with a red flash and its ends spring back       [data-phase="4"]
     then the knee settles back, the ligament fades back in whole, and it starts again.
   Mounted by condition.js ([data-glass3d]); adds .is-3d to the root once the first frame is drawn (the still shows until then). */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js/+esm";
import { MeshoptDecoder } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/meshopt_decoder.module.js/+esm";

const VERT = `
  varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec2 vUv;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
// glass bone: ice-blue body with a bright rim; fades out away from the joint (uFade, mm from the joint centre)
const BONE_FRAG = `
  uniform vec2 uFade; uniform float uStress;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    vec3 n = normalize(vN), v = normalize(vV);
    float f = pow(1.0 - abs(dot(n, v)), 2.0);
    vec3 p = vW * .06;
    float grain = .5 + .5 * sin(p.x * 3.1 + sin(p.y * 2.3)) * sin(p.y * 4.7 + sin(p.z * 2.9));
    float d = length(vW);
    float fade = 1.0 - smoothstep(uFade.x, uFade.y, d);
    float near = exp(-d * d / 700.0);
    vec3 core = mix(vec3(.10, .32, .58), vec3(.36, .70, .98), grain);
    vec3 c = mix(core, vec3(.86, .97, 1.0), f) + vec3(1.0, .35, .3) * near * uStress * .3;
    gl_FragColor = vec4(c, (.08 + .74 * f + grain * .05) * fade);
  }`;
const GLOW_FRAG = `
  uniform vec2 uFade;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4);
    float fade = 1.0 - smoothstep(uFade.x, uFade.y, length(vW));
    vec3 c = vec3(.25, .62, 1.0) * f * .55 * fade;
    float a = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);
    gl_FragColor = vec4(c / max(a, .001), a);
  }`;
// pearly menisci (context only)
const PEARL_FRAG = `
  varying vec3 vN; varying vec3 vV;
  void main(){
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.8);
    gl_FragColor = vec4(mix(vec3(.85, .95, 1.0), vec3(1.0), f * .8), clamp(.3 + f * .45, 0.0, 1.0));
  }`;
// ligament: fibre stripes along its length; uHot 0 = pale blue, 1 = glowing red; uThin makes the middle look stretched
const LIG_FRAG = `
  uniform float uHot; uniform float uAlpha; uniform float uTime;
  varying vec3 vN; varying vec3 vV; varying vec2 vUv;
  void main(){
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.5);
    float s = .5 + .5 * sin(vUv.x * 6.2832 * 14.0 + sin(vUv.y * 7.0) * .8);
    float fib = smoothstep(.65, 1.0, s);
    float shimmer = .5 + .5 * sin(vUv.y * 14.0 - uTime * 3.0);
    vec3 cool = mix(vec3(.62, .80, .95), vec3(.95, .99, 1.0), f * .8 + fib * .3);
    vec3 hot = mix(vec3(.95, .22, .24), vec3(1.0, .72, .62), f * .7 + fib * .35);
    vec3 c = mix(cool, hot, uHot) * (1.0 + uHot * shimmer * .25);
    gl_FragColor = vec4(c, clamp(uAlpha * (.55 + f * .5 + fib * .25), 0.0, 1.0));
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
  const gFem = bake(/femur/i), gTib = bake(/tibia|fibula/i), gPat = bake(/patella/i);
  if (!gFem || !gTib) throw new Error("knee-bones.glb: femur / tibia not found");
  gTib.computeBoundingBox(); gFem.computeBoundingBox();
  const tibTop = gTib.boundingBox.max.y;

  /* ---------- scene: the shin bone stays put (foot planted), the thigh bone bends / turns on it ---------- */
  const stress = { value: 0 }, uTime = { value: 0 };
  const boneMat = (fade) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BONE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uFade: { value: new THREE.Vector2(fade[0], fade[1]) }, uStress: stress } });
  const glowMat = (fade) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uFade: { value: new THREE.Vector2(fade[0], fade[1]) } } });
  const scene = new THREE.Scene(), knee = new THREE.Group(), femG = new THREE.Group(), tibG = new THREE.Group();
  knee.add(femG, tibG); scene.add(knee);
  const addBone = (g, grp, fade) => {
    const m = new THREE.Mesh(g, boneMat(fade)); m.renderOrder = 1; grp.add(m);
    const gl = new THREE.Mesh(g, glowMat(fade)); gl.renderOrder = 5; grp.add(gl);
  };
  addBone(gFem, femG, [70, 125]); addBone(gTib, tibG, [70, 125]);
  if (gPat) addBone(gPat, femG, [300, 400]);

  // menisci on the shin bone (context)
  const plateau = (side) => {
    const a = gTib.getAttribute("position"), c = new THREE.Vector3(); let k = 0;
    for (let i = 0; i < a.count; i++) { const y = a.getY(i), x = a.getX(i); if (y > tibTop - 7 && Math.sign(x) === side) { c.x += x; c.y += y; c.z += a.getZ(i); k++; } }
    return c.multiplyScalar(1 / Math.max(1, k));
  };
  const pearl = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: PEARL_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  [[-1, Math.PI * 1.55, 15], [1, Math.PI * 1.8, 13]].forEach(([side, arc, R]) => {
    const c = plateau(side);
    const geo = new THREE.TorusGeometry(R, 3, 14, 60, arc); geo.rotateX(-Math.PI / 2); geo.scale(1, .8, 1);
    const m = new THREE.Mesh(geo, pearl); m.renderOrder = 3; m.rotation.y = (side > 0 ? Math.PI : 0) + (Math.PI * 2 - arc) / 2;
    m.position.set(c.x, tibTop + 1.5, c.z); tibG.add(m);
  });

  /* ---------- ligaments: bands between an attachment on the thigh bone and one on the shin bone, rebuilt each frame ---------- */
  const unitBand = new THREE.CylinderGeometry(1, 1, 1, 22, 10, true);   // uv.y runs along the length
  const ligMat = (hot, alpha) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: LIG_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uHot: { value: hot }, uAlpha: { value: alpha }, uTime } });
  const at = (grp, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); grp.add(o); return o; };
  // ACL: back of the outer femoral condyle (notch) -> front of the shin bone plateau; PCL crosses behind it (pale, context only)
  const aclF = at(femG, 9, 19, -13), aclT = at(tibG, -4, -3, 14);
  const pclF = at(femG, -7, 12, 2), pclT = at(tibG, 1, -4, -17);
  const aclU = ligMat(0, .95), pclU = ligMat(0, .55);
  const band = (mat, order) => { const m = new THREE.Mesh(unitBand, mat); m.renderOrder = order; scene.add(m); return m; };
  const aclA = band(aclU, 6), aclB = band(aclU, 6), pcl = band(pclU, 4);
  const pa = new THREE.Vector3(), pb = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const place = (m, from, to, r) => {
    dir.subVectors(to, from); const L = dir.length();
    m.position.copy(from).lerp(to, .5); m.quaternion.setFromUnitVectors(up, dir.normalize()); m.scale.set(r, Math.max(.01, L), r * .72);
  };

  // red flash where the ACL snaps + a soft halo behind the joint
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(255, 70, 60), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  flash.renderOrder = 9; scene.add(flash);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(150, 215, 255), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .45 }));
  halo.scale.setScalar(160); halo.renderOrder = 0; scene.add(halo);
  // frayed fibres at the torn ends (short red lines that spring out)
  const FIB = 14, fibGeo = new THREE.BufferGeometry(), fibPos = new Float32Array(FIB * 2 * 3);
  fibGeo.setAttribute("position", new THREE.BufferAttribute(fibPos, 3));
  const fibMat = new THREE.LineBasicMaterial({ color: 0xff6b5e, transparent: true, opacity: 0, depthTest: false });
  const fibres = new THREE.LineSegments(fibGeo, fibMat); fibres.renderOrder = 8; scene.add(fibres);
  const fibDir = []; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < FIB; i++) fibDir.push(new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize());
  // forward-shift arrow under the shin bone plateau (dashed line + head), fills as the shin bone slides forwards
  const arrMat = new THREE.LineDashedMaterial({ color: 0x7fd3f7, dashSize: 2.6, gapSize: 2, transparent: true, opacity: 0, depthTest: false });
  const arrPts = [new THREE.Vector3(0, 0, -14), new THREE.Vector3(0, 0, 16), new THREE.Vector3(0, 4.5, 10.5), new THREE.Vector3(0, 0, 16), new THREE.Vector3(0, -4.5, 10.5)];
  const arrow = new THREE.Line(new THREE.BufferGeometry().setFromPoints(arrPts), arrMat); arrow.computeLineDistances(); arrow.renderOrder = 7;
  arrow.position.set(26, -30, 4); tibG.add(arrow);

  /* ---------- renderer / camera ---------- */
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(26, 1, 5, 5000);
  let W = 0, H = 0;
  const size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === W && h === H) return; W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(canvas);

  /* ---------- animation ---------- */
  const mmEl = root.querySelector("[data-twist]"), steps = [...root.querySelectorAll("[data-phase]")];
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const LOOP = 8;
  const SHIFT = 9;   // mm the shin bone slides forwards
  let lastMm = -1, lastPhase = -1;
  const mid = new THREE.Vector3(), endA = new THREE.Vector3(), endB = new THREE.Vector3(), tmp = new THREE.Vector3();
  function pose(t) {
    const u = t % LOOP;
    const back = 1 - sm(5.8, 7.2, u);                         // everything settles back at the end of the loop
    const bend = sm(.3, 1.4, u) * back;                         // 1 knee bends
    const twist = sm(1.5, 2.7, u) * back;                       // 2 thigh bone turns on the shin bone
    const shift = sm(2.8, 3.9, u) * back;                       // 3 shin bone slides forwards
    const snap = sm(3.85, 4.05, u) * (1 - sm(6.6, 7.6, u));     // 4 the ACL tears (fades back whole after the reset)
    const fl = sm(3.85, 4.0, u) * (1 - sm(4.0, 5.0, u));
    uTime.value = t;
    // thigh bone: bends (thigh tilts back over the planted shin) and turns; shin bone slides forwards (+z = front)
    femG.rotation.set(-THREE.MathUtils.degToRad(24) * bend, THREE.MathUtils.degToRad(16) * twist, THREE.MathUtils.degToRad(4) * twist, "YXZ");
    tibG.position.set(0, 0, SHIFT * shift);
    stress.value = .5 * shift + .7 * fl;
    // ACL: stretched band (thinner, redder) until it snaps; then two short ends that spring back towards their bones
    scene.updateMatrixWorld(true);
    aclF.getWorldPosition(pa); aclT.getWorldPosition(pb);
    aclU.uniforms.uHot.value = Math.min(1, .6 + .4 * shift + snap);
    const r = 4.6 * (1 - .35 * shift) * (1 - snap) + 3.4 * snap;
    mid.copy(pa).lerp(pb, .52);
    if (snap < .02) {
      place(aclA, pa, pb, r); aclB.visible = false;
    } else {
      aclB.visible = true;
      const recoil = .5 - .22 * snap;                            // each end pulls back towards its bone
      endA.copy(pa).lerp(pb, recoil); endB.copy(pb).lerp(pa, recoil);
      place(aclA, pa, endA, r); place(aclB, pb, endB, r);
    }
    // frayed fibres at both torn ends
    for (let i = 0; i < FIB; i++) {
      const e = i % 2 ? endA : endB, d = fibDir[i];
      tmp.copy(e).addScaledVector(d, 2.5 + 3.5 * snap);
      fibPos.set([e.x, e.y, e.z, tmp.x, tmp.y, tmp.z], i * 6);
    }
    fibGeo.attributes.position.needsUpdate = true; fibMat.opacity = snap > .02 ? .9 * snap : 0;
    flash.position.copy(mid); flash.material.opacity = fl; flash.scale.setScalar(18 + 52 * fl);
    // PCL (context): pale, behind the ACL
    pclF.getWorldPosition(pa); pclT.getWorldPosition(pb); place(pcl, pa, pb, 3.6);
    arrMat.opacity = .85 * sm(2.7, 3.0, u) * back;
    halo.material.opacity = .32 + .12 * Math.sin(t * 1.4);
    // camera: outer side, turned a little to the front (front of the knee on the left), gently swaying
    const fitW = 118, fitH = 138, tanF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(fitH / 2 / tanF, fitW / 2 / tanF / camera.aspect);
    knee.rotation.y = -1.3 + Math.sin(t * .3) * .06;
    const el = .12;
    camera.position.set(0, Math.sin(el) * dist, Math.cos(el) * dist); camera.lookAt(0, 6, 0);
    // readout: how far the shin bone has slid forwards
    const mm = Math.round(SHIFT * shift);
    if (mmEl && mm !== lastMm) { mmEl.textContent = mm; lastMm = mm; }
    const phase = u < .3 ? 0 : u < 1.5 ? 1 : u < 2.8 ? 2 : u < 3.85 ? 3 : u < 5.8 ? 4 : 0;
    if (phase !== lastPhase) { steps.forEach((s) => s.classList.toggle("is-on", +s.getAttribute("data-phase") <= phase && phase > 0)); root.classList.toggle("is-torn", phase === 4); lastPhase = phase; }
  }

  /* ---------- loop, only while on screen ---------- */
  const clock = new THREE.Clock(); let raf = 0, t = 0, visible = true, shown = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame() {
    raf = 0; if (!visible || document.hidden) return;
    t += Math.min(.1, clock.getDelta());
    size(); pose(reduced ? 4.6 : t); renderer.render(scene, camera);
    if (!shown) { shown = true; root.classList.add("is-3d"); }
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  if (/[?&]msc-debug\b/.test(location.search)) window.__aclAt = (u) => { size(); pose(u); renderer.render(scene, camera); };
  const start = () => { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "60px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
