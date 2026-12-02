/* "Bends and straightens" gauge (.cd-gauge[data-kneegauge]): a real 3D leg instead of the flat drawing.
   The rigged body (assets/knee-hero/runner.glb, Grab3D, CC0) seen from the side as clear glass, with the real CT knee
   bones (knee-bones.glb, NIH 3D, CC0) in ice blue and red, fibrous muscles (quadriceps, hamstring, calf, shin muscle).
   The gauge script (condition.js) owns the angle: it writes el._deg (0 = straight, 135 = fully bent) every frame and
   this module bends the knee to match. The knee sits exactly on the gauge's pivot (SVG point 250,150) and the lower leg
   is as long as the drawn one, so the arc, dot and degree readout stay in step with the real leg.
   Loaded lazily by condition.js; renders only while the card is on screen. three.js r160 (MIT) via jsDelivr "+esm". */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js/+esm";
import { MeshoptDecoder } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/meshopt_decoder.module.js/+esm";
import { fitKneeBones } from "../knee-hero/knee-bones.js";

const D2R = Math.PI / 180;
const SKIN_VERT = `
  #include <common>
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
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
// clear glass skin: bright rim, soft studio reflections; drawn as inner + outer surface for thickness
const GLASS_FRAG = `
  uniform float uBack;
  varying vec3 vN; varying vec3 vV;
  void main(){
    vec3 n = normalize(vN), v = normalize(vV); if (uBack > .5) n = -n;
    float ndv = abs(dot(n, v)), f = pow(1.0 - ndv, 3.0);
    vec3 r = reflect(-v, n);
    float env = smoothstep(.35, .95, r.y) * .7 + smoothstep(.82, .98, abs(r.x)) * .5 + pow(max(dot(r, normalize(vec3(-.6, 1., .8))), 0.), 28.) * 1.2;
    vec3 c = mix(vec3(.66, .84, 1.0), vec3(1.0), f) + env * vec3(.9, .97, 1.0);
    gl_FragColor = vec4(c, clamp((.04 + f * .8 + env * .3) * (uBack > .5 ? .5 : 1.0), 0., 1.));
  }`;
const VERT = `
  varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec2 vUv;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
// ice-blue glass bone, brightest around the knee
const BONE_FRAG = `
  uniform vec3 uKnee; uniform float uKR;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.5);
    vec3 p = vW * 30.0;
    float grain = .5 + .5 * sin(p.x * 3.1 + sin(p.y * 2.3)) * sin(p.y * 4.7 + sin(p.z * 2.9)) * sin(p.z * 3.7 + p.x);
    float d = length(vW - uKnee) / uKR, warm = exp(-d * d);
    vec3 ice = vec3(.62, .86, 1.0);
    vec3 c = mix(mix(ice * .6, ice, grain), vec3(.9, .98, 1.0), warm * .8);
    c = mix(c, vec3(1.0), f * .6);
    gl_FragColor = vec4(c, clamp(.3 + .5 * f + warm * .35 + grain * .06, 0., 1.));
  }`;
// muscle: red belly with fibre lines, coral edges, pale tendon ends
const MUSCLE_FRAG = `
  varying vec3 vN; varying vec3 vV; varying vec2 vUv;
  void main(){
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
    float s = .5 + .5 * sin(vUv.x * 6.2832 * 26.0 + sin(vUv.y * 9.0) * .8), fib = smoothstep(.72, 1.0, s);
    float belly = smoothstep(0.0, .28, vUv.y) * smoothstep(1.0, .72, vUv.y);
    vec3 c = mix(vec3(.92, .9, .9), mix(vec3(.78, .2, .22), vec3(1.0, .56, .46), clamp(f * .8 + fib * .45, 0., 1.)), belly);
    gl_FragColor = vec4(c, clamp((.2 + f * .5 + fib * .24 * belly) * (.35 + .65 * belly), 0., 1.));
  }`;

export async function mount(el) {
  const svg = el.querySelector("svg");
  const canvas = document.createElement("canvas");
  canvas.className = "cd-gauge__3d"; canvas.setAttribute("aria-hidden", "true");
  el.insertBefore(canvas, el.firstChild);
  const modelUrl = new URL(el.getAttribute("data-model"), document.baseURI).href;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, .01, 50);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [gltf, bonesGltf] = await Promise.all([loader.loadAsync(modelUrl), loader.loadAsync(new URL("knee-bones.glb", modelUrl).href)]);
  const model = gltf.scene; scene.add(model);
  let skin = null; model.traverse((o) => { if (o.isSkinnedMesh && !skin) skin = o; if (o.isMesh) o.frustumCulled = false; });
  const bone = (n) => model.getObjectByName(n);
  const B = { thigh: bone("RightUpLeg"), shin: bone("RightLeg"), foot: bone("RightFoot"), lThigh: bone("LeftUpLeg"), head: bone("Head"), headFront: bone("headfront") };
  model.updateMatrixWorld(true);
  const wp = (o) => o.getWorldPosition(new THREE.Vector3());
  const UP = new THREE.Vector3(0, 1, 0);
  const front = wp(B.headFront).sub(wp(B.head)).setY(0).normalize();
  const right = new THREE.Vector3().crossVectors(front, UP).normalize();
  if (B.lThigh) B.lThigh.scale.setScalar(.001);   // the other leg would sit behind this one in a side view
  const spine = bone("Spine") || (bone("Hips") && bone("Hips").children.find((c) => c.isBone && /spine/i.test(c.name)));
  if (spine) spine.scale.setScalar(.001);          // only the leg is shown: torso, arms and head fold away

  // glass skin (inner surface first, then outer)
  const glass = (back) => new THREE.ShaderMaterial({ vertexShader: SKIN_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false,
    side: back ? THREE.BackSide : THREE.FrontSide, uniforms: { uBack: { value: back ? 1 : 0 } } });
  skin.material = glass(false); skin.renderOrder = 3;
  const inner = new THREE.SkinnedMesh(skin.geometry, glass(true));
  inner.bind(skin.skeleton, skin.bindMatrix); inner.frustumCulled = false; inner.renderOrder = 0;
  skin.parent.add(inner); inner.position.copy(skin.position); inner.quaternion.copy(skin.quaternion); inner.scale.copy(skin.scale);

  // CT knee bones on the right leg
  const kneeU = { uKnee: { value: new THREE.Vector3() }, uKR: { value: .06 } };
  const boneMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BONE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: kneeU });
  fitKneeBones(THREE, bonesGltf.scene, { thigh: B.thigh, shin: B.shin, foot: B.foot, front, material: boneMat });
  model.traverse((o) => { if (o.isMesh && o.material === boneMat) o.renderOrder = 1; });

  // muscles: translucent red spindles around the thigh and shin bones (bone-local, like the banner's)
  const muscleMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: MUSCLE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const addMuscles = (b, list) => {
    const child = b && b.children.find((c) => c.isBone); if (!child) return;
    const axis = child.position.clone(), L = axis.length(); axis.normalize();
    const inv = b.getWorldQuaternion(new THREE.Quaternion()).invert();
    const u = front.clone().applyQuaternion(inv); u.sub(axis.clone().multiplyScalar(u.dot(axis))).normalize();
    const v = new THREE.Vector3().crossVectors(axis, u);
    const toAxis = new THREE.Quaternion().setFromUnitVectors(UP, axis);
    for (const [t0, t1, th, off, rad] of list) {
      const len = (t1 - t0) * L, prof = [];
      for (let i = 0; i <= 24; i++) { const s = i / 24; prof.push(new THREE.Vector2(i === 0 || i === 24 ? .0001 : rad * L * Math.max(.1, Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.08)), .75)), s * len)); }
      const geo = new THREE.LatheGeometry(prof, 36); geo.applyQuaternion(toAxis);
      const dir = u.clone().multiplyScalar(Math.cos(th)).add(v.clone().multiplyScalar(Math.sin(th)));
      geo.translate(...axis.clone().multiplyScalar(t0 * L).add(dir.multiplyScalar(off * L)).toArray());
      const m = new THREE.Mesh(geo, muscleMat); m.renderOrder = 2; m.frustumCulled = false; b.add(m);
    }
  };
  // angle 0 = front of the leg, π = back, ±π/2 = the sides
  addMuscles(B.thigh, [[.06, .98, 0, .085, .072], [.14, .93, -1.1, .075, .066], [.14, .93, 1.1, .075, .062], [.1, .9, Math.PI, .07, .07]]);
  addMuscles(B.shin, [[.0, .58, Math.PI - .35, .065, .066], [.0, .52, Math.PI + .35, .062, .058], [.06, .8, .55, .045, .03]]);

  /* ---------- knee bend (thigh fixed upright, lower leg swings back) ---------- */
  const restS = B.shin.quaternion.clone();
  const qWorldRot = (b, rest, axisWorld, ang) => {
    b.quaternion.copy(rest); b.updateMatrixWorld(true);
    const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()), wq = pq.clone().multiply(rest);
    b.quaternion.copy(pq.invert().multiply(new THREE.Quaternion().setFromAxisAngle(axisWorld, ang).multiply(wq)));
  };
  const kneeSign = (() => { qWorldRot(B.shin, restS, right, .5); model.updateMatrixWorld(true); const s = wp(B.foot).sub(wp(B.shin)).dot(front) < 0 ? 1 : -1; B.shin.quaternion.copy(restS); return s; })();
  model.updateMatrixWorld(true);
  const knee = wp(B.shin), shinLen = wp(B.foot).distanceTo(knee);
  kneeU.uKR.value = shinLen * .16;
  // the rest pose may lean a little: straight in line with the thigh = 0°
  const setKnee = (deg) => { qWorldRot(B.shin, restS, right, deg * D2R * kneeSign); model.updateMatrixWorld(true); };

  /* ---------- camera: side view, front of the knee to the left; knee on the gauge's pivot ---------- */
  let W = 1, H = 1;
  const pivot = new DOMPoint(250, 150), toe = new DOMPoint(250, 298);   // SVG units: knee, and the drawn shin's length
  function frameCam() {
    W = el.clientWidth || 1; H = el.clientHeight || 1;
    renderer.setSize(W, H, false); camera.aspect = W / H;
    const m = svg.getScreenCTM(), r = el.getBoundingClientRect();
    if (!m) return;
    const k = pivot.matrixTransform(m), t = toe.matrixTransform(m);
    const kx = k.x - r.left, ky = k.y - r.top, shinPx = Math.hypot(t.x - k.x, t.y - k.y);
    // a little smaller than the drawn leg, so the foot stays inside the card through the whole swing
    const dist = H * shinLen / (shinPx * .74 * 2 * Math.tan(camera.fov * D2R / 2));
    // seen from the leg's inner side (the other leg is folded away), so the front of the knee faces left
    camera.position.copy(knee).addScaledVector(right, -dist).addScaledVector(UP, dist * .02);
    camera.up.set(0, 1, 0); camera.lookAt(knee);
    camera.setViewOffset(W, H, -(kx - W / 2), -(ky - H / 2), W, H);
    camera.updateProjectionMatrix();
    // fade out above the middle of the thigh (no hips), measured from the knee on screen, so it fits any card size
    const L = shinPx * .74, a = Math.max(0, ky - L * .95), b = Math.max(a + 1, ky - L * .4);
    canvas.style.webkitMaskImage = canvas.style.maskImage = "linear-gradient(180deg, transparent " + a.toFixed(0) + "px, #000 " + b.toFixed(0) + "px)";
  }
  kneeU.uKnee.value.copy(knee);

  let running = true, raf = 0, last = -1;
  function frame() {
    raf = 0; if (!running) return;
    const deg = el._deg == null ? 0 : el._deg;
    if (deg !== last || !el.classList.contains("is-3d")) { setKnee(deg); kneeU.uKnee.value.copy(wp(B.shin)); renderer.render(scene, camera); last = deg; }
    el.classList.add("is-3d");
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf && running) raf = requestAnimationFrame(frame); };
  new IntersectionObserver((es) => { running = es[0].isIntersecting; if (running) start(); }, { rootMargin: "80px" }).observe(el);
  const refit = () => { frameCam(); last = -1; start(); };
  if ("ResizeObserver" in window) new ResizeObserver(refit).observe(el); else addEventListener("resize", refit);
  frameCam(); start();
  // QA only (?msc-debug): el._gaugeSnap(deg) draws one frame directly and returns a PNG data URL
  if (/[?&]msc-debug/.test(location.search)) el._gaugeSnap = (deg) => { frameCam(); setKnee(deg); kneeU.uKnee.value.copy(wp(B.shin)); renderer.render(scene, camera); return canvas.toDataURL("image/png"); };
}
