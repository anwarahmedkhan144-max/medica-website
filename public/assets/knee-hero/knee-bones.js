/* Real CT knee bones (knee-bones.glb: NIH 3D femur / tibia+fibula / patella, CC0 — see knee-bones-LICENSE.txt)
   fitted onto a rigged leg. Shared by knee-hero-3d.js and knee-bend-3d.js; the caller passes its own THREE.

   fitKneeBones(THREE, bonesScene, { thigh, shin, foot, front, material, mirror, layer }) -> { femur, tibia, patella }
   - Call it while the model is in its rest pose; the meshes are parented to the thigh / shin bones, so they follow
     every pose and animation afterwards.
   - The scan is a right leg (units mm, +z = front). mirror: true flips it for a left leg. */
export function fitKneeBones(THREE, bonesScene, opt) {
  const { thigh, shin, foot, front, material, mirror = false, layer } = opt;
  bonesScene.updateMatrixWorld(true);

  // bake each scan mesh into plain float geometry in scan space (mm); meshopt quantization is undone here
  const grab = (re) => {
    let src = null; bonesScene.traverse((o) => { if (o.isMesh && re.test(o.name + " " + (o.parent ? o.parent.name : ""))) src = o; });
    if (!src) return null;
    const a = src.geometry.getAttribute("position"), n = a.count, out = new Float32Array(n * 3), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(a, i).applyMatrix4(src.matrixWorld); out[i * 3] = v.x * (mirror ? -1 : 1); out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(out, 3));
    if (src.geometry.index) {
      const idx = Array.from(src.geometry.index.array);
      if (mirror) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } // keep faces outward
      g.setIndex(idx);
    }
    g.computeVertexNormals();
    return g;
  };
  const gFemur = grab(/femur/i), gTib = grab(/tibia|fibula/i), gPat = grab(/patella/i);
  if (!gFemur || !gTib) throw new Error("knee-bones.glb: femur / tibia not found");

  // landmarks in scan space: centroid of a slab of vertices near the top or bottom of a bone
  const slab = (g, fromTop, frac) => {
    g.computeBoundingBox(); const bb = g.boundingBox, h = bb.max.y - bb.min.y, a = g.getAttribute("position");
    const lim = fromTop ? bb.max.y - h * frac : bb.min.y + h * frac, c = new THREE.Vector3(); let k = 0;
    for (let i = 0; i < a.count; i++) { const y = a.getY(i); if (fromTop ? y >= lim : y <= lim) { c.x += a.getX(i); c.y += y; c.z += a.getZ(i); k++; } }
    return c.multiplyScalar(1 / Math.max(1, k));
  };
  const femKnee = slab(gFemur, false, .08), femTop = slab(gFemur, true, .25);   // condyles / upper shaft + head
  const tibKnee = slab(gTib, true, .06), tibLow = slab(gTib, false, .08);       // plateau / ankle end
  const kneeCT = femKnee.clone().lerp(tibKnee, .5);
  const FRONT_CT = new THREE.Vector3(0, 0, 1);

  // rotation that maps scan axes (bone axis + front) onto the model's axes
  const basis = (axis, fwd) => {
    const y = axis.clone().normalize(), z = fwd.clone().addScaledVector(y, -fwd.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z);
    return new THREE.Matrix4().makeBasis(x, y, z);
  };
  const wp = (o) => o.getWorldPosition(new THREE.Vector3());
  const hipW = wp(thigh), kneeW = wp(shin), ankleW = wp(foot);

  const place = (geo, ctAxisFrom, ctAxisTo, modelFrom, modelTo, parent) => {
    const ctAxis = new THREE.Vector3().subVectors(ctAxisTo, ctAxisFrom);
    const mAxis = new THREE.Vector3().subVectors(modelTo, modelFrom);
    const s = mAxis.length() / ctAxis.length();
    const R = basis(mAxis, front).multiply(basis(ctAxis, FRONT_CT).invert());
    // world = T(modelKnee) * R * S * T(-kneeCT)
    const M = new THREE.Matrix4().makeTranslation(kneeW.x, kneeW.y, kneeW.z).multiply(R)
      .multiply(new THREE.Matrix4().makeScale(s, s, s)).multiply(new THREE.Matrix4().makeTranslation(-kneeCT.x, -kneeCT.y, -kneeCT.z));
    const mesh = new THREE.Mesh(geo, material);
    mesh.matrixAutoUpdate = true; mesh.frustumCulled = false; mesh.renderOrder = 3;
    if (layer != null) mesh.layers.set(layer);
    M.decompose(mesh.position, mesh.quaternion, mesh.scale);
    parent.updateMatrixWorld(true);
    parent.attach(mesh);           // keep this world transform, then follow the bone from now on
    return mesh;
  };
  const femur = place(gFemur, femKnee, femTop, kneeW, hipW, thigh);
  const tibia = place(gTib, tibKnee, tibLow, kneeW, ankleW, shin);
  // patella: rides in the groove at the front of the femur, so it uses the femur's mapping and stays on the
  // front of the knee as it bends (attached to the shin it would swing away from the joint in deep bends)
  const patella = gPat ? place(gPat, femKnee, femTop, kneeW, hipW, thigh) : null;
  return { femur, tibia, patella };
}
