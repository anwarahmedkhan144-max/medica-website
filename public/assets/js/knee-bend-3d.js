/* "Bends and straightens" card: the same leg shown twice, side by side, bending 135° -> 0° -> 135°.
   Left  = the real-looking leg (textured model).   Right = X-ray view with the knee bones, moving in sync.
   Model: assets/knee-hero/runner.glb ("Man Base Mesh (rigged)" by Grab3D, CC0 1.0, see runner-LICENSE.txt).
   Lazy-loaded by condition.js when the card scrolls near; renders only while the card is on screen.
   three.js r160 (MIT) via jsDelivr "+esm". */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js/+esm";
import { MeshoptDecoder } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/meshopt_decoder.module.js/+esm";
import { fitKneeBones } from "../knee-hero/knee-bones.js";   // real CT bones (NIH 3D, CC0)

const D2R = Math.PI / 180;
const easeIO = (t) => .5 - .5 * Math.cos(Math.PI * t);   // gentle sine ease: starts and stops softly, no sudden pick-up
// bent hold -> straighten -> straight hold -> bend back (seconds); 135° -> 0° by default,
// or the range of the photo frames (.cd-bend__frames img[data-a]) when the card uses real photos
const makeCycle = (hi, lo) => [[0.6, hi, hi], [2.6, hi, lo], [0.6, lo, lo], [2.6, lo, hi]];
const angleAt = (cycle, t) => {
  const len = cycle.reduce((s, c) => s + c[0], 0);
  let u = t % len;
  for (const [d, a, b] of cycle) { if (u <= d) return a + (b - a) * easeIO(u / d); u -= d; }
  return cycle[0][1];
};

const VERT = `varying vec3 vN; varying vec3 vV;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w; }`;
const XRAY_VERT = `#include <common>
  #include <skinning_pars_vertex>
  varying vec3 vN; varying vec3 vV;
  void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 w = modelMatrix * vec4(transformed, 1.0);
    vN = normalize(mat3(modelMatrix) * objectNormal); vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w; }`;
const RIM_FRAG = `uniform vec3 uA; uniform vec3 uB; uniform float uAlpha; uniform float uBase; varying vec3 vN; varying vec3 vV;
  void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.8); gl_FragColor = vec4(mix(uA, uB, f), (uBase + f) * uAlpha); }`;

export async function mount(el) {
  const canvas = el.querySelector("canvas");
  const readout = el.querySelectorAll("[data-angle]");
  const modelUrl = new URL(el.getAttribute("data-model"), document.baseURI).href;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, .01, 20);
  scene.add(new THREE.HemisphereLight(0xdff1ff, 0x0b2a45, 1.2));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2, 2.5, 2); scene.add(key);
  const rim = new THREE.DirectionalLight(0x00a4ef, 3); rim.position.set(-2, 1.5, -2); scene.add(rim);
  // layers: 1 = real leg (left pane), 2 = X-ray + bones (right pane); lights on both
  scene.traverse((o) => { if (o.isLight) { o.layers.enable(1); o.layers.enable(2); } });

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [gltf, bonesGltf] = await Promise.all([loader.loadAsync(modelUrl), loader.loadAsync(new URL("knee-bones.glb", modelUrl).href)]);
  const model = gltf.scene; scene.add(model);
  let skin = null; model.traverse((o) => { if (o.isSkinnedMesh && !skin) skin = o; if (o.isMesh) o.frustumCulled = false; });
  skin.layers.set(1);
  const bone = (n) => model.getObjectByName(n);
  const B = { hips: bone("Hips"), thigh: bone("RightUpLeg"), shin: bone("RightLeg"), foot: bone("RightFoot"), lThigh: bone("LeftUpLeg"), head: bone("Head"), headFront: bone("headfront") };
  model.updateMatrixWorld(true);
  const wp = (o) => o.getWorldPosition(new THREE.Vector3());
  const UP = new THREE.Vector3(0, 1, 0);
  const front = wp(B.headFront).sub(wp(B.head)).setY(0).normalize();
  const right = new THREE.Vector3().crossVectors(front, UP).normalize();

  // X-ray copy of the body for the right pane
  const xray = new THREE.SkinnedMesh(skin.geometry, new THREE.ShaderMaterial({
    vertexShader: XRAY_VERT, fragmentShader: RIM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uA: { value: new THREE.Color(0x154c79) }, uB: { value: new THREE.Color(0x00a4ef) }, uAlpha: { value: .8 }, uBase: { value: .08 } } }));
  xray.bind(skin.skeleton, skin.bindMatrix); xray.frustumCulled = false; xray.layers.set(2);
  skin.parent.add(xray); xray.position.copy(skin.position); xray.quaternion.copy(skin.quaternion); xray.scale.copy(skin.scale);

  // the other leg would sit right behind the bending one in a side view: fold it out of sight
  if (B.lThigh) B.lThigh.scale.setScalar(.001);

  /* ---------- knee bones on the right leg (bone-local cm, placed at rest pose) ---------- */
  const boneMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: RIM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uA: { value: new THREE.Color(0xbfe4ff) }, uB: { value: new THREE.Color(0xffffff) }, uAlpha: { value: .75 }, uBase: { value: .22 } } });
  const glowMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: RIM_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uA: { value: new THREE.Color(0x00a4ef) }, uB: { value: new THREE.Color(0x9fe6ff) }, uAlpha: { value: .9 }, uBase: { value: .3 } } });
  const toLocal = (b, dir) => dir.clone().applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert());
  const mesh = (geo, mat, parent, pos, quat, scale) => { const m = new THREE.Mesh(geo, mat); m.layers.set(2); m.position.copy(pos); if (quat) m.quaternion.copy(quat); if (scale) m.scale.set(...scale); parent.add(m); return m; };
  const shaft = (parent, r1, r2, a, b) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    return mesh(new THREE.CylinderGeometry(r1, r2, len, 20), boneMat, parent, a.clone().addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  };
  const ball = (parent, r, pos, scale, mat = boneMat) => mesh(new THREE.SphereGeometry(r, 24, 16), mat, parent, pos, null, scale);
  const kneeT = B.shin.position.clone(), footS = B.foot.position.clone();
  const fT = toLocal(B.thigh, front), rT = toLocal(B.thigh, right), fS = toLocal(B.shin, front), rS = toLocal(B.shin, right);
  const T = (f, r, y) => new THREE.Vector3(0, y, 0).addScaledVector(fT, f).addScaledVector(rT, r);
  const S = (f, r, y) => new THREE.Vector3(0, y, 0).addScaledVector(fS, f).addScaledVector(rS, r);
  // real femur, tibia + fibula and patella from a CT scan, fitted onto the thigh / shin at rest pose
  fitKneeBones(THREE, bonesGltf.scene, { thigh: B.thigh, shin: B.shin, foot: B.foot, front, material: boneMat, layer: 2 });
  // cartilage and menisci are soft tissue (not in a CT bone scan): drawn as glowing shapes
  for (const s of [-1, 1]) ball(B.thigh, 3.8, T(-.4, 2.5 * s, kneeT.y - 2.3), [1.04, .45, 1.18], glowMat);
  for (const s of [-1, 1]) {
    const men = mesh(new THREE.TorusGeometry(2.2, .6, 8, 24, Math.PI * 1.7), glowMat, B.shin, S(0, 2.4 * s, .8));
    men.rotation.x = Math.PI / 2;
  }

  /* ---------- pose: thigh forward (seated), knee angle animated ---------- */
  const restT = B.thigh.quaternion.clone(), restS = B.shin.quaternion.clone();
  const qWorldRot = (b, rest, axisWorld, ang) => {      // rotate a bone about a world axis, from its rest pose
    b.quaternion.copy(rest); b.updateMatrixWorld(true);
    const pq = b.parent.getWorldQuaternion(new THREE.Quaternion());
    const wq = pq.clone().multiply(rest);
    const r = new THREE.Quaternion().setFromAxisAngle(axisWorld, ang);
    b.quaternion.copy(pq.invert().multiply(r.multiply(wq)));
  };
  // pick the rotation signs that move the knee forward (hip flexion) and the foot backward (knee flexion)
  const hipSign = (() => { qWorldRot(B.thigh, restT, right, .5); model.updateMatrixWorld(true); const s = wp(B.shin).sub(wp(B.thigh)).dot(front) > 0 ? 1 : -1; B.thigh.quaternion.copy(restT); return s; })();
  const HIP = 80 * D2R * hipSign;
  qWorldRot(B.thigh, restT, right, HIP); model.updateMatrixWorld(true);
  const kneeSign = (() => { qWorldRot(B.shin, restS, right, .5); model.updateMatrixWorld(true); const s = wp(B.foot).sub(wp(B.shin)).dot(front) < 0 ? 1 : -1; B.shin.quaternion.copy(restS); return s; })();
  // knee angle a: 0° = straight leg (in line with the thigh), 135° = fully bent
  const setKnee = (deg) => { qWorldRot(B.thigh, restT, right, HIP); model.updateMatrixWorld(true); qWorldRot(B.shin, restS, right, deg * D2R * kneeSign); model.updateMatrixWorld(true); };

  // framing: centre on the region swept by the shin, seen from the leg's outer side
  setKnee(135); const p135 = wp(B.foot), knee = wp(B.shin); setKnee(0); const p0 = wp(B.foot);
  const thighMid = knee.clone().lerp(wp(B.thigh), .45);   // only the lower half of the thigh: keeps the knee centred
  const box = new THREE.Box3().setFromPoints([thighMid, knee, p0, p135]); box.expandByScalar(.1);
  const centre = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());

  // "Real knee" pane: a real photo split at the knee (thigh fixed, lower leg turns about the knee).
  // Photo pixels (1016 x 672, measured): knee pivot (476, 172); the photo shows the knee bent 108°, so the lower leg turns by
  // (angle - 108°). The cut follows the crease behind the knee so the joint stays closed through the whole swing.
  const real = el.querySelector(".cd-bend__real");
  const thighImg = real && real.querySelector(".cd-bend__thigh"), shinImg = real && real.querySelector(".cd-bend__shin");
  const PIV = { x: 476, y: 172 }, A0 = 108, REACH = 500;           // REACH: knee to sole, in photo pixels
  let rs = 1, rx = 0, ry = 0;
  const placeReal = () => {
    if (!real) return;
    const pw = real.clientWidth || 1, ph = real.clientHeight || 1;
    // the whole swing fits: bent foot (135°) reaches ~0.83 x REACH behind the knee, the straight foot ~0.99 x REACH in front
    rs = Math.min(pw * .92 / (REACH * 1.82), ph * .78 / (REACH + 172));
    rx = pw * .04 + REACH * .83 * rs - PIV.x * rs;                  // knee placed so both extremes stay inside the pane
    ry = ph * .4 - PIV.y * rs;
    [thighImg, shinImg].forEach((im) => { im.style.width = im.getAttribute("width") + "px"; im.style.height = im.getAttribute("height") + "px"; });
    thighImg.style.transform = `translate(${rx.toFixed(1)}px,${ry.toFixed(1)}px) scale(${rs.toFixed(4)})`;
  };
  const turnReal = (deg) => {
    if (!real) return;
    shinImg.style.transform = `translate(${rx.toFixed(1)}px,${ry.toFixed(1)}px) scale(${rs.toFixed(4)}) translate(${PIV.x}px,${PIV.y}px) rotate(${(deg - A0).toFixed(2)}deg) translate(${-PIV.x}px,${-PIV.y}px)`;
  };

  // "Real knee" as photo frames (.cd-bend__frames img: data-a = knee bend in the photo, data-p = knee pivot in photo pixels,
  // data-cut = direction of the line across the knee, data-l = knee-to-ankle length in the photo).
  // Each photo is a finely divided, textured mesh drawn in the left half of this canvas. Every frame the mesh is bent at the
  // knee like skin: points on the thigh side stay put, points on the shin side turn about the knee by the needed angle, and
  // across a band around the knee the turn eases in gradually, so the leg flexes instead of breaking. The two photos nearest
  // the current angle are bent to the same angle and cross-faded in the middle of the swing.
  const frames = [...el.querySelectorAll(".cd-bend__frames img[data-a]")].sort((a, b) => a.dataset.a - b.dataset.a);
  const frameA = frames.map((f) => +f.dataset.a);
  // range: data-range="bent,straight" on .cd-bend__frames, else the spread of the photos, else 135° -> 0°
  const range = ((el.querySelector(".cd-bend__frames") || {}).dataset || {}).range;
  const [rHi, rLo] = range ? range.split(",").map(Number) : frames.length > 1 ? [Math.max(...frameA), Math.min(...frameA)] : [135, 0];
  const CYCLE = makeCycle(rHi, rLo);
  const layers = [];
  const W0 = frames.length ? +frames[0].getAttribute("width") : 1, H0 = frames.length ? +frames[0].getAttribute("height") : 1;
  const scene2 = new THREE.Scene(), cam2 = new THREE.OrthographicCamera(0, W0, 0, -H0, -10, 10);
  if (frames.length) {
    const tl = new THREE.TextureLoader(), SEG_X = 72, SEG_Y = 80, BAND = 52, JR1 = 70, JR2 = 165;
    const texs = await Promise.all(frames.map((f) => tl.loadAsync(new URL(f.getAttribute("src"), document.baseURI).href)));
    frames.forEach((f, i) => {
      const tex = texs[i]; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const [px, py] = f.dataset.p.split(",").map(Number), nA = (+f.dataset.cut - 90) * D2R;
      const nx = Math.cos(nA), ny = Math.sin(nA);                     // across the knee, pointing to the shin side
      // data-axes="thigh,shin": directions (deg, y down) from the knee to the hip and to the ankle in the photo
      const [aT, aS] = (f.dataset.axes || "").split(",").map(Number);
      const geo = new THREE.PlaneGeometry(W0, H0, SEG_X, SEG_Y);
      const pos = geo.attributes.position, n = pos.count, bx = new Float32Array(n), by = new Float32Array(n), w = new Float32Array(n);
      const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
      for (let v = 0; v < n; v++) {
        bx[v] = pos.getX(v) + W0 / 2; by[v] = H0 / 2 - pos.getY(v);    // photo pixel coordinates (y down)
        const rx = bx[v] - px, ry = by[v] - py;
        const lineW = smooth(((rx * nx + ry * ny) + BAND) / (2 * BAND));   // 0 = thigh side, 1 = lower-leg side of the knee line
        if (isNaN(aT) || isNaN(aS)) { w[v] = lineW; continue; }
        // around the knee the turn is shared out by angle, like a rounded joint: 0 along the thigh, 1 along the shin,
        // in between both behind the knee (the crease) and round the front (the kneecap), so nothing pinches or folds
        let phi = Math.atan2(ry, rx) / D2R; while (phi < aS) phi += 360; while (phi >= aS + 360) phi -= 360;
        const polarW = phi <= aT ? (aT - phi) / (aT - aS) : (phi - aT) / (aS + 360 - aT);
        const far = smooth((Math.hypot(rx, ry) - JR1) / (JR2 - JR1));      // further out, back to the knee line (thigh/torso stay still)
        w[v] = polarW * (1 - far) + lineW * far;
      }
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false });
      // soft fade on the photo's cut edges (torso top, left side) so the leg can sit centred in the pane
      mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.a *= smoothstep(0.0, 0.07, vMapUv.x) * smoothstep(1.0, 0.84, vMapUv.y);"); };
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; scene2.add(mesh);
      layers.push({ mesh, mat, pos, bx, by, w, n, a: +f.dataset.a, len: +f.dataset.l || 1, px, py, lastA: null, lastS: null });
      // which mesh points sit on the visible leg (opaque pixels) - used to fit the whole swing into the pane
      const cc = document.createElement("canvas"); cc.width = W0; cc.height = H0; const cg = cc.getContext("2d");
      cg.drawImage(tex.image, 0, 0, W0, H0); const pix = cg.getImageData(0, 0, W0, H0).data, solid = new Uint8Array(n);
      for (let v = 0; v < n; v++) { const x = Math.min(W0 - 1, Math.max(0, Math.round(bx[v]))), y = Math.min(H0 - 1, Math.max(0, Math.round(by[v]))); solid[v] = pix[(y * W0 + x) * 4 + 3] > 30 ? 1 : 0; }
      layers[layers.length - 1].solid = solid;
    });
  }
  const bend = (l, rot, scale) => {   // bend one photo mesh: rot (deg) and scale of the lower leg about the knee
    if (l.lastA === rot && l.lastS === scale) return;
    l.lastA = rot; l.lastS = scale;
    const { pos, bx, by, w, px, py } = l;
    for (let v = 0; v < l.n; v++) {
      const k = w[v], a = rot * k * D2R, c = Math.cos(a), s = Math.sin(a), sc = 1 + (scale - 1) * k;
      const dx = (bx[v] - px) * sc, dy = (by[v] - py) * sc;
      pos.setXY(v, px + c * dx - s * dy, -(py + s * dx + c * dy));
    }
    pos.needsUpdate = true;
  };
  // the area the leg needs over the whole swing (photo pixels, top-left anchored): bent, straight and halfway poses
  const need = { x: 1, y: 1 };
  layers.forEach((l) => {
    for (const deg of [rHi, rLo, (rHi + rLo) / 2]) {
      bend(l, deg - l.a, 1);
      for (let v = 0; v < l.n; v++) if (l.solid[v]) { need.x = Math.max(need.x, l.pos.getX(v)); need.y = Math.max(need.y, -l.pos.getY(v)); }
    }
    l.lastA = null;
  });  const showFrame = (deg) => {
    if (!layers.length) return;
    // segment between two neighbouring photos: the lower one fades out as the upper one fades in (middle of the swing only)
    let k = 0; while (k < layers.length - 2 && deg > layers[k + 1].a) k++;
    const lo = layers[k], hi = layers[Math.min(k + 1, layers.length - 1)];
    const t = hi === lo ? 0 : Math.min(1, Math.max(0, (deg - lo.a) / (hi.a - lo.a)));
    const len = lo.len + (hi.len - lo.len) * t;   // foreshortening: both photos get the same in-between lower-leg length
    const f = Math.min(1, Math.max(0, (t - .44) / .12)), sm = f * f * (3 - 2 * f);   // short hand-over: the feet differ between photos
    layers.forEach((l) => {
      const op = l === lo ? Math.min(1, 2 * (1 - sm)) : l === hi ? Math.min(1, 2 * sm) : 0;
      l.mat.opacity = op; l.mesh.visible = op > 0.001;
      l.mesh.renderOrder = l === hi ? 2 : 1;
      if (l.mesh.visible) bend(l, deg - l.a, len / l.len);
    });
  };  const photo = !!real || frames.length > 0;
  if (!/[?&]msc-debug/.test(location.search)) el._bendHold = null;
  let W = 1, H = 1;
  function resize() {
    placeReal();
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    renderer.setSize(W, H, false);
    camera.aspect = (W / 2) / H;
    const span = Math.max(size.y, (size.x + size.z) * .75 / camera.aspect);
    const dist = span / (2 * Math.tan(camera.fov * D2R / 2)) * 1.05;
    camera.position.copy(centre).addScaledVector(right, dist).addScaledVector(front, dist * .12);
    camera.lookAt(centre); camera.updateProjectionMatrix();
    // whole swing fits, centred in the pane (the photo's cut edges are faded, see onBeforeCompile)
    const fit = Math.min((W / 2) / (need.x * 1.06), H / (need.y * 1.06));
    const ox = ((W / 2) / fit - need.x) / 2, oy = (H / fit - need.y) / 2;
    cam2.left = -ox; cam2.right = (W / 2) / fit - ox; cam2.top = oy; cam2.bottom = -(H / fit - oy); cam2.updateProjectionMatrix();
  }

  // QA only (?msc-debug): el._bendSnap(angle) returns a PNG of the photo pane at that angle
  if (/[?&]msc-debug/.test(location.search)) el._bendSnap = (deg) => {
    showFrame(deg); renderer.setScissorTest(false); renderer.setViewport(0, 0, W / 2, H); renderer.clear(); renderer.render(scene2, cam2);
    const c = document.createElement("canvas"), pr = renderer.getPixelRatio(); c.width = Math.round(W / 2 * pr); c.height = Math.round(H * pr);
    const g = c.getContext("2d"); g.fillStyle = "#13406a"; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
    return c.toDataURL("image/png");
  };
  let running = true, raf = 0, t0 = performance.now();
  function frame(now) {
    raf = 0; if (!running) return;
    let a = reduce ? (frames.length ? frameA[Math.floor(frameA.length / 2)] : 90) : angleAt(CYCLE, (now - t0) / 1000);
    if (el._bendHold != null) a = el._bendHold;   // QA only: with ?msc-debug, el._bendHold = angle freezes the pose
    setKnee(a);
    turnReal(a);
    showFrame(a);
    readout.forEach((r) => (r.textContent = Math.round(a) + "°"));
    renderer.setScissorTest(true);
    if (!photo) { renderer.setViewport(0, 0, W / 2, H); renderer.setScissor(0, 0, W / 2, H); camera.layers.set(1); renderer.render(scene, camera); }
    else if (layers.length) { renderer.setViewport(0, 0, W / 2, H); renderer.setScissor(0, 0, W / 2, H); renderer.render(scene2, cam2); } // photo materials are not tone-mapped
    renderer.setViewport(W / 2, 0, W / 2, H); renderer.setScissor(W / 2, 0, W / 2, H); camera.layers.set(2); renderer.render(scene, camera);
    renderer.setScissorTest(false);
    el.classList.add("is-3d");
    if (!reduce) raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf && running) raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver((es) => { running = es[0].isIntersecting; if (running) start(); }, { rootMargin: "80px" });
  io.observe(el);
  addEventListener("resize", () => { resize(); start(); });
  resize(); start();
  return { dispose() { io.disconnect(); running = false; renderer.dispose(); } };
}
