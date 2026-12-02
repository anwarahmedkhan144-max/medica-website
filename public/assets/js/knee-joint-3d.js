/* Knee arthritis banner: a big, slowly turning 3D knee joint (replaces the glass runner, glass-knee-3d.js).
   Models: assets/knee-hero/knee-bones.glb — real CT femur, tibia + fibula and patella (NIH 3D, CC0; a right knee,
   units mm, +y up, +z front, lateral side = -x). Cartilage, menisci, ligaments, tendons and the quadriceps are built
   here from the bone shapes.
   Scroll steps (knee-hero.js writes --msc-p on the section, 0..1):
     1 (0 – .33)   the whole knee, glass bones glowing ice-blue, turning slowly
     2 (.33 – .66) "Looking beneath the surface": the joint opens up (femur lifts, tibia drops, kneecap moves forward)
                   showing the cartilage and menisci, while a scan ring sweeps over it
     3 (.66 – 1)   closer, slightly opened, held at a three-quarter view; the parts are named one by one
   Same API as glass-knee-3d.js: mount(root), canvas[data-glass-view="hero"], [data-glass-label] tags,
   window.__glassSnap(view) with ?msc-debug (draws one frame directly; used for the poster still). */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js/+esm";
import { MeshoptDecoder } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/meshopt_decoder.module.js/+esm";

/* ---------- shaders ---------- */
const VERT = `
  varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec2 vUv;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
// glass bone: clear ice-blue body, bright rim, faint inner grain; fades out away from the joint (uJoint, uFade)
const BONE_FRAG = `
  uniform vec3 uJoint; uniform vec2 uFade; uniform float uReveal; uniform float uPulse;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    vec3 n = normalize(vN), v = normalize(vV);
    float ndv = abs(dot(n, v)), f = pow(1.0 - ndv, 2.0);
    vec3 p = vW * .055;
    float grain = .5 + .5 * sin(p.x * 3.1 + sin(p.y * 2.3)) * sin(p.y * 4.7 + sin(p.z * 2.9)) * sin(p.z * 3.7 + p.x);
    float d = length(vW - uJoint), fade = 1.0 - smoothstep(uFade.x, uFade.y, abs(vW.y - uJoint.y));
    float warm = exp(-d * d / 2600.0);
    vec3 core = mix(vec3(.10, .32, .58), vec3(.36, .70, .98), grain);
    vec3 c = mix(core, vec3(.86, .97, 1.0), f) + vec3(.55, .85, 1.0) * warm * .35;
    gl_FragColor = vec4(c * uPulse, (.10 + .78 * f + grain * .06 + warm * .12) * fade * uReveal);
  }`;
// additive glow drawn over the bones: rim light, strongest at the joint
const GLOW_FRAG = `
  uniform vec3 uJoint; uniform vec2 uFade; uniform float uReveal; uniform float uPulse;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4);
    float d = length(vW - uJoint), fade = 1.0 - smoothstep(uFade.x, uFade.y, abs(vW.y - uJoint.y));
    float warm = exp(-d * d / 3200.0);
    vec3 c = vec3(.25, .62, 1.0) * (f * .55 + warm * (.25 + f * .6)) * fade * uPulse * uReveal;
    // additive: alpha must follow the glow, or the canvas turns opaque (black) wherever the glow is dark
    float a = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);
    gl_FragColor = vec4(c / max(a, .001), a);
  }`;
// pearly soft tissue (cartilage, menisci): milky white-cyan, bright edges
const PEARL_FRAG = `
  uniform vec3 uCol; uniform float uAlpha; uniform float uReveal;
  varying vec3 vN; varying vec3 vV;
  void main(){
    float ndv = abs(dot(normalize(vN), normalize(vV))), f = pow(1.0 - ndv, 1.8);
    vec3 c = mix(uCol, vec3(1.0), f * .8 + .1);
    gl_FragColor = vec4(c, clamp((uAlpha + f * .45), 0.0, 1.0) * uReveal);
  }`;
// fibrous tissue (muscle / tendon / ligament): stripes along the length, brighter edges, ends fade out
const FIBRE_FRAG = `
  uniform vec3 uBelly; uniform vec3 uEdge; uniform float uAlpha; uniform float uReveal; uniform float uTime;
  varying vec3 vN; varying vec3 vV; varying vec2 vUv;
  void main(){
    float ndv = abs(dot(normalize(vN), normalize(vV))), f = pow(1.0 - ndv, 1.6);
    float s = .5 + .5 * sin(vUv.x * 6.2832 * 22.0 + sin(vUv.y * 9.0) * .7);
    float fib = smoothstep(.7, 1.0, s);
    float ends = smoothstep(0.0, .12, vUv.y) * smoothstep(1.0, .88, vUv.y);
    float shimmer = .5 + .5 * sin(vUv.y * 12.0 - uTime * 1.1);
    vec3 c = mix(uBelly, uEdge, clamp(f * .9 + fib * .4, 0.0, 1.0));
    gl_FragColor = vec4(c, clamp(uAlpha + f * .5 + fib * .18 + shimmer * .04, 0.0, 1.0) * ends * uReveal);
  }`;
// floating light particles
const DOT_VERT = `
  uniform float uTime; uniform float uSize; attribute float aSeed; varying float vA;
  void main(){
    vec3 p = position;
    p.y += mod(uTime * (6.0 + aSeed * 10.0) + aSeed * 400.0, 420.0) - 210.0;
    p.x += sin(uTime * .3 + aSeed * 20.0) * 8.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vA = (.35 + .65 * fract(aSeed * 7.3)) * (1.0 - smoothstep(150.0, 210.0, abs(p.y)));
    gl_PointSize = uSize * (300.0 / -mv.z) * (.6 + fract(aSeed * 3.1));
    gl_Position = projectionMatrix * mv;
  }`;
const DOT_FRAG = `
  uniform float uReveal; varying float vA;
  void main(){
    vec2 q = gl_PointCoord - .5; float r = length(q);
    gl_FragColor = vec4(vec3(.55, .85, 1.0), smoothstep(.5, .0, r) * vA * .55 * uReveal);
  }`;

function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(225,246,255,.9)"); r.addColorStop(.3, "rgba(110,200,255,.38)"); r.addColorStop(.65, "rgba(60,160,255,.08)"); r.addColorStop(1, "rgba(60,160,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function mount(root) {
  const base = new URL(root.getAttribute("data-assets") || "assets/knee-hero/", document.baseURI).href;
  const canvas = root.querySelector('canvas[data-glass-view="hero"]');
  if (!canvas) return;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const PANEL = root.hasAttribute("data-kj-panel");

  /* ---------- the CT bones, centred on the joint ---------- */
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const filesUrl = window.__MSC_FILES && window.__MSC_FILES["knee-bones.glb"];   // single-file share copy
  const gltf = await loader.loadAsync(filesUrl || base + "knee-bones.glb");
  gltf.scene.updateMatrixWorld(true);
  const JOINT = new THREE.Vector3(190, -470, -235);   // between the femoral condyles and the tibial plateau (scan mm)
  const bake = (re) => {   // scan mesh -> plain float geometry, centred on the joint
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

  // a thin shell on part of a bone (cartilage): the triangles that pass `keep`, pushed out along their normals
  const shell = (g, keep, push) => {
    const pos = g.getAttribute("position"), nor = g.getAttribute("normal"), idx = g.index.array, P = [], N = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), na = new THREE.Vector3(), nb = new THREE.Vector3(), nc = new THREE.Vector3();
    for (let i = 0; i < idx.length; i += 3) {
      a.fromBufferAttribute(pos, idx[i]); b.fromBufferAttribute(pos, idx[i + 1]); c.fromBufferAttribute(pos, idx[i + 2]);
      na.fromBufferAttribute(nor, idx[i]); nb.fromBufferAttribute(nor, idx[i + 1]); nc.fromBufferAttribute(nor, idx[i + 2]);
      if (!keep(a, b, c, na, nb, nc)) continue;
      for (const [p, n] of [[a, na], [b, nb], [c, nc]]) { P.push(p.x + n.x * push, p.y + n.y * push, p.z + n.z * push); N.push(n.x, n.y, n.z); }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    return out;
  };

  /* ---------- materials ---------- */
  const U = { uJoint: { value: new THREE.Vector3() }, uReveal: { value: 1 }, uPulse: { value: 1 }, uTime: { value: 0 } };
  const soft = { uReveal: { value: 1 } };    // soft tissue fades with the tendon / ligament visibility (opens up in step 2)
  const boneMat = (fade) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BONE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uJoint: U.uJoint, uReveal: U.uReveal, uPulse: U.uPulse, uFade: { value: new THREE.Vector2(fade[0], fade[1]) } } });
  const glowMat = (fade) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uJoint: U.uJoint, uReveal: U.uReveal, uPulse: U.uPulse, uFade: { value: new THREE.Vector2(fade[0], fade[1]) } } });
  const pearlMat = (col, alpha) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: PEARL_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uCol: { value: new THREE.Color(col) }, uAlpha: { value: alpha }, uReveal: U.uReveal } });
  const fibreMat = (belly, edge, alpha, rev) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FIBRE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uBelly: { value: new THREE.Color(belly) }, uEdge: { value: new THREE.Color(edge) }, uAlpha: { value: alpha }, uReveal: rev, uTime: U.uTime } });
  const tendonMat = fibreMat(0xa9c4dc, 0xf2f9ff, .14, soft.uReveal), ligMat = fibreMat(0x9fbfda, 0xeaf6ff, .14, soft.uReveal);
  const muscleMat = fibreMat(0xa8323e, 0xff8f80, .08, soft.uReveal);

  /* ---------- the joint: three groups that move apart in step 2 ---------- */
  const knee = new THREE.Group(), femG = new THREE.Group(), tibG = new THREE.Group(), patG = new THREE.Group();
  knee.add(femG, tibG, patG);
  const scene = new THREE.Scene(); scene.add(knee);
  const addBone = (g, grp, fade) => {
    const m = new THREE.Mesh(g, boneMat(fade)); m.renderOrder = 1; grp.add(m);
    const gl = new THREE.Mesh(g, glowMat(fade)); gl.renderOrder = 5; grp.add(gl);
    return m;
  };
  const femur = addBone(gFem, femG, [60, 150]);
  const tibia = addBone(gTib, tibG, [55, 145]);
  const patella = gPat ? addBone(gPat, patG, [400, 500]) : null;

  // articular cartilage: the lower ends of the femoral condyles + trochlea, and the top of the tibial plateau
  gFem.computeBoundingBox(); gTib.computeBoundingBox();
  const femLow = gFem.boundingBox.min.y, tibTop = gTib.boundingBox.max.y;
  const cartF = new THREE.Mesh(shell(gFem, (a, b, c) => (a.y + b.y + c.y) / 3 < femLow + 34, 1.4), pearlMat(0xbfe6ff, .3));
  const cartT = new THREE.Mesh(shell(gTib, (a, b, c, na, nb, nc) => (a.y + b.y + c.y) / 3 > tibTop - 9 && (na.y + nb.y + nc.y) / 3 > .35, 1.2), pearlMat(0xbfe6ff, .34));
  cartF.renderOrder = cartT.renderOrder = 2; femG.add(cartF); tibG.add(cartT);

  // menisci: two C-shaped rings on the plateau (medial = -x side, a wider C; lateral = +x side, nearly an O)
  const plateau = (side) => {   // centre of one half of the plateau top
    const a = gTib.getAttribute("position"), c = new THREE.Vector3(); let k = 0;
    for (let i = 0; i < a.count; i++) { const y = a.getY(i), x = a.getX(i); if (y > tibTop - 7 && Math.sign(x) === side) { c.x += x; c.y += y; c.z += a.getZ(i); k++; } }
    return c.multiplyScalar(1 / Math.max(1, k));
  };
  const menG = new THREE.Group(); tibG.add(menG);
  const menMat = pearlMat(0xd8f0ff, .38);
  const menisci = [];
  for (const [side, arc, R] of [[-1, Math.PI * 1.55, 15], [1, Math.PI * 1.8, 13]]) {
    const c = plateau(side);
    const geo = new THREE.TorusGeometry(R, 3.3, 14, 56, arc);
    geo.rotateX(-Math.PI / 2); geo.scale(1, .8, 1);
    const m = new THREE.Mesh(geo, menMat); m.renderOrder = 3;
    // open side of the C faces the middle of the knee (towards x = 0)
    m.rotation.y = (side > 0 ? Math.PI : 0) + (Math.PI * 2 - arc) / 2 + Math.PI / 2 * 0;
    m.position.set(c.x, tibTop + 1.5, c.z);
    menG.add(m); menisci.push(m);
  }

  // a band between two points (ligament / tendon): a flattened capsule with fibre stripes
  const band = (from, to, r, flat, mat, grp, widthAxis) => {
    const d = new THREE.Vector3().subVectors(to, from), L = d.length();
    const geo = new THREE.CylinderGeometry(r, r, L, 20, 8, true);
    // CylinderGeometry uv.y runs along the length, uv.x around: right for the fibre shader
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 4;
    m.position.copy(from).lerp(to, .5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    m.scale.set(widthAxis === "x" ? 1 : flat, 1, widthAxis === "x" ? flat : 1);
    grp.add(m); return m;
  };
  // bone landmarks (scan space, joint-centred)
  const ext = (g, yLo, yHi, pick) => {   // extreme vertex in a height slab
    const a = g.getAttribute("position"); let best = null, bv = -Infinity; const v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (v.y < yLo || v.y > yHi) continue; const s = pick(v); if (s > bv) { bv = s; best = v.clone(); } }
    return best || new THREE.Vector3();
  };
  // (in this scan the fibula is on the +x side: lateral = +x, medial = -x)
  const medEpi = ext(gFem, femLow + 18, femLow + 40, (v) => -v.x), latEpi = ext(gFem, femLow + 18, femLow + 40, (v) => v.x);
  const medTib = ext(gTib, tibTop - 60, tibTop - 45, (v) => -v.x), fibHead = ext(gTib, tibTop - 40, tibTop - 22, (v) => v.x);
  const tubercle = ext(gTib, tibTop - 42, tibTop - 30, (v) => v.z);
  gPat && gPat.computeBoundingBox();
  const pb = gPat ? gPat.boundingBox : new THREE.Box3(new THREE.Vector3(-10, 5, 30), new THREE.Vector3(10, 40, 50));
  const patTop = new THREE.Vector3((pb.min.x + pb.max.x) / 2, pb.max.y - 2, (pb.min.z + pb.max.z) / 2 + 2);
  const patLow = new THREE.Vector3((pb.min.x + pb.max.x) / 2, pb.min.y + 3, (pb.min.z + pb.max.z) / 2 + 2);
  // collateral ligaments (inside the femur / tibia groups' common space: they belong to the tibia so they stretch from it)
  const ligG = new THREE.Group(); knee.add(ligG);
  const mcl = band(medEpi.clone().add(new THREE.Vector3(-1.5, 0, 0)), medTib.clone().add(new THREE.Vector3(-1.5, 0, 0)), 7, .22, ligMat, ligG, "z");
  const lcl = band(latEpi.clone().add(new THREE.Vector3(1.5, 0, 0)), fibHead.clone().add(new THREE.Vector3(1, 0, 0)), 4.5, .35, ligMat, ligG, "z");
  // cruciate ligaments crossing in the middle of the joint
  const acl = band(new THREE.Vector3(-8, 14, -6), new THREE.Vector3(4, -4, 12), 3.4, .7, ligMat, ligG);
  const pcl = band(new THREE.Vector3(8, 14, 4), new THREE.Vector3(-2, -4, -16), 3.6, .7, ligMat, ligG);
  // data-kj-focus="acl" (the ACL page): the ACL is the injured part, a red glowing ligament that stays visible in every step,
  // with a soft red glow pulsing around it
  const FOCUS = root.getAttribute("data-kj-focus");
  let focusGlow = null;
  if (FOCUS === "acl") {
    acl.material = fibreMat(0xd8323f, 0xffa08f, .55, { value: 1 });
    acl.scale.multiplyScalar(1.25); acl.renderOrder = 6;
    const fc = document.createElement("canvas"); fc.width = fc.height = 128;
    const fg = fc.getContext("2d"), fr = fg.createRadialGradient(64, 64, 0, 64, 64, 64);
    fr.addColorStop(0, "rgba(255,150,130,.95)"); fr.addColorStop(.35, "rgba(255,70,70,.4)"); fr.addColorStop(1, "rgba(255,40,40,0)");
    fg.fillStyle = fr; fg.fillRect(0, 0, 128, 128);
    const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
    focusGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    focusGlow.position.copy(acl.position); focusGlow.scale.setScalar(46); focusGlow.renderOrder = 7; ligG.add(focusGlow);
  }
  // patellar tendon (kneecap -> shin), quadriceps tendon and muscle (above the kneecap, on the front of the femur)
  const patTendon = band(patLow, tubercle.clone().add(new THREE.Vector3(0, 0, 2)), 11, .22, tendonMat, ligG, "x");
  const quadTop = new THREE.Vector3(patTop.x, patTop.y + 46, patTop.z - 14);
  const quadTendon = band(patTop, quadTop, 12, .22, tendonMat, femG, "x");
  const muscleGeo = (() => {   // spindle from just above the tendon up the thigh
    const prof = [], len = 175;
    for (let i = 0; i <= 24; i++) { const s = i / 24; prof.push(new THREE.Vector2(i === 0 || i === 24 ? .01 : 21 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.05)), .7), s * len)); }
    const g = new THREE.LatheGeometry(prof, 40); g.scale(1, 1, .55); return g;
  })();
  const quad = new THREE.Mesh(muscleGeo, muscleMat); quad.renderOrder = 4;
  quad.position.set(quadTop.x, quadTop.y - 22, quadTop.z - 10); quad.rotation.x = -.06; femG.add(quad);

  // joint halo + scan ring + floating particles
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(150); halo.renderOrder = 6; scene.add(halo);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(70, .9, 8, 120), ringMat); ring.rotation.x = Math.PI / 2; ring.renderOrder = 7; scene.add(ring);
  const ringDisc = new THREE.Mesh(new THREE.RingGeometry(20, 70, 96), new THREE.MeshBasicMaterial({ color: 0x3fa9ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  ringDisc.rotation.x = Math.PI / 2; ringDisc.renderOrder = 7; scene.add(ringDisc);
  const NP = small ? 90 : 170, dp = new Float32Array(NP * 3), ds = new Float32Array(NP);
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < NP; i++) { const a = rnd() * Math.PI * 2, r = 60 + rnd() * 190; dp[i * 3] = Math.cos(a) * r; dp[i * 3 + 1] = (rnd() - .5) * 420; dp[i * 3 + 2] = Math.sin(a) * r; ds[i] = rnd(); }
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute("position", new THREE.BufferAttribute(dp, 3)); dgeo.setAttribute("aSeed", new THREE.BufferAttribute(ds, 1));
  const dots = new THREE.Points(dgeo, new THREE.ShaderMaterial({ vertexShader: DOT_VERT, fragmentShader: DOT_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.uTime, uSize: { value: small ? 5 : 6 }, uReveal: U.uReveal } }));
  dots.renderOrder = 0; scene.add(dots);

  /* ---------- label anchors (keys = the data-glass-label tags in the banner) ---------- */
  const anchor = (grp, p) => { const o = new THREE.Object3D(); o.position.copy(p); grp.add(o); return o; };
  const condyleFront = ext(gFem, femLow, femLow + 14, (v) => v.z + v.x * .2);
  const anchors = {
    quadMuscle: anchor(femG, new THREE.Vector3(quad.position.x, quad.position.y + 48, quad.position.z + 11)),
    femur: anchor(femG, new THREE.Vector3(-16, 72, -8)),
    quadTendon: anchor(femG, patTop.clone().lerp(quadTop, .55).add(new THREE.Vector3(0, 0, 3))),
    patella: anchor(patG, new THREE.Vector3((pb.min.x + pb.max.x) / 2, (pb.min.y + pb.max.y) / 2, pb.max.z - 2)),
    cartilage: anchor(femG, condyleFront.clone().add(new THREE.Vector3(0, 2, 1))),
    meniscus: anchor(menG, menisci[0].position.clone().add(new THREE.Vector3(2, 1, 12))),
    patTendon: anchor(ligG, patLow.clone().lerp(tubercle, .5).add(new THREE.Vector3(0, 0, 3))),
    ligament: anchor(ligG, latEpi.clone().lerp(fibHead, .5).add(new THREE.Vector3(2, 0, 0))),
    fibula: anchor(tibG, fibHead.clone().add(new THREE.Vector3(1, -26, 0))),
    tibia: anchor(tibG, new THREE.Vector3(6, -78, 8)),
    // the parts named on the meniscus-tear diagram (medial = -x, lateral = +x)
    medMeniscus: anchor(menG, menisci[0].position.clone().add(new THREE.Vector3(1, 1, 13))),
    latMeniscus: anchor(menG, menisci[1].position.clone().add(new THREE.Vector3(-1, 1, 11))),
    mcl: anchor(ligG, mcl.position.clone().add(new THREE.Vector3(-2, 0, 0))),
    lcl: anchor(ligG, lcl.position.clone().add(new THREE.Vector3(2, 0, 0))),
    acl: anchor(ligG, acl.position.clone()),
    pcl: anchor(ligG, pcl.position.clone()),
  };
  // the tendon / ligament group follows the tibia (so the bands stretch from it as the joint opens)
  const tibRest = new THREE.Vector3();

  /* ---------- renderer / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: small ? "default" : "low-power" });
  renderer.setClearColor(0x000000, 0); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.25)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(28, 1, 5, 6000);
  const v = { canvas, renderer, camera, kind: "hero", visible: true, w: 0, h: 0 };
  v.size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w === v.w && h === v.h) return; v.w = w; v.h = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  v.size();
  if ("ResizeObserver" in window) new ResizeObserver(v.size).observe(canvas);

  /* ---------- labels: tag + leader line + dot, following the 3D points ---------- */
  const NS = "http://www.w3.org/2000/svg", lineSvg = root.querySelector(".msc-knee__labels--glass .msc-knee__lines");
  const labels = [...root.querySelectorAll("[data-glass-label]")].map((tag, i) => {
    const L = { tag, key: tag.getAttribute("data-glass-label"), i, line: null, dot: null };
    if (lineSvg) { L.line = document.createElementNS(NS, "line"); L.dot = document.createElementNS(NS, "circle"); L.dot.setAttribute("r", "3.5"); lineSvg.append(L.line, L.dot); }
    return L;
  }).filter((L) => anchors[L.key]);
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const pv = new THREE.Vector3(), jw = new THREE.Vector3();
  const hdrH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 80;
  function placeLabels() {
    const p = ps, W = v.w, H = v.h, mobile = W <= 820;
    if (lineSvg) lineSvg.setAttribute("viewBox", "0 0 " + W + " " + H);
    knee.getWorldPosition(jw); jw.project(camera); const kx = (jw.x + 1) / 2 * W;
    const placed = { l: [], r: [] }, pts = [];
    const PHONE_KEYS = ["femur", "patella", "cartilage", "meniscus", "tibia"];
    for (const L of labels) {
      let o = sm(.71 + L.i * .012, .76 + L.i * .012, p);
      if (mobile && labels.length > 5 && !PHONE_KEYS.includes(L.key)) o = 0;   // a short set of labels all fit on phones
      L.tag.style.opacity = o.toFixed(3);
      if (L.line) { L.line.style.opacity = o.toFixed(3); L.dot.style.opacity = o.toFixed(3); }
      if (o <= 0) continue;
      anchors[L.key].getWorldPosition(pv).project(camera);
      pts.push({ L, x: (pv.x + 1) / 2 * W, y: (1 - pv.y) / 2 * H });
    }
    pts.sort((a, b) => a.y - b.y);
    const hdr = hdrH();
    // tags on the left must stay clear of the banner text: points whose tag would cross the text go to the right side
    // (on phones / narrow screens the text sits under the knee instead: tags stay above its top edge)
    let textR = 0, textT = H;
    {
      const cr = canvas.getBoundingClientRect();
      for (const el of root.querySelectorAll(".msc-knee__station--end > *")) {
        const r = el.getBoundingClientRect(); if (!r.width) continue;
        if (mobile) textT = Math.min(textT, r.top - cr.top); else textR = Math.max(textR, r.right - cr.left);
      }
    }
    for (const P of pts) P.left = P.x < kx && (!textR || P.x - (labels.length <= 5 ? 130 : 70) - P.L.tag.offsetWidth > textR + 16);
    // a short set (the meniscus diagram's five parts): longer pointers, tags fanned out evenly above and below the joint
    const few = labels.length <= 5, fan = {};
    if (few) for (const side of ["l", "r"]) {
      const S = pts.filter((P) => P.left === (side === "l")); if (!S.length) continue;
      const step = (S[0].L.tag.offsetHeight || 30) + (mobile ? 16 : 46), mid = S.reduce((s, P) => s + P.y, 0) / S.length;
      S.forEach((P, k) => { fan[P.L.key] = mid + (k - (S.length - 1) / 2) * step; });
    }
    for (const P of pts) {
      const L = P.L, tw = L.tag.offsetWidth, th = L.tag.offsetHeight, gap = mobile ? 26 : (few ? 130 : 70);
      const left = P.left;
      // a point left of the joint whose tag goes right: start the tag past the joint, so the pointer crosses the knee
      let tx = left ? P.x - gap - tw : Math.max(P.x, kx + 40) + gap * (P.x < kx ? .6 : 1);
      tx = Math.max(8, Math.min(W - tw - 8, tx));
      const bottom = mobile ? Math.max(hdr + 12 + th * 2, Math.min(H * .56, textT - 10) - th) : H - th - (left ? 16 : 96);
      let ty = Math.max(hdr + 12, Math.min(bottom, (fan[L.key] != null ? fan[L.key] : P.y) - th / 2)); const list = placed[left ? "l" : "r"];
      for (const y of list) if (Math.abs(y - ty) < th + 6) ty = y + th + 6;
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

  /* ---------- per-frame pose ---------- */
  const progress = () => parseFloat(root.style.getPropertyValue("--msc-p")) || 0;
  let ps = progress(), spin = -.5;
  const FACE = -.62;   // held angle in steps 2-3: three-quarter view, kneecap turned towards the text on the left
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function pose(t) {
    const a = sm(.27, .4, ps), b = sm(.61, .72, ps), mobile = v.w <= 820;
    // joint opening: 0 in step 1, fully open in step 2, slightly open in step 3 (cartilage + menisci stay visible)
    const O = window.__kjOverride;   // ?msc-debug stills only (e.g. the meniscus page's anatomy picture)
    // panel mode ([data-kj-panel], a card on the page, not the banner): keeps turning, the joint gently opens and closes
    // so the menisci show, the scan ring keeps sweeping; framed in the middle with no site header to allow for
    const e = O && O.open != null ? O.open : PANEL ? .26 + .16 * Math.sin(t * .7) : a * (1 - b) + b * .38;
    femG.position.set(0, 34 * e, 0); tibG.position.set(0, -26 * e, 0); patG.position.set(0, 12 * e, 22 * e);
    menG.position.set(0, 13 * e, 0);
    ligG.position.copy(tibG.position);
    // tendons / ligaments step aside while the joint is open
    soft.uReveal.value = 1 - .85 * a * (1 - b) - .25 * b * 0;
    // turning: free slow spin in step 1, settles to the held three-quarter view
    const settle = sm(.2, .45, ps);
    const ang = spin + wrap(FACE - spin) * settle + Math.sin(t * .35) * .07 * settle;
    knee.rotation.set(0, O && O.ang != null ? O.ang : ang, 0);
    if (O && O.soft != null) soft.uReveal.value = O.soft;
    // scan ring sweeps up and down the joint during step 2
    const sc = O ? 0 : PANEL ? .8 : a * (1 - b);
    ring.position.y = Math.sin(t * 1.1) * 70; ringDisc.position.y = ring.position.y;
    ringMat.opacity = .75 * sc; ringDisc.material.opacity = .12 * sc;
    ring.scale.setScalar(1 + .06 * Math.sin(t * 2.2)); ringDisc.scale.copy(ring.scale);
    U.uPulse.value = .92 + Math.sin(t * 1.5) * .08;
    if (focusGlow) { focusGlow.material.opacity = .65 + .35 * Math.sin(t * 2.4); focusGlow.scale.setScalar(42 + 8 * Math.sin(t * 2.4)); }
    halo.material.opacity = (.55 + .25 * Math.sin(t * 1.5)) * (.7 + .3 * sc + .3 * b);
    // camera: frames the joint in the free area below the header; closer in step 3
    const hdr = PANEL ? 0 : Math.min(v.h * .3, hdrH()), free = Math.max(.4, (v.h - hdr) / v.h);
    const tanF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const span = O && O.span ? O.span : PANEL ? 250 : (mobile ? 270 : 250) * (1 + .2 * a * (1 - b)) * (1 - .1 * b);   // mm of the knee shown in the free height
    const dist = (span / free) / 2 / tanF / (mobile ? Math.min(1, camera.aspect * 1.6) : 1);
    const el = .1 + .06 * b;
    camera.position.set(0, Math.sin(el) * dist, Math.cos(el) * dist);
    camera.lookAt(0, -4 * b, 0);
    let ax = mobile ? .5 : .7 + b * .04, ay = mobile ? (hdr / v.h) + free * .33 : (hdr / v.h) + free * .5;
    if (O && O.ax != null) { ax = O.ax; ay = O.ay; }
    if (PANEL) { ax = .5; ay = .5; }
    camera.setViewOffset(v.w, v.h, -(ax - .5) * v.w, -(ay - .5) * v.h, v.w, v.h);
    scene.updateMatrixWorld(true);
    U.uJoint.value.set(0, 0, 0).applyMatrix4(knee.matrixWorld);
    halo.position.copy(U.uJoint.value);
    U.uReveal.value = 1;
  }

  /* ---------- loop (only while on screen) ---------- */
  const clock = new THREE.Clock();
  let raf = 0, t = 0, shown = false;
  if (/[?&]msc-debug\b/.test(location.search)) window.__glassSnap = (view, at) => {
    ps = progress(); if (at != null) t = at;
    v.size(); pose(t); renderer.render(scene, camera); if (labels.length) placeLabels();
    return new Promise((done) => canvas.toBlob(done, "image/webp", .9));
  };
  // ?msc-debug: where each label anchor lands on the canvas (px), for placing pins on a still
  if (/[?&]msc-debug\b/.test(location.search)) window.__kjAnchors = () => {
    const out = {}; for (const k in anchors) { anchors[k].getWorldPosition(pv).project(camera); out[k] = [Math.round((pv.x + 1) / 2 * v.w), Math.round((1 - pv.y) / 2 * v.h)]; }
    return out;
  };
  function frame() {
    raf = 0;
    if (!v.visible || document.hidden) return;
    const dt = Math.min(.05, clock.getDelta()); t += dt; U.uTime.value = t;
    ps += (progress() - ps) * Math.min(1, dt * 11);
    spin += dt * .32 * (1 - sm(.2, .45, ps));
    v.size(); pose(t); renderer.render(scene, camera);
    if (labels.length) placeLabels();
    if (!shown) { shown = true; root.classList.add("is-3d"); }
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf) { clock.getDelta(); raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver((es) => { v.visible = es[0].isIntersecting; if (v.visible) start(); }, { rootMargin: "80px" }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) start(); });
  start();
}
