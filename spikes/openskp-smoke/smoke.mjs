// Throwaway spike (M0-A4 reduced): prints only metrics, never file content.
import { readFileSync } from 'node:fs';
import { parseSkp, buildScene, createVff, checkIntegrity, toGLB } from 'openskp';
const path = process.argv[2];
const buf = readFileSync(path);
const t0 = performance.now();
const model = parseSkp(buf);
const t1 = performance.now();
let faces = 0, verts = 0;
for (const [, d] of model.definitions) { faces += d.faces.length; verts += d.vertices.length; }
const scene = buildScene(buf);
const t2 = performance.now();
const glb = toGLB(scene);
const t3 = performance.now();
const vff = createVff();
const m = vff.addMaterial('Test', [200, 85, 55]);
vff.addFace([[0,0,0],[1000,0,0],[1000,800,0],[0,800,0]], { material: m });
const out = vff.toBytes();
console.log(JSON.stringify({
  sizeMB: +(buf.length/1e6).toFixed(1), version: model.version,
  definitions: model.definitions.size, faces, verts,
  materials: model.materials?.length, layers: model.layers.length,
  primitives: scene.glbPrimitives.length, glbMB: +(glb.byteLength/1e6).toFixed(1),
  parseMs: Math.round(t1-t0), sceneMs: Math.round(t2-t1), glbMs: Math.round(t3-t2),
  heapMB: Math.round(process.memoryUsage().rss/1e6),
  writeOk: checkIntegrity(out), writeBytes: out.length, node: process.version
}, null, 1));
