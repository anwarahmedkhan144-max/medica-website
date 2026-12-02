// Packs the BodyParts3D hip models (binary STL, ~14 MB) into one small file for the live 3D hip banner:
//   node scripts/pack-hip-models.mjs [bp3d-folder]   ->  public/assets/models/hip-parts.bin (+ SOURCES.txt)
// Per mesh: vertices welded, simplified by vertex clustering (grid of `cell` mm), positions stored as Int16 (0.02 mm steps),
// triangle indices as Uint16 / Uint32. Coordinates are left as in BodyParts3D (mm, z up); assets/js/hip-joint-3d.js turns them.
// File layout: "HIP1" | uint32 JSON length | JSON (mesh list) | padding to 4 bytes | data blocks (each 4-byte aligned).
// Models: BodyParts3D, (c) The Database Center for Life Science, CC Attribution-Share Alike 2.1 Japan.
import fs from 'node:fs';
import path from 'node:path';

const SRC = process.argv[2] || 'C:/Users/HI/Desktop/Medicawebsite/.claude/models/bp3d';
const OUTDIR = path.resolve('public/assets/models');
const PARTS = [
  { id: '16586', key: 'pelvis', cell: 0 },    // right hip bone (small already: keep every vertex)
  { id: '24474', key: 'femur', cell: 0 },     // right femur
  { id: '16202', key: 'sacrum', cell: 2.6 },
  { id: '22330', key: 'gmed', cell: 3.2 },    // gluteus medius
  { id: '22332', key: 'gmin', cell: 3.2 },    // gluteus minimus
  { id: '22322', key: 'ilia', cell: 3.2 },    // iliacus
  { id: '22342', key: 'psoas', cell: 3.2 },   // psoas major
];
const Q = 0.02;   // mm per Int16 step (range +-655 mm)

function readStl(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(80), pos = new Float32Array(n * 9);
  for (let t = 0; t < n; t++) { const o = 84 + t * 50 + 12; for (let k = 0; k < 9; k++) pos[t * 9 + k] = b.readFloatLE(o + k * 4); }
  return pos;
}
// weld (cell 0: exact 0.01 mm) or cluster (cell > 0: average of the points in each grid cell), drop collapsed triangles
function simplify(tri, cell) {
  const size = cell || 0.01, map = new Map(), sum = [], cnt = [], idx = [];
  const id = (x, y, z) => {
    const key = Math.round(x / size) + ',' + Math.round(y / size) + ',' + Math.round(z / size);
    let i = map.get(key);
    if (i === undefined) { i = cnt.length; map.set(key, i); sum.push(0, 0, 0); cnt.push(0); }
    sum[i * 3] += x; sum[i * 3 + 1] += y; sum[i * 3 + 2] += z; cnt[i]++;
    return i;
  };
  const seen = new Set();
  for (let t = 0; t < tri.length; t += 9) {
    const a = id(tri[t], tri[t + 1], tri[t + 2]), b = id(tri[t + 3], tri[t + 4], tri[t + 5]), c = id(tri[t + 6], tri[t + 7], tri[t + 8]);
    if (a === b || b === c || a === c) continue;
    const k = [a, b, c].sort((p, q) => p - q).join(',');
    if (seen.has(k)) continue; seen.add(k);
    idx.push(a, b, c);
  }
  // keep only used vertices, renumbered
  const used = new Int32Array(cnt.length).fill(-1), verts = [];
  const out = idx.map((i) => { if (used[i] < 0) { used[i] = verts.length / 3; verts.push(sum[i * 3] / cnt[i], sum[i * 3 + 1] / cnt[i], sum[i * 3 + 2] / cnt[i]); } return used[i]; });
  return { verts, idx: out };
}

fs.mkdirSync(OUTDIR, { recursive: true });
const meshes = [], blocks = [];
let offset = 0;
const add = (buf) => { const pad = (4 - (buf.byteLength % 4)) % 4; blocks.push(Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength), Buffer.alloc(pad)); const o = offset; offset += buf.byteLength + pad; return o; };
for (const p of PARTS) {
  const tri = readStl(path.join(SRC, `FMA${p.id}.stl`));
  const { verts, idx } = simplify(tri, p.cell);
  const center = [0, 1, 2].map((k) => { let lo = Infinity, hi = -Infinity; for (let i = k; i < verts.length; i += 3) { lo = Math.min(lo, verts[i]); hi = Math.max(hi, verts[i]); } return (lo + hi) / 2; });
  const q = new Int16Array(verts.length);
  for (let i = 0; i < verts.length; i++) q[i] = Math.round((verts[i] - center[i % 3]) / Q);
  const big = verts.length / 3 > 65535, ix = big ? new Uint32Array(idx) : new Uint16Array(idx);
  meshes.push({ key: p.key, fma: 'FMA' + p.id, vcount: verts.length / 3, icount: idx.length, idx32: big, center: center.map((c) => +c.toFixed(3)), q: Q, pos: add(q), ind: add(ix) });
  console.log(`${p.key.padEnd(7)} ${String(tri.length / 9).padStart(6)} -> ${String(idx.length / 3).padStart(6)} triangles, ${verts.length / 3} vertices`);
}
const json = Buffer.from(JSON.stringify({ q: Q, meshes }));
const jpad = (4 - ((8 + json.length) % 4)) % 4;
const head = Buffer.alloc(8); head.write('HIP1', 0, 'ascii'); head.writeUInt32LE(json.length + jpad, 4);
const file = Buffer.concat([head, json, Buffer.alloc(jpad, 0x20), ...blocks]);
fs.writeFileSync(path.join(OUTDIR, 'hip-parts.bin'), file);
fs.writeFileSync(path.join(OUTDIR, 'SOURCES.txt'),
  'hip-parts.bin: right hip bone (FMA16586), right femur (FMA24474), sacrum (FMA16202), right gluteus medius (FMA22330),\n' +
  'right gluteus minimus (FMA22332), right iliacus (FMA22322), right psoas major (FMA22342), simplified and packed by\n' +
  'scripts/pack-hip-models.mjs. Source: BodyParts3D, (c) The Database Center for Life Science, licensed under\n' +
  'CC Attribution-Share Alike 2.1 Japan (https://creativecommons.org/licenses/by-sa/2.1/jp/). This packed file is shared\n' +
  'under the same licence.\n');
console.log(`hip-parts.bin: ${(file.length / 1024).toFixed(0)} KB`);
