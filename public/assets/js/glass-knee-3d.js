/* Medica — "glass body" 3D for the modern condition pages (ES module, lazy-loaded by condition.js via [data-glass3d]).
   A clear glass leg with glowing icy-blue bones inside, running in slow motion, drawn on a transparent background so the
   page's sky-blue gradient shows through. One shared scene, one WebGL renderer per view:
     <canvas data-glass-view="legs">  both legs, camera drifting (hero background)
     <canvas data-glass-view="knee">  close-up of the right knee, slowly circling (hero card)
     <canvas data-glass-view="side">  side view of the knee (band image)
   Models (assets/knee-hero/): runner.glb (Grab3D, CC0) + knee-bones.glb (NIH 3D CT femur / tibia / patella, CC0),
   fitted with knee-bones.js. three.js r160 (MIT) from jsDelivr, same as the knee hero.
   The <img> next to each canvas stays as the fallback; the root gets .is-3d when the first frame is drawn. */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js/+esm";
import { MeshoptDecoder } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/meshopt_decoder.module.js/+esm";
import { fitKneeBones } from "../knee-hero/knee-bones.js";

/* ---------- shaders ---------- */
// glass skin: almost clear in the middle, bright at the silhouette (fresnel) with a soft specular highlight
const GLASS_VERT = `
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
// thick glossy glass: drawn twice (inner surface, then outer surface) so the edges read as glass with thickness;
// reflections come from a simple "studio" around it (soft light above, two tall softboxes at the sides, a key light)
const GLASS_FRAG = `
  uniform vec3 uTint; uniform vec3 uEdge; uniform vec3 uLight; uniform float uAlpha; uniform float uBack;
  varying vec3 vN; varying vec3 vW; varying vec3 vV;
  void main(){
    vec3 n = normalize(vN), v = normalize(vV);
    if (uBack > 0.5) n = -n;                                   // inner surface faces the other way
    float ndv = abs(dot(n, v));
    float f = pow(1.0 - ndv, 3.0);                             // bright rim at the silhouette
    vec3 r = reflect(-v, n);
    float env = smoothstep(.35, .95, r.y) * .75                // soft light from above
              + smoothstep(.82, .98, abs(r.x)) * .55           // tall softboxes left and right (vertical streaks)
              + pow(max(dot(r, normalize(uLight)), 0.0), 28.0) * 1.3;   // key-light hotspot
    vec3 c = mix(uTint, uEdge, f) + env * vec3(.9, .97, 1.0);
    float a = (0.035 + f * .8 + env * .32) * uAlpha * (uBack > 0.5 ? .5 : 1.0);
    gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
  }`;
const SOLID_VERT = `
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
// glowing bone: warm amber core, bright golden rim (colours set on boneMat below)
// translucent amber with a soft "bone grain" pattern inside, bright golden rim (stays golden when dimmed, just fainter)
const BONE_FRAG = `
  uniform vec3 uCore; uniform vec3 uRim; uniform float uPulse; uniform float uReveal; uniform float uScale;
  uniform vec3 uKneeA; uniform vec3 uKneeB; uniform float uKR;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    float ndv = abs(dot(normalize(vN), normalize(vV)));
    float f = pow(1.0 - ndv, 1.4);
    vec3 p = vW * uScale;
    float grain = .5 + .5 * sin(p.x * 3.1 + sin(p.y * 2.3)) * sin(p.y * 4.7 + sin(p.z * 2.9)) * sin(p.z * 3.7 + p.x);
    // pale pearly bone (like frosted glass), lit gold from inside around the knee joints
    float d = min(length(vW - uKneeA), length(vW - uKneeB)) / uKR;
    float warm = exp(-d * d);
    // icy blue X-ray bone, glowing brighter (near white-cyan) around the knee
    vec3 ice = vec3(.62, .86, 1.0);
    vec3 shaft = mix(ice * .62, ice, grain);
    vec3 gold = mix(uCore, uRim, grain * .6);
    vec3 c = mix(shaft, gold, warm * .85);
    c = mix(c, vec3(1.0), f * .6) * uPulse;
    gl_FragColor = vec4(c, clamp(.28 + .5 * f + warm * .4 + grain * .06, 0.0, 1.0) * uReveal);
  }`;
// extra additive glow drawn over the bones, so they shine through the glass
const GLOW_FRAG = `
  uniform vec3 uGlow; uniform float uPulse; uniform float uReveal;
  uniform vec3 uKneeA; uniform vec3 uKneeB; uniform float uKR;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
    float d = min(length(vW - uKneeA), length(vW - uKneeB)) / uKR;
    float warm = exp(-d * d);
    gl_FragColor = vec4(uGlow * (.03 + f * .14 + warm * (.22 + f * .45)) * uPulse * uReveal, 1.0);
  }`;
// nerves / fine vessels: thin dark-bronze threads with a golden sheen and a soft spark travelling along them
const NERVE_VERT = `
  varying vec3 vN; varying vec3 vV; varying vec2 vUv;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const NERVE_FRAG = `
  uniform vec3 uDark; uniform vec3 uGold; uniform float uReveal; uniform float uTime; uniform float uSeed;
  varying vec3 vN; varying vec3 vV; varying vec2 vUv;
  void main(){
    float ndv = abs(dot(normalize(vN), normalize(vV)));
    float sheen = pow(ndv, 3.0);                                   // light catches the middle of the thread
    float spark = pow(.5 + .5 * sin(vUv.x * 9.0 - uTime * 1.4 + uSeed), 14.0);
    vec3 c = mix(uDark, uGold, sheen * .3 + spark * .45);
    gl_FragColor = vec4(c, (.85 + spark * .15) * uReveal);
  }`;
// muscle: translucent red belly with fine fibre lines, brighter coral edges, fading to pale tendon at both ends
const MUSCLE_FRAG = `
  uniform float uReveal; uniform float uTime;
  varying vec3 vN; varying vec3 vV; varying vec2 vUv;
  void main(){
    float ndv = abs(dot(normalize(vN), normalize(vV)));
    float f = pow(1.0 - ndv, 1.6);
    float s = .5 + .5 * sin(vUv.x * 6.2832 * 26.0 + sin(vUv.y * 9.0) * .8);
    float fib = smoothstep(.72, 1.0, s);
    float belly = smoothstep(0.0, .28, vUv.y) * smoothstep(1.0, .72, vUv.y);
    float shimmer = .5 + .5 * sin(vUv.y * 14.0 - uTime * 1.2);
    vec3 red = vec3(.78, .2, .22), coral = vec3(1.0, .56, .46), tendon = vec3(.92, .9, .9);
    vec3 c = mix(tendon, mix(red, coral, clamp(f * .8 + fib * .45, 0.0, 1.0)), belly);
    float a = (.16 + f * .5 + fib * .22 * belly + shimmer * .04) * (.35 + .65 * belly);
    gl_FragColor = vec4(c, clamp(a, 0.0, 1.0) * uReveal);
  }`;

function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(235,250,255,.95)"); r.addColorStop(.25, "rgba(120,205,255,.45)"); r.addColorStop(.6, "rgba(70,170,255,.1)"); r.addColorStop(1, "rgba(70,170,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function mount(root) {
  const base = new URL(root.getAttribute("data-assets") || "assets/knee-hero/", document.baseURI).href;
  const canvases = [...root.querySelectorAll("canvas[data-glass-view]")];
  if (!canvases.length) return;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const DPR = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.6);

  /* ---------- scene ---------- */
  const scene = new THREE.Scene();
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [gltf, bonesGltf] = await Promise.all([loader.loadAsync(base + "runner.glb"), loader.loadAsync(base + "knee-bones.glb")]);
  const model = gltf.scene; scene.add(model);
  let skinned = null;
  model.traverse((o) => { if (o.isSkinnedMesh && !skinned) skinned = o; if (o.isMesh) o.frustumCulled = false; });
  if (!skinned) throw new Error("runner.glb has no skinned mesh");
  const bone = (n) => model.getObjectByName(n);
  const B = { hips: bone("Hips"), rThigh: bone("RightUpLeg"), rShin: bone("RightLeg"), rFoot: bone("RightFoot"),
    lThigh: bone("LeftUpLeg"), lShin: bone("LeftLeg"), lFoot: bone("LeftFoot"), head: bone("Head"), headFront: bone("headfront") };
  model.updateMatrixWorld(true);
  const wp = (o) => o.getWorldPosition(new THREE.Vector3());
  const UP = new THREE.Vector3(0, 1, 0);
  const front = wp(B.headFront).sub(wp(B.head)).setY(0).normalize();
  const right = new THREE.Vector3().crossVectors(front, UP).normalize();

  // glass skin replaces the textured skin: inner surface first (renderOrder 0), bones (1), glow (1.5), outer surface (2)
  const light = new THREE.Vector3(-.6, 1, .8).normalize();
  const glassAlpha = { value: 1 }, glassTint = new THREE.Color(0xa8d6ff), glassEdge = new THREE.Color(0xffffff);
  const glassMat = (back) => new THREE.ShaderMaterial({ vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, transparent: true, depthWrite: false,
    side: back ? THREE.BackSide : THREE.FrontSide,
    uniforms: { uTint: { value: glassTint }, uEdge: { value: glassEdge }, uLight: { value: light }, uAlpha: glassAlpha, uBack: { value: back ? 1 : 0 } } });
  skinned.material = glassMat(false);
  skinned.renderOrder = 2;
  const inner = new THREE.SkinnedMesh(skinned.geometry, glassMat(true));
  inner.bind(skinned.skeleton, skinned.bindMatrix); inner.frustumCulled = false; inner.renderOrder = 0;
  skinned.parent.add(inner); inner.position.copy(skinned.position); inner.quaternion.copy(skinned.quaternion); inner.scale.copy(skinned.scale);

  // glowing bones: real CT femur / tibia+fibula / patella on both legs, simple shapes for the feet
  const pulse = { value: 1 }, reveal = { value: 1 };
  // world positions of both knee joints (updated every frame): the bones glow gold around them
  const kneeU = { uKneeA: { value: new THREE.Vector3() }, uKneeB: { value: new THREE.Vector3() }, uKR: { value: 10 } };
  const boneMat = new THREE.ShaderMaterial({ vertexShader: SOLID_VERT, fragmentShader: BONE_FRAG, transparent: true,
    // pearly bones lit warm gold at the knees (like the reference images): amber core, bright golden edges
    uniforms: { uCore: { value: new THREE.Color(0x9fe2ff) }, uRim: { value: new THREE.Color(0xf2fbff) }, uPulse: pulse, uReveal: reveal, uScale: { value: 1 }, ...kneeU } });
  const boneGlowMat = new THREE.ShaderMaterial({ vertexShader: SOLID_VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, uniforms: { uGlow: { value: new THREE.Color(0x5cc4ff) }, uPulse: pulse, uReveal: reveal, ...kneeU } });
  const updKnees = () => { B.lShin && B.lShin.getWorldPosition(kneeU.uKneeA.value); B.rShin && B.rShin.getWorldPosition(kneeU.uKneeB.value); };
  fitKneeBones(THREE, bonesGltf.scene, { thigh: B.rThigh, shin: B.rShin, foot: B.rFoot, front, material: boneMat });
  const LB = (B.lThigh && B.lShin && B.lFoot) ? fitKneeBones(THREE, bonesGltf.scene, { thigh: B.lThigh, shin: B.lShin, foot: B.lFoot, front, material: boneMat, mirror: true }) : null;

  /* label anchors on the left knee (the one nearest the banner camera): points inside each bone's own box, as fractions
     [x, y, z] (scan space: y = along the bone, z = towards the front; >1 / <0 = outside the bone, for soft tissue) */
  const ANCHORS = {
    quadMuscle: ["femur", [.5, .72, 1.35]], femur: ["femur", [.5, .45, .45]], quadTendon: ["femur", [.5, .16, 1.12]],
    patella: ["patella", [.5, .55, .85]], cartilage: ["femur", [.5, .03, .62]], meniscus: ["tibia", [.5, .985, .55]],
    patTendon: ["tibia", [.5, .9, 1.05]], ligament: ["tibia", [.5, .95, .2]], fibula: ["tibia", [.5, .62, .12]], tibia: ["tibia", [.5, .5, .75]]
  };
  const anchors = {};
  if (LB) for (const [k, [mesh, f]] of Object.entries(ANCHORS)) {
    const m = LB[mesh]; if (!m || !m.geometry) continue;
    m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, o = new THREE.Object3D();
    o.position.set(bb.min.x + (bb.max.x - bb.min.x) * f[0], bb.min.y + (bb.max.y - bb.min.y) * f[1], bb.min.z + (bb.max.z - bb.min.z) * f[2]);
    m.add(o); anchors[k] = o;
  }
  for (const name of ["LeftFoot", "RightFoot"]) {
    const b = bone(name); if (!b) continue;
    const child = b.children.find((c) => c.isBone && !/front|end/i.test(c.name)); if (!child) continue;
    const tip = child.position.clone(), d = tip.clone(), len = d.length();
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(1.6, Math.max(.01, len * .8 - 3.2), 6, 12), boneMat);
    m.position.copy(tip).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); b.add(m);
  }
  // each bone gets a twin with the additive glow material (same shape, same place), drawn just after it
  const boneMeshes = []; model.traverse((o) => { if (o.isMesh && o.material === boneMat) boneMeshes.push(o); });
  for (const o of boneMeshes) {
    o.renderOrder = 1;
    const g = new THREE.Mesh(o.geometry, boneGlowMat); g.renderOrder = 1.5; g.frustumCulled = false;
    g.position.copy(o.position); g.quaternion.copy(o.quaternion); g.scale.copy(o.scale); o.parent.add(g);
  }

  /* nerves: branching threads just under the glass skin of both legs (thigh + shin), like the reference knee art.
     Built in each leg bone's own space so they move with the run. Seeded, so every visit looks the same. */
  const nerveTime = { value: 0 };
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  function addNerves(b, r0, r1, trunks, fwd, t0, t1) {
    const child = b && b.children.find((c) => c.isBone); if (!child) return;
    const axis = child.position.clone(), L = axis.length(); axis.normalize();
    // angle 0 = the front of the leg (the body's facing direction, taken into this bone's own space)
    const u = front.clone().applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert());
    if (Math.abs(u.dot(axis)) > .9) u.set(0, 0, 1);
    u.sub(axis.clone().multiplyScalar(u.dot(axis))).normalize();
    const v = new THREE.Vector3().crossVectors(axis, u);
    // point on the leg surface: t along the bone (0 = top), th = angle around it, k = depth (1 = just under the skin)
    const at = (t, th, k) => axis.clone().multiplyScalar(t * L)
      .add(u.clone().multiplyScalar(Math.cos(th)).add(v.clone().multiplyScalar(Math.sin(th))).multiplyScalar((r0 + (r1 - r0) * t) * L * k));
    const mat = () => new THREE.ShaderMaterial({ vertexShader: NERVE_VERT, fragmentShader: NERVE_FRAG, transparent: true,
      uniforms: { uDark: { value: new THREE.Color(0x123a63) }, uGold: { value: new THREE.Color(0x9fe6ff) }, uReveal: reveal, uTime: nerveTime, uSeed: { value: rnd() * 6.28 } } });
    // tube that tapers from r0 to r1 along its length (TubeGeometry rings: tubular+1 rings of radial+1 vertices)
    const tube = (pts, r0, r1) => {
      const curve = new THREE.CatmullRomCurve3(pts), segs = pts.length * 5, radial = 6;
      const geo = new THREE.TubeGeometry(curve, segs, 1, radial), pos = geo.attributes.position, c = new THREE.Vector3(), q = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        const s = i / segs, r = (r0 + (r1 - r0) * Math.pow(s, .8)) * L; curve.getPointAt(s, c);
        for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; q.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c); pos.setXYZ(k, q.x, q.y, q.z); }
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat()); m.renderOrder = 1.2; m.frustumCulled = false; b.add(m);
    };
    // one nerve in (t along the bone, angle around it) space; dir = +1 down the bone, -1 up. Returns its samples.
    function thread(t, th, len, dir, swirl) {
      const n = Math.max(4, Math.round(len * 16)), s = [{ t, th }], drift = swirl;
      for (let i = 1; i <= n; i++) {
        t += dir * len / n; if (t < .02 || t > 1.0) break;
        th += drift / n + (rnd() - .5) * .07;   // gentle wander, so the threads stay smooth and don't knot
        s.push({ t, th });
      }
      return s;
    }
    // centre the nerves on the side the banner camera looks at (the body's left side, a little to the front)
    const look = front.clone().multiplyScalar(fwd).sub(right).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert());
    const centre = Math.atan2(look.dot(v), look.dot(u));
    const draw = (s, r0, r1) => { if (s.length > 2) tube(s.map((p) => at(p.t, p.th, .97)), r0, r1); };
    // a few fine nerves running along the leg, spaced apart so they don't cross; each forks a couple of times and fades
    // to a hair. They stop short of the knee joint (t0…t1) so they don't tangle over the glowing bones in the close-up.
    for (let i = 0; i < trunks; i++) {
      const th0 = centre + (i - (trunks - 1) / 2) * 1.3 + (rnd() - .5) * .25;
      const trunk = thread(t0 + rnd() * .04, th0, (t1 - t0) * .95, 1, (rnd() - .5) * .5);
      draw(trunk, .0062, .0026);
      const nb = 2;
      for (let j = 0; j < nb; j++) {
        const at0 = trunk[1 + Math.floor(rnd() * (trunk.length - 4))], side = j ? 1 : -1;   // one fork to each side
        const br = thread(at0.t, at0.th, .12 + rnd() * .14, 1, side * (.7 + rnd() * .6));
        if (br.length && br[br.length - 1].t > t1) br.length = Math.max(0, br.findIndex((p) => p.t > t1));
        draw(br, .0036, .0007);
        if (br.length > 5 && rnd() < .5) {
          const p = br[2 + Math.floor(rnd() * (br.length - 5))];
          draw(thread(p.t, p.th, .05 + rnd() * .06, 1, side * (.8 + rnd() * .5)), .0014, .0004);
        }
      }
    }
  }
  // radius of the leg around each bone, as a fraction of the bone's length (top → bottom)
  for (const [thigh, shin] of [[B.lThigh, B.lShin], [B.rThigh, B.rShin]]) {
    addNerves(thigh, .2, .14, 2, .6, .06, .8);
    addNerves(shin, .105, .06, 2, -.1, .2, 1);   // shin: thin skin at the front (over the tibia), so the nerves run down the side
  }

  /* muscles: translucent red spindles with fibre lines (quadriceps, hamstring, calf, shin muscle) around the bones,
     built in the bone's own space like the nerves. Each: [t start, t end along the bone, angle (0 = front, π = back,
     "lat" = the camera-facing outer side), distance from the bone, belly radius] (lengths as fractions of the bone) */
  const muscleMat = new THREE.ShaderMaterial({ vertexShader: NERVE_VERT, fragmentShader: MUSCLE_FRAG, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, uniforms: { uReveal: reveal, uTime: nerveTime } });
  function addMuscles(b, list) {
    const child = b && b.children.find((c) => c.isBone); if (!child) return;
    const axis = child.position.clone(), L = axis.length(); axis.normalize();
    const inv = b.getWorldQuaternion(new THREE.Quaternion()).invert();
    const u = front.clone().applyQuaternion(inv); u.sub(axis.clone().multiplyScalar(u.dot(axis))).normalize();
    const v = new THREE.Vector3().crossVectors(axis, u);
    const side = right.clone().negate().applyQuaternion(inv), lat = Math.atan2(side.dot(v), side.dot(u));
    const toAxis = new THREE.Quaternion().setFromUnitVectors(UP, axis);
    for (const [t0, t1, ang, off, rad] of list) {
      const th = ang === "lat" ? lat : typeof ang === "string" ? lat * parseFloat(ang) : ang;
      const len = (t1 - t0) * L, prof = [];
      for (let i = 0; i <= 24; i++) {
        const s = i / 24, r = rad * L * Math.max(.1, Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.08)), .75));
        prof.push(new THREE.Vector2(i === 0 || i === 24 ? 0.0001 : r, s * len));
      }
      const geo = new THREE.LatheGeometry(prof, 36);
      geo.applyQuaternion(toAxis);
      const dir = u.clone().multiplyScalar(Math.cos(th)).add(v.clone().multiplyScalar(Math.sin(th)));
      geo.translate(...axis.clone().multiplyScalar(t0 * L).add(dir.multiplyScalar(off * L)).toArray());
      const m = new THREE.Mesh(geo, muscleMat); m.renderOrder = 1.3; m.frustumCulled = false; b.add(m);
    }
  }
  for (const [thigh, shin] of [[B.lThigh, B.lShin], [B.rThigh, B.rShin]]) {
    addMuscles(thigh, [
      [.06, .98, 0, .085, .072],        // quadriceps (rectus femoris), front of the thigh into the kneecap
      [.14, .93, ".65", .075, .068],    // quadriceps (vastus lateralis), outer front
      [.1, .9, Math.PI, .07, .07]       // hamstring, back of the thigh
    ]);
    addMuscles(shin, [
      [.0, .58, Math.PI, .065, .068],   // calf (gastrocnemius)
      [.06, .8, ".35", .045, .03]       // shin muscle (tibialis anterior)
    ]);
  }

  // warm halo on the right knee
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
  halo.renderOrder = 3; scene.add(halo);

  /* ---------- slow-motion run ---------- */
  const mixer = new THREE.AnimationMixer(model);
  const clip = gltf.animations.find((a) => /run/i.test(a.name)) || gltf.animations[0];
  // run: slow-motion loop; hold: one still pose (left shin upright, like the knee diagram) blended in for the labelled close-up
  const HOLD_T = .3;
  let runAct = null, holdAct = null;
  if (clip) {
    runAct = mixer.clipAction(clip); runAct.play(); runAct.timeScale = .38;
    holdAct = mixer.clipAction(clip.clone()); holdAct.play(); holdAct.timeScale = 0; holdAct.time = HOLD_T; holdAct.setEffectiveWeight(0);
  }
  mixer.update(0); model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(skinned, true);
  const bodyH = box.max.y - box.min.y;
  halo.scale.setScalar(bodyH * .16);
  kneeU.uKR.value = bodyH * .075;
  boneMat.uniforms.uScale.value = 60 / bodyH;   // bone-grain pattern scaled to the model (a few ripples per bone)

  /* ---------- views ---------- */
  const views = canvases.map((canvas) => {
    // MSAA stays on everywhere: cheap on phone (tile-based) GPUs, and without it the glass edges look jagged on phones
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: small ? "default" : "low-power" });
    // the full-screen banner view renders at a lower resolution so scrolling stays smooth (the glass is soft anyway)
    const fullScreen = canvas.getAttribute("data-glass-view") === "hero";
    renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(fullScreen ? Math.min(DPR, small ? 1 : 1.2) : DPR); renderer.outputColorSpace = THREE.SRGBColorSpace;
    const camera = new THREE.PerspectiveCamera(30, 1, bodyH * .01, bodyH * 20);
    const v = { canvas, renderer, camera, kind: canvas.getAttribute("data-glass-view"), visible: true, w: 0, h: 0 };
    const size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === v.w && h === v.h) return; v.w = w; v.h = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    v.size = size; size();
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(canvas);
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { v.visible = es[0].isIntersecting; if (v.visible) start(); }, { rootMargin: "80px" }).observe(canvas);
    return v;
  });

  const heroView = views.some((v) => v.kind === "hero"), glassU = skinned.material.uniforms.uAlpha;

  /* ---------- step-3 callouts on the banner: label + leader line + dot, following the 3D points ---------- */
  const NS = "http://www.w3.org/2000/svg", lineSvg = root.querySelector(".msc-knee__labels--glass .msc-knee__lines");
  const labels = [...root.querySelectorAll("[data-glass-label]")].map((tag, i) => {
    const L = { tag, key: tag.getAttribute("data-glass-label"), i, line: null, dot: null };
    if (lineSvg) { L.line = document.createElementNS(NS, "line"); L.dot = document.createElementNS(NS, "circle"); L.dot.setAttribute("r", "3.5"); lineSvg.append(L.line, L.dot); }
    return L;
  }).filter((L) => anchors[L.key]);
  const pv = new THREE.Vector3();
  function placeLabels(v) {
    const p = ps, W = v.w, H = v.h, mobile = W <= 820;
    if (lineSvg) lineSvg.setAttribute("viewBox", "0 0 " + W + " " + H);
    // where the knee sits on screen: labels in front of it go left, the rest go right
    const kp = wp(nearKnee).project(v.camera), kx = (kp.x + 1) / 2 * W;
    const placed = { l: [], r: [] }, pts = [];
    const PHONE_KEYS = ["femur", "patella", "cartilage", "meniscus", "tibia"];   // phones: only the main parts, so the knee stays readable
    for (const L of labels) {
      let o = sm(.71 + L.i * .012, .76 + L.i * .012, p);   // one after another once the close-up has arrived
      if (mobile && !PHONE_KEYS.includes(L.key)) o = 0;
      L.tag.style.opacity = o.toFixed(3);
      if (L.line) { L.line.style.opacity = o.toFixed(3); L.dot.style.opacity = o.toFixed(3); }
      if (o <= 0) continue;
      anchors[L.key].getWorldPosition(pv).project(v.camera);
      pts.push({ L, x: (pv.x + 1) / 2 * W, y: (1 - pv.y) / 2 * H });
    }
    pts.sort((a, b) => a.y - b.y);
    for (const P of pts) {
      const L = P.L, tw = L.tag.offsetWidth, th = L.tag.offsetHeight, gap = mobile ? 30 : 56;
      const left = P.x < kx;
      let tx = left ? P.x - gap - tw : P.x + gap;
      tx = Math.max(8, Math.min(W - tw - 8, tx));
      // keep labels inside the area below the site header and above the bottom edge
      const hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 80;
      // right side: stay above the chat button in the corner; phones: stay above the text, which covers the lower part
      const bottom = mobile ? H * .56 - th : H - th - (left ? 16 : 96);
      let ty = Math.max(hdr + 12, Math.min(bottom, P.y - th / 2)); const list = placed[left ? "l" : "r"];
      for (const y of list) if (Math.abs(y - ty) < th + 6) ty = y + th + 6;   // stack, never overlap
      if (ty > bottom) { ty = bottom; for (let k = list.length - 1; k >= 0 && Math.abs(list[k] - ty) < th + 6; k--) ty = list[k] - th - 6; }
      list.push(ty);
      L.tag.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0)";
      if (L.line) {
        L.line.setAttribute("x1", P.x.toFixed(1)); L.line.setAttribute("y1", P.y.toFixed(1));
        L.line.setAttribute("x2", (left ? tx + tw : tx).toFixed(1)); L.line.setAttribute("y2", (ty + th / 2).toFixed(1));
        L.dot.setAttribute("cx", P.x.toFixed(1)); L.dot.setAttribute("cy", P.y.toFixed(1));
      }
    }
  }
  const nearKnee = heroView && B.lShin ? B.lShin : B.rShin;   // banner zooms into the knee nearest its camera
  const target = new THREE.Vector3(), dir = new THREE.Vector3(), bodyMid = new THREE.Vector3();
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  // scroll progress of the knee-page banner (knee-hero.js writes --msc-p on the section); 0 when there is none
  const progress = () => parseFloat(root.style.getPropertyValue("--msc-p")) || 0;
  let ps = progress();   // eased copy of the scroll progress, so the camera glides instead of following every scroll tick
  function place(v, t) {
    const hips = wp(B.hips), feet = wp(B.rFoot).add(wp(B.lFoot)).multiplyScalar(.5), knee = wp(B.rShin);
    let az, el, dist;
    v.camera.clearViewOffset();
    if (v.kind === "hero") {
      /* knee-page banner: one 3D view per text step, switched during the same cross-fade as the text
         (steps: 1 = -1….345, 2 = .315….685, 3 = .655…; see the data-from / data-to on the stations)
           step 1: the whole glass body, faint bones     step 2: hips to feet, bones fully lit     step 3: the knee close-up */
      const a = sm(.27, .37, ps), b = sm(.61, .71, ps), mobile = v.w <= 820;
      // the site header covers the top of the banner: frame the figure inside the space below it
      const hdr = Math.min(v.h * .3, parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 80);
      const free = Math.max(.4, (v.h - hdr) / v.h), tanF = Math.tan(THREE.MathUtils.degToRad(v.camera.fov / 2));
      const dFor = (span) => (span / free) / 2 / tanF;    // camera distance that shows `span` of height in the free area
      bodyMid.copy(hips); bodyMid.y = (box.min.y + box.max.y) / 2;
      const legsMid = hips.clone().lerp(feet, .5); legsMid.y += bodyH * .03;
      const kn = wp(nearKnee);
      target.copy(bodyMid).lerp(legsMid, a).lerp(kn, b);
      const d1 = dFor(bodyH * (mobile ? 1.3 : 1.16)), d2 = dFor((hips.y - feet.y) * (mobile ? 1.5 : 1.3)), d3 = bodyH * (mobile ? .46 : .42);
      dist = d1 * Math.pow(d2 / d1, a); dist = dist * Math.pow(d3 / dist, b);
      // negative angle: the figure faces left towards the text (like the jogger); the knee nearest the camera is the left one
      az = -1.2 + Math.sin(t * .1) * .1 - a * .12 - b * .15; el = .04 + b * .1;
      const ax = mobile ? .5 : .68 + b * .07;   // close-up sits further right, clear of the text
      const ay = mobile ? (hdr / v.h) + free * .34 : (hdr / v.h) + free * .5;   // centre of the area below the header
      dir.copy(front).multiplyScalar(Math.cos(az)).addScaledVector(right, Math.sin(az)).normalize();
      v.camera.position.copy(target).addScaledVector(dir, dist * Math.cos(el)).addScaledVector(UP, dist * Math.sin(el));
      v.camera.lookAt(target);
      v.camera.setViewOffset(v.w, v.h, -(ax - .5) * v.w, -(ay - .5) * v.h, v.w, v.h);
      return;
    }
    if (v.kind === "legs") {        // hips to feet, drifting left/right
      target.copy(hips).lerp(feet, .5); target.y += bodyH * .02;
      const legH = hips.y - feet.y;
      dist = (legH * .95) / Math.tan(THREE.MathUtils.degToRad(v.camera.fov / 2)) / Math.max(.6, Math.min(1, v.camera.aspect * 1.4));
      az = -.55 + Math.sin(t * .12) * .35; el = .06;
    } else if (v.kind === "knee") { // close-up, slowly circling
      target.copy(knee); dist = bodyH * .2; az = -.9 + t * .18; el = .12 + Math.sin(t * .2) * .06;
    } else {                        // side view of the knee
      target.copy(knee); target.y -= bodyH * .02; dist = bodyH * .3; az = 1.45 + Math.sin(t * .15) * .2; el = .04;
    }
    dir.copy(front).multiplyScalar(Math.cos(az)).addScaledVector(right, Math.sin(az)).normalize();
    v.camera.position.copy(target).addScaledVector(dir, dist * Math.cos(el)).addScaledVector(UP, dist * Math.sin(el));
    v.camera.lookAt(target);
  }

  /* ---------- loop (only while something is on screen) ---------- */
  const clock = new THREE.Clock();
  let raf = 0, t = 0, shown = false, snapReq = null;
  // QA only (?msc-debug): window.__glassSnap(view, poseSeconds) draws one frame directly (works with the tab in the background)
  if (/[?&]msc-debug\b/.test(location.search)) window.__glassSnap = (view, pose) => {
    const v = views.find((k) => k.kind === view); if (!v) return Promise.resolve(null);
    if (pose != null) mixer.setTime(pose);
    ps = progress(); const r = sm(.27, .37, ps); reveal.value = .62 + .38 * r; glassU.value = 1.15 - .4 * r; pulse.value = 1;
    model.updateMatrixWorld(true); updKnees(); halo.position.copy(wp(nearKnee)); halo.material.opacity = .9;
    v.size(); place(v, t); v.renderer.render(scene, v.camera);
    if (v.kind === "hero" && labels.length) placeLabels(v);
    return new Promise((done) => v.canvas.toBlob(done, "image/webp", .9));
  };
  function frame() {
    raf = 0;
    const live = views.filter((v) => v.visible);
    if (!live.length || document.hidden) return;
    const dt = Math.min(.05, clock.getDelta()); t += dt; nerveTime.value = t;
    // banner step 3: the run settles into the held pose so the labelled knee stays still
    if (heroView && runAct && holdAct) { const h = sm(.6, .72, ps); holdAct.setEffectiveWeight(h); runAct.setEffectiveWeight(1 - h); }
    mixer.update(dt);
    pulse.value = .9 + Math.sin(t * 1.6) * .1;
    // banner: bones glow faintly at first and light up as the "Looking beneath the surface" step arrives
    if (heroView) {
      ps += (progress() - ps) * Math.min(1, dt * 11);   // close behind the scroll (the phone step-glide is already eased)
      const r = sm(.27, .37, ps); reveal.value = .62 + .38 * r; glassU.value = 1.15 - .4 * r;   // step 1: golden but softer; step 2: fully lit, glass dimmer
    }
    model.updateMatrixWorld(true); updKnees();
    halo.position.copy(wp(nearKnee)); halo.material.opacity = .75 + Math.sin(t * 1.6) * .25;
    for (const v of live) {
      v.size(); place(v, t); v.renderer.render(scene, v.camera);
      if (v.kind === "hero" && labels.length) placeLabels(v);
      // QA only (?msc-debug): window.__glassSnap(view) saves a still of the next frame (used to make the placeholder image)
      if (snapReq && snapReq.view === v.kind) { const r = snapReq; snapReq = null; v.canvas.toBlob(r.done, "image/webp", .9); }
    }
    if (!shown) { shown = true; root.classList.add("is-3d"); }
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
