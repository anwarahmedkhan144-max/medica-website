/* Medica — scroll-driven 3D knee hero: three.js scene (ES module, lazy-loaded by knee-hero.js).

   Model: runner.glb = "Man Base Mesh (rigged)" by Grab3D, CC0 1.0 (public domain, no attribution needed;
   https://grab3d.com/models/characters/man-base-character/ — AI-assisted origin, see runner-LICENSE.txt).
   Compressed with gltf-transform (meshopt + simplify), 11.4 MB -> 1.2 MB. It contains a "run" clip (in place).

   Story: the real runner jogs in place -> slows into a stride pose while the camera moves to the right knee ->
   a scan line rises and everything below it becomes an X-ray with a skeleton (built onto the model's own bones,
   so it moves with the body) -> close to the joint, parts are named one by one -> camera eases back.

   three.js r160 (MIT) via jsDelivr "+esm" so GLTFLoader and the core share one copy. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js/+esm";
import { MeshoptDecoder } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/meshopt_decoder.module.js/+esm";
import { fitKneeBones } from "./knee-bones.js";   // real CT femur / tibia+fibula / patella (NIH 3D, CC0)

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const easeIO = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;
const STRIDE_T = 0.60;   // run-clip time of the pose the runner settles into for the knee close-up (right leg supporting)

/* ---------- shaders ---------- */
const VERT = `
  varying vec3 vN; varying vec3 vW; varying vec3 vV;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
// X-ray "soft tissue" for the skinned body (only drawn below the scan line)
const XRAY_VERT = `
  #include <common>
  #include <skinning_pars_vertex>
  varying vec3 vN; varying vec3 vW; varying vec3 vV;
  void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 w = modelMatrix * vec4(transformed, 1.0);
    vW = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const XRAY_FRAG = `
  uniform vec3 uDeep; uniform vec3 uGlow; uniform float uScanY; uniform float uSkin;
  varying vec3 vN; varying vec3 vW; varying vec3 vV;
  void main(){
    if (vW.y > uScanY) discard;
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
    float band = 1.0 - smoothstep(0.0, 0.012, abs(vW.y - uScanY));
    vec3 c = mix(uDeep, uGlow, f) + band * vec3(.6, .9, 1.);
    gl_FragColor = vec4(c, ((0.05 + f * 0.6) * uSkin) + band);
  }`;
// bones and joint parts (only drawn below the scan line)
const BONE_FRAG = `
  uniform vec3 uCore; uniform vec3 uGlow; uniform float uScanY; uniform float uOn; uniform float uPulse;
  varying vec3 vN; varying vec3 vW; varying vec3 vV;
  void main(){
    if (vW.y > uScanY) discard;
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
    vec3 c = (mix(uCore * 0.35, uGlow, f) + uCore * 0.1) * uPulse;
    gl_FragColor = vec4(c, (0.18 + 0.62 * f) * uOn);
  }`;
const PT_VERT = `
  attribute float aSeed; uniform float uTime; uniform float uSize; uniform float uPR; varying float vA;
  void main(){
    vec3 p = position + vec3(sin(uTime * .6 + aSeed * 6.3), cos(uTime * .5 + aSeed * 4.1), sin(uTime * .4 + aSeed * 2.7)) * 0.9;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vA = .55 + .45 * sin(uTime * 1.7 + aSeed * 9.0);
    gl_PointSize = uSize * uPR / max(.05, -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;
const PT_FRAG = `uniform vec3 uGlow; uniform float uOn; varying float vA;
  void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(uGlow + .25, smoothstep(.5, .0, d) * uOn * vA); }`;

export async function mount(root) {
  const canvas = root.querySelector(".msc-knee__canvas");
  const stage = root.querySelector(".msc-knee__stage");
  const base = new URL(root.getAttribute("data-assets") || "", document.baseURI).href;
  const mobileish = () => (root.clientWidth || innerWidth) < 820;
  const LOW = mobileish() || matchMedia("(pointer: coarse)").matches;
  const seg = LOW ? { cap: 5, rad: 10, sph: 14 } : { cap: 8, rad: 16, sph: 22 };
  const DEBUG = /[?&]msc-debug\b/.test(location.search);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !LOW, powerPreference: "default" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 60);

  // lights: soft key + blue brand rim lights (the hero stays on its navy background)
  scene.add(new THREE.HemisphereLight(0xcfe9ff, 0x0b2a45, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(1.5, 2.5, 3); scene.add(key);
  const rimA = new THREE.DirectionalLight(0x00a4ef, 3.2); rimA.position.set(-3, 2, -2.5); scene.add(rimA);
  const rimB = new THREE.DirectionalLight(0x4cc0f2, 2.2); rimB.position.set(3, 1, -2); scene.add(rimB);

  /* ---------- load the runner ---------- */
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [gltf, bonesGltf] = await Promise.all([loader.loadAsync(base + "runner.glb"), loader.loadAsync(base + "knee-bones.glb")]);
  const model = gltf.scene;
  scene.add(model);
  let skinned = null;
  model.traverse((o) => { if (o.isSkinnedMesh && !skinned) skinned = o; if (o.isMesh) o.frustumCulled = false; });
  if (!skinned) throw new Error("runner.glb has no skinned mesh");
  const bone = (n) => model.getObjectByName(n);
  const B = { hips: bone("Hips"), rThigh: bone("RightUpLeg"), rShin: bone("RightLeg"), rFoot: bone("RightFoot"), head: bone("Head"), headFront: bone("headfront") };
  model.updateMatrixWorld(true);

  // the figure's facing direction (head -> headfront) and its right side, at rest
  const wp = (o) => o.getWorldPosition(new THREE.Vector3());
  const front = wp(B.headFront).sub(wp(B.head)).setY(0).normalize();
  const UP = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(front, UP).normalize();
  const toLocal = (b, worldDir) => worldDir.clone().applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert());

  /* ---------- uniforms + materials ---------- */
  const U = { uScanY: { value: -10 }, uSkin: { value: 1 }, uOn: { value: 0 }, uTime: { value: 0 } };
  // real skin: everything below the scan line is cut away (the X-ray layer takes over there)
  const skinMat = skinned.material;
  skinMat.onBeforeCompile = (sh) => {
    sh.uniforms.uScanY = U.uScanY;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vMscY;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvMscY = (modelMatrix * vec4(transformed, 1.0)).y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vMscY;\nuniform float uScanY;")
      .replace("void main() {", "void main() {\n  if (vMscY < uScanY) discard;");
  };
  skinMat.needsUpdate = true;
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const xrayMat = new THREE.ShaderMaterial({ ...add, vertexShader: XRAY_VERT, fragmentShader: XRAY_FRAG,
    uniforms: { uDeep: { value: new THREE.Color(0x154c79) }, uGlow: { value: new THREE.Color(0x00a4ef) }, uScanY: U.uScanY, uSkin: U.uSkin } });
  const boneMat = new THREE.ShaderMaterial({ ...add, vertexShader: VERT, fragmentShader: BONE_FRAG,
    uniforms: { uCore: { value: new THREE.Color(0xdcefff) }, uGlow: { value: new THREE.Color(0x7fd3f7) }, uScanY: U.uScanY, uOn: U.uOn, uPulse: { value: 1 } } });
  const pulse = { value: 1 };
  const glowMat = new THREE.ShaderMaterial({ ...add, vertexShader: VERT, fragmentShader: BONE_FRAG,
    uniforms: { uCore: { value: new THREE.Color(0x00a4ef) }, uGlow: { value: new THREE.Color(0x9fe6ff) }, uScanY: U.uScanY, uOn: U.uOn, uPulse: pulse } });

  // X-ray layer: a second skinned mesh sharing the same geometry and skeleton
  const xray = new THREE.SkinnedMesh(skinned.geometry, xrayMat);
  xray.bind(skinned.skeleton, skinned.bindMatrix);
  xray.frustumCulled = false; xray.renderOrder = 2;
  skinned.parent.add(xray);
  xray.position.copy(skinned.position); xray.quaternion.copy(skinned.quaternion); xray.scale.copy(skinned.scale);

  /* ---------- skeleton built onto the model's own bones (units: bone-local cm) ---------- */
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const capsule = (r, a, b, mat) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(.01, len - 2 * r), seg.cap, seg.rad), mat);
    m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.renderOrder = 3; return m;
  };
  const sphere = (r, p, s, mat, parent) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg.sph, Math.round(seg.sph * .7)), mat);
    m.position.copy(p); if (s) m.scale.set(s[0], s[1], s[2]); m.renderOrder = 3; parent.add(m); return m;
  };
  const LIMBS = [ // [bone, radius]: a bone shape from the joint to its child joint
    ["LeftFoot", 1.5], ["RightFoot", 1.5],          // thigh + shin bones: real CT bones, added below
    ["Spine02", 2.0], ["Spine01", 2.0], ["Spine", 1.8], ["neck", 1.4],
    ["LeftShoulder", 1.0], ["LeftArm", 1.6], ["LeftForeArm", 1.2], ["RightShoulder", 1.0], ["RightArm", 1.6], ["RightForeArm", 1.2]
  ];
  for (const [name, r] of LIMBS) {
    const b = bone(name); if (!b) continue;
    const child = b.children.find((c) => c.isBone && !/front|end/i.test(c.name)); if (!child) continue;
    const tip = child.position.clone();
    const shaft = capsule(r, V(0, 0, 0).addScaledVector(tip, .08), tip.clone().multiplyScalar(.92), boneMat); b.add(shaft);
  }
  if (B.head) sphere(9, V(0, 11, 1.5), [1, 1.15, 1.1], boneMat, B.head);              // skull
  const ribs = bone("Spine01"); if (ribs) sphere(14, V(0, 8, 0), [1, 1.1, .75], boneMat, ribs); // rib cage
  if (B.hips) sphere(13, V(0, -4, 0), [1.15, .6, .7], boneMat, B.hips);                 // pelvis

  /* ---------- detailed right knee (thigh = femur end, shin = tibia top), placed at rest pose ---------- */
  const thighLen = (B.rShin.position.length());
  const fL = toLocal(B.rThigh, front), rL = toLocal(B.rThigh, right);      // front / outer directions in thigh space
  const sF = toLocal(B.rShin, front), sR = toLocal(B.rShin, right);
  const kneeT = B.rShin.position.clone();                                    // knee joint in thigh space
  const at = (o, f, r, along) => o.clone().addScaledVector(fL, f).addScaledVector(rL, r).add(V(0, along, 0));
  const glow = [];
  // real CT bones (femur, tibia + fibula, patella) on both legs; the left leg uses a mirrored copy of the scan
  fitKneeBones(THREE, bonesGltf.scene, { thigh: B.rThigh, shin: B.rShin, foot: B.rFoot, front, material: boneMat });
  const lThigh = bone("LeftUpLeg"), lShin = bone("LeftLeg"), lFoot = bone("LeftFoot");
  if (lThigh && lShin && lFoot) fitKneeBones(THREE, bonesGltf.scene, { thigh: lThigh, shin: lShin, foot: lFoot, front, material: boneMat, mirror: true });
  // cartilage caps on the femoral condyles (soft tissue, not in a CT bone scan)
  for (const s of [-1, 1]) glow.push(sphere(3.8, at(kneeT, -.5, 2.4 * s, -2.4), [1.04, .5, 1.18], glowMat, B.rThigh));
  const atS = (f, r, along) => V(0, along, 0).addScaledVector(sF, f).addScaledVector(sR, r);
  // menisci
  for (const s of [-1, 1]) {
    const men = new THREE.Mesh(new THREE.TorusGeometry(2.2, .6, 8, 24, Math.PI * 1.7), glowMat);
    men.position.copy(atS(0, 2.4 * s, .8)); men.rotation.x = Math.PI / 2; men.rotation.z = s > 0 ? Math.PI * .65 : -Math.PI * .35; men.renderOrder = 4;
    B.rShin.add(men); glow.push(men);
  }
  // ligaments: cruciates across the joint, collaterals on each side
  const lig = (a, b) => { const m = capsule(.45, a, b, glowMat); m.renderOrder = 4; B.rShin.add(m); glow.push(m); };
  lig(atS(-1, 1.2, -2.4), atS(1, -1, 1.2)); lig(atS(1, -1.2, -2.4), atS(-1.2, 1, 1.2));
  lig(atS(0, -5.4, -4), atS(0, -5, 5)); lig(atS(0, 5.6, -4), atS(-.5, 4.8, 5));

  // label anchors (Object3D markers that move with the bones)
  const marker = (parent, pos) => { const o = new THREE.Object3D(); o.position.copy(pos); parent.add(o); return o; };
  const anchors = {
    femur: marker(B.rThigh, kneeT.clone().multiplyScalar(.62).addScaledVector(fL, 1.5)),
    patella: marker(B.rShin, atS(7.4, 0, -1.2)),
    cartilage: marker(B.rThigh, at(kneeT, 1.5, -3.6, -2.4)),
    meniscus: marker(B.rShin, atS(1.6, 4.6, .8)),
    ligaments: marker(B.rShin, atS(0, -5.4, 1))
  };

  /* ---------- cell / PRP particles around the joint (shin space, cm) ---------- */
  const N = LOW ? 140 : 300, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const u = Math.random() * Math.PI * 2, v = Math.acos(2 * Math.random() - 1), r = Math.cbrt(Math.random());
    pos[i * 3] = Math.sin(v) * Math.cos(u) * 7.5 * r; pos[i * 3 + 1] = Math.cos(v) * 5 * r; pos[i * 3 + 2] = Math.sin(v) * Math.sin(u) * 6.5 * r;
    seed[i] = Math.random();
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); pg.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const ptU = { uTime: U.uTime, uSize: { value: 2.6 }, uPR: { value: renderer.getPixelRatio() }, uGlow: { value: new THREE.Color(0x00a4ef) }, uOn: { value: 0 } };
  const points = new THREE.Points(pg, new THREE.ShaderMaterial({ vertexShader: PT_VERT, fragmentShader: PT_FRAG, uniforms: ptU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  points.frustumCulled = false; points.renderOrder = 5; B.rShin.add(points);

  /* ---------- animation: run in place, then settle into one stride pose ---------- */
  const mixer = new THREE.AnimationMixer(model);
  const clip = gltf.animations.find((a) => /run/i.test(a.name)) || gltf.animations[0];
  const run = mixer.clipAction(clip); run.play();
  const hold = mixer.clipAction(clip.clone()); hold.play(); hold.timeScale = 0; hold.time = STRIDE_T; hold.setEffectiveWeight(0);
  mixer.update(0);

  /* ---------- measurements (after the first pose) ---------- */
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(skinned, true);
  const bodyH = box.max.y - box.min.y, bodyMid = (box.min.y + box.max.y) / 2;
  const kneeRest = wp(B.rShin);
  const scanFrom = kneeRest.y - .28, scanTo = kneeRest.y + .32;

  /* ---------- camera path: [progress, distance, azimuth (0 = front, + = figure's right), elevation, knee focus 0..1] ---------- */
  const KEYS = () => [
    [0.00, mobileish() ? 5.6 : 4.5, .85, .04, 0],
    [0.25, 1.15, .95, .16, 1],
    [0.50, .85, .75, .10, 1],
    [0.66, .62, .25, .05, 1],
    [0.80, .58, -.25, .06, 1],
    [1.00, 1.7, .7, .18, .55]
  ];
  let keys = KEYS();
  const tgt = new THREE.Vector3(), smoothKnee = kneeRest.clone(), camDir = new THREE.Vector3();
  const pathAt = (p) => {
    let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], t = easeIO(Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0]))));
    return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t), lerp(a[4], b[4], t)];
  };

  /* ---------- HTML overlays (labels + scan line) ---------- */
  const LABELS = [["femur", .52, -96], ["patella", .56, -48], ["cartilage", .60, 0], ["meniscus", .64, 48], ["ligaments", .68, 96]];
  const tags = {}, lines = {}, dots = {};
  const svg = root.querySelector(".msc-knee__lines");
  if (svg) svg.textContent = "";
  LABELS.forEach(([k]) => {
    tags[k] = root.querySelector('[data-msc-label="' + k + '"]');
    if (svg) {
      lines[k] = document.createElementNS("http://www.w3.org/2000/svg", "line"); svg.appendChild(lines[k]);
      dots[k] = document.createElementNS("http://www.w3.org/2000/svg", "circle"); dots[k].setAttribute("r", "2.5"); svg.appendChild(dots[k]);
    }
  });
  const scanEl = root.querySelector(".msc-knee__scan");
  let W = 1, H = 1;
  const v3 = new THREE.Vector3();
  const project = (world) => { v3.copy(world).project(camera); return [(v3.x * .5 + .5) * W, (-v3.y * .5 + .5) * H, v3.z]; };

  function resize() {
    W = stage.clientWidth || innerWidth; H = stage.clientHeight || innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    if (mobileish()) camera.setViewOffset(W, H, 0, H * .16, W, H);
    else camera.setViewOffset(W, H, -W * .16, 0, W, H);
    camera.updateProjectionMatrix();
    keys = KEYS();
    ptU.uPR.value = renderer.getPixelRatio();
    if (svg) svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  }

  let ready = false, lastT = 0;
  function render(p, t) {
    const dt = Math.min(.05, Math.max(0, t - (lastT || t))); lastT = t;
    U.uTime.value = t;
    // running -> stride pose (scroll back up and he runs again)
    const still = sm(.06, .2, p);
    run.setEffectiveWeight(1 - still); hold.setEffectiveWeight(still);
    mixer.update(dt * (1 - still * .9));
    model.updateMatrixWorld(true);

    // camera follows the (moving) right knee, smoothed so the running bob doesn't shake it
    const knee = wp(B.rShin);
    smoothKnee.lerp(knee, Math.min(1, dt * 6) || 1);
    const [dist, az, el, focus] = pathAt(p);
    tgt.set(0, bodyMid, 0).lerp(smoothKnee, focus);
    camDir.copy(front).multiplyScalar(Math.cos(az)).addScaledVector(right, Math.sin(az)).normalize();
    camera.position.copy(tgt).addScaledVector(camDir, dist * Math.cos(el)).addScaledVector(UP, dist * Math.sin(el));
    camera.lookAt(tgt); camera.updateMatrixWorld();

    // scan line rises through the knee; below it = X-ray soft tissue + skeleton
    const s = (p - .25) / .25;
    U.uScanY.value = p < .25 ? -10 : lerp(scanFrom, scanTo, easeIO(Math.min(1, s)));
    U.uOn.value = sm(.24, .3, p);
    U.uSkin.value = 1 - .5 * sm(.5, .6, p);
    pulse.value = .8 + .35 * sm(.55, .65, p) + Math.sin(t * (p > .82 ? 1.2 : 2.4)) * .12;
    ptU.uOn.value = sm(.55, .62, p) * (1 - .5 * sm(.85, .95, p));
    renderer.render(scene, camera);

    if (scanEl) {
      const y = project(v3.set(smoothKnee.x, U.uScanY.value, smoothKnee.z))[1];
      scanEl.style.setProperty("--msc-scan-y", y.toFixed(1) + "px");
      scanEl.style.opacity = (sm(.25, .27, p) * (1 - sm(.48, .5, p))).toFixed(3);
    }
    const mob = mobileish(), k = mob ? .62 : 1;
    const [kx, ky] = project(smoothKnee);
    const colX = Math.min(W - (mob ? 104 : 150), kx + (mob ? 78 : 170));
    LABELS.forEach(([name, from, dy]) => {
      const tag = tags[name]; if (!tag) return;
      const o = sm(from, from + .03, p) * (1 - sm(.8, .83, p));
      const [ax, ay, az2] = project(wp(anchors[name]));
      const vis = o > .01 && az2 < 1;
      const lx = colX, ly = ky + dy * k, th = tag.offsetHeight || 26;
      tag.style.opacity = vis ? o.toFixed(3) : 0;
      tag.style.transform = "translate(" + lx.toFixed(1) + "px," + (ly - th / 2).toFixed(1) + "px)";
      if (lines[name]) {
        lines[name].setAttribute("x1", ax.toFixed(1)); lines[name].setAttribute("y1", ay.toFixed(1));
        lines[name].setAttribute("x2", lx.toFixed(1)); lines[name].setAttribute("y2", ly.toFixed(1));
        lines[name].style.opacity = dots[name].style.opacity = vis ? o.toFixed(3) : 0;
        dots[name].setAttribute("cx", ax.toFixed(1)); dots[name].setAttribute("cy", ay.toFixed(1));
      }
    });
    if (!ready) { ready = true; root.classList.add("msc-knee--ready"); }
  }

  function dispose() {
    mixer.stopAllAction();
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      mats.forEach((m) => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); });
    });
    renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss();
    root.classList.remove("msc-knee--ready");
    if (svg) svg.textContent = "";
  }
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); root.classList.remove("msc-knee--ready"); root.classList.add("msc-knee--poster"); }, { once: true });

  /* QA helpers, only with ?msc-debug:
     __mscKneePoster("body"|"xray") -> { url, kx, ky }   poster rendered from this scene (3:4, same framing as stage 0)
     __mscKneeFrame(p)              -> image URL of the frame at progress p */
  if (DEBUG) {
    window.__mscKneePoster = (mode = "body") => {
      const pr = renderer.getPixelRatio();
      renderer.setPixelRatio(1); renderer.setSize(720, 960, false);
      const cam = new THREE.PerspectiveCamera(30, 720 / 960, .01, 60);
      const d = 4.5, az = .85, el = .04;
      const dir = front.clone().multiplyScalar(Math.cos(az)).addScaledVector(right, Math.sin(az)).normalize();
      const c = V(0, bodyMid, 0);
      cam.position.copy(c).addScaledVector(dir, d * Math.cos(el)).addScaledVector(UP, d * Math.sin(el)); cam.lookAt(c); cam.updateMatrixWorld();
      run.time = 0; run.setEffectiveWeight(1); hold.setEffectiveWeight(0); mixer.update(0); model.updateMatrixWorld(true); // same pose for both posters
      U.uScanY.value = mode === "xray" ? scanTo : -10; U.uOn.value = mode === "xray" ? 1 : 0; U.uSkin.value = 1; ptU.uOn.value = 0;
      renderer.render(scene, cam);
      const url = canvas.toDataURL("image/webp", .82);
      const kp = wp(B.rShin).project(cam);
      renderer.setPixelRatio(pr); resize();
      return { url, kx: +((kp.x * .5 + .5) * 100).toFixed(1), ky: +((-kp.y * .5 + .5) * 100).toFixed(1) };
    };
    window.__mscKneeFrame = (p) => { lastT = 0; render(p, performance.now() / 1000); return canvas.toDataURL("image/jpeg", .85); }; // lastT=0 -> camera snaps
    window.__mscKneeHold = (time) => { hold.time = time; };   // try other stride poses
  }

  resize();
  return { render, resize, dispose };
}
