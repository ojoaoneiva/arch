// Throwaway: read a .skp, rebuild its triangles in a new 2021+ .skp. Prints metrics only.
import { readFileSync } from 'node:fs';
import { buildScene, worldPositions, createVff, checkIntegrity } from 'openskp';
const [, , src, dst] = process.argv;
const scene = buildScene(readFileSync(src));
const vff = createVff();
const mat = vff.addMaterial('Grafita', [150, 120, 90]);
const IN = 39.37007874; // metres -> inches; Y-up -> Z-up
let tris = 0, skipped = 0;
for (const p of scene.glbPrimitives) {
  const w = worldPositions(p), ix = p.indices;
  const pt = (i) => [w[i*3]*IN, -w[i*3+2]*IN, w[i*3+1]*IN];
  for (let k = 0; k < ix.length; k += 3) {
    try { vff.addFace([pt(ix[k]), pt(ix[k+1]), pt(ix[k+2])], { material: mat }); tris++; }
    catch { skipped++; }
  }
}
const t0 = performance.now(); vff.save(dst);
console.log(JSON.stringify({ tris, skipped, saveMs: Math.round(performance.now()-t0), ok: checkIntegrity(readFileSync(dst)) }));
