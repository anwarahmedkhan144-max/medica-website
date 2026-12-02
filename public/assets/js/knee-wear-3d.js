/* "Wears over time" card: the real knee joint (CT-scan femur end above, tibia top below; knee-bones.glb, NIH 3D, CC0)
   with the cartilage between them slowly thinning from healthy to worn, and back.
   Lazy-loaded by condition.js; renders only while on screen. three.js r160 (MIT) via jsDelivr "+esm". */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js/+esm";
import { MeshoptDecoder } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/meshopt_decoder.module.js/+esm";

const easeIO = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
// healthy (hold) -> wears down -> worn (hold) -> back (seconds)
const CYCLE = [[1.6, 0, 0], [2.6, 0, 1], [1.6, 1, 1], [1.4, 1, 0]];
const LEN = CYCLE.reduce((s, c) => s + c[0], 0);
const wearAt = (t) => { let u = t % LEN; for (const [d, a, b] of CYCLE) { if (u <= d) return a + (b - a) * easeIO(u / d); u -= d; } return 0; };

export async function mount(el) {
  const canvas = el.querySelector("canvas");
  const state = el.querySelector("[data-wear-state]");
  const url = new URL(el.getAttribute("data-bones"), document.baseURI).href;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: /[?&]msc-debug\b/.test(location.search) });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 2000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9bb7cc, 1.4));
  const key = new THREE.DirectionalLight(0xfff6ea, 2.4); key.position.set(-120, 160, 220); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fd0ef, 1.6); rim.position.set(160, 40, -160); scene.add(rim);

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  const find = (re) => { let m = null; gltf.scene.traverse((o) => { if (o.isMesh && re.test(o.name + " " + (o.parent ? o.parent.name : ""))) m = o; }); return m; };
  const femurSrc = find(/femur/i), tibiaSrc = find(/tibia|fibula/i);
  gltf.scene.updateMatrixWorld(true);
  // bake to float geometry in scan space (mm) and keep only the part near the joint
  const bake = (src) => {
    const a = src.geometry.getAttribute("position"), out = new Float32Array(a.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(src.matrixWorld); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(out, 3)); g.setIndex(src.geometry.index); g.computeVertexNormals(); g.computeBoundingBox(); return g;
  };
  const gF = bake(femurSrc), gT = bake(tibiaSrc);
  const jointY = (gF.boundingBox.min.y + gT.boundingBox.max.y) / 2;
  // centre and size from the bone *near the joint* only (the femur's full box includes the hip end)
  const near = (g, lo, hi) => {
    const a = g.getAttribute("position"), b = new THREE.Box3();
    for (let i = 0; i < a.count; i++) { const y = a.getY(i); if (y >= lo && y <= hi) b.expandByPoint(new THREE.Vector3(a.getX(i), y, a.getZ(i))); }
    return b;
  };
  const condyles = near(gF, gF.boundingBox.min.y, gF.boundingBox.min.y + 22), plateauB = near(gT, gT.boundingBox.max.y - 18, gT.boundingBox.max.y);
  const cx = (condyles.min.x + condyles.max.x) / 2, cz = (condyles.min.z + condyles.max.z) / 2;

  // real bone look: warm ivory, slightly satin
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xeadfca, roughness: .62, metalness: 0, clippingPlanes: [] });
  const keep = 62; // mm of bone shown above / below the joint
  renderer.localClippingEnabled = true;
  // clip planes are in world space; the joint is centred at y = 0, so keep |y| <= keep
  const femur = new THREE.Mesh(gF, boneMat.clone()); femur.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), keep)];
  const tibia = new THREE.Mesh(gT, boneMat.clone()); tibia.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), keep)];
  femur.material.side = tibia.material.side = THREE.DoubleSide;
  // outer group turns around the knee; inner group moves the knee (scan space, mm) to the origin
  const joint = new THREE.Group(), inner = new THREE.Group();
  inner.position.set(-cx, -jointY, -cz); inner.add(femur, tibia); joint.add(inner); scene.add(joint);

  // cartilage: glossy, translucent pads on the femoral condyles and the tibial plateau
  const width = condyles.max.x - condyles.min.x, depth = condyles.max.z - condyles.min.z;
  const tWidth = plateauB.max.x - plateauB.min.x, tDepth = plateauB.max.z - plateauB.min.z;
  const tcx = (plateauB.min.x + plateauB.max.x) / 2, tcz = (plateauB.min.z + plateauB.max.z) / 2;
  const cartMat = new THREE.MeshPhysicalMaterial({ color: 0x9fd8f5, roughness: .18, transmission: .35, thickness: 4, transparent: true, opacity: .9, clearcoat: 1, clearcoatRoughness: .2 });
  const pad = (y) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 18), cartMat.clone()); m.position.set(cx, y, cz); inner.add(m); return m; };
  const topPad = pad(gF.boundingBox.min.y), botPad = pad(gT.boundingBox.max.y);
  const SEP = 9; // mm the bones are pulled apart at "healthy" so the cartilage is visible

  function setWear(w) {
    const thick = 4.2 - 3.2 * w;                       // cartilage thickness, mm (healthy -> worn)
    const gap = SEP * (1 - .75 * w);                   // joint space narrows as it wears
    femur.position.y = gap / 2; tibia.position.y = -gap / 2;
    // pads sit just inside each bone end, slightly narrower than the bone so they don't stick out
    topPad.position.set(cx, gF.boundingBox.min.y + gap / 2 + thick * .5, cz); topPad.scale.set(width * .42, thick, depth * .38);
    botPad.position.set(tcx, gT.boundingBox.max.y - gap / 2 - thick * .5, tcz); botPad.scale.set(tWidth * .42, thick, tDepth * .38);
    const c = new THREE.Color(0x9fd8f5).lerp(new THREE.Color(0xd9c7a3), w);   // fresh blue-white -> dull worn
    topPad.material.color.copy(c); botPad.material.color.copy(c);
    topPad.material.opacity = botPad.material.opacity = .9 - .35 * w;
    if (state) { const worn = w > .5; state.textContent = worn ? "Worn cartilage" : "Healthy cartilage"; state.classList.toggle("is-worn", worn); }
  }

  function resize() {
    const W = canvas.clientWidth || 150, H = canvas.clientHeight || 150;
    renderer.setSize(W, H, false); camera.aspect = W / H;
    const span = Math.max(keep * 2 + 24, Math.max(width, tWidth) * 1.5 / camera.aspect);
    const dist = span / (2 * Math.tan(camera.fov * Math.PI / 360));
    camera.position.set(0, 18, dist); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  }

  let running = true, raf = 0; const t0 = performance.now();
  function frame(now) {
    raf = 0; if (!running) return;
    const t = (now - t0) / 1000;
    setWear(reduce ? .5 : wearAt(t));
    joint.rotation.y = reduce ? -.35 : -.35 + Math.sin(t * .4) * .25;   // slow turn so the 3D shape reads
    renderer.render(scene, camera);
    el.classList.add("is-3d");
    if (!reduce) raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf && running) raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver((es) => { running = es[0].isIntersecting; if (running) start(); }, { rootMargin: "80px" });
  io.observe(el);
  addEventListener("resize", () => { resize(); start(); });
  resize(); start();
  // QA: ?msc-debug -> window.__mscWearPoster(w) returns a still image at wear level w
  if (/[?&]msc-debug\b/.test(location.search)) window.__mscWearPoster = (w = .15) => { setWear(w); joint.rotation.y = -.35; renderer.render(scene, camera); return canvas.toDataURL("image/webp", .85); };
  return { dispose() { io.disconnect(); running = false; renderer.dispose(); } };
}
