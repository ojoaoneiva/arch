/**
 * Grass blades on the terrain of the realistic render (M5C.17, ADR-059). One tuft is a few thin
 * bent triangles, dark at the root and light at the tip (vertex colours); grass-scatter.ts
 * places thousands of copies of it, drawn as instances in one call. Blades receive the sun's
 * shadow but cast none (thousands of tiny shadows cost much and show little).
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { MeshStandardNodeMaterial } from "three/webgpu";
import { seededRandom, TUFT_STRIDE } from "../grass-scatter.ts";
import { swaying } from "./wind.ts";

const BLADES = 7;
const ROOT = new Color(0x2f4a1c);
const TIP = new Color(0x93ad55);

/** One tuft: blades around its centre, each a thin triangle leaning outwards. */
export const tuftGeometry = (): BufferGeometry => {
  const random = seededRandom(7);
  const positions: number[] = [];
  const colors: number[] = [];
  for (let b = 0; b < BLADES; b += 1) {
    const angle = (b / BLADES) * Math.PI * 2 + random();
    const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
    const [height, width, lean] = [0.1 + random() * 0.12, 0.012, 0.03 + random() * 0.06];
    const [ox, oz] = [dx * 0.03 * random(), dz * 0.03 * random()];
    positions.push(ox - dz * width, 0, oz + dx * width);
    positions.push(ox + dz * width, 0, oz - dx * width);
    positions.push(ox + dx * lean, height, oz + dz * lean);
    const tip = TIP.clone().lerp(ROOT, random() * 0.35);
    colors.push(...ROOT.toArray(), ...ROOT.toArray(), ...tip.toArray());
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  geometry.computeVertexNormals();
  return geometry;
};

/** The lawn of the render: every tuft of `tufts` (TUFT_STRIDE numbers each). */
export const grassMesh = (tufts: Float32Array): InstancedMesh => {
  const count = Math.floor(tufts.length / TUFT_STRIDE);
  const material = new MeshStandardNodeMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0,
    side: DoubleSide,
  });
  material.positionNode = swaying(0.22, 0.07);
  const mesh = new InstancedMesh(tuftGeometry(), material, count);
  const [matrix, turn, up] = [new Matrix4(), new Quaternion(), new Vector3(0, 1, 0)];
  for (let i = 0; i < count; i += 1) {
    const k = i * TUFT_STRIDE;
    const at = new Vector3(tufts[k] ?? 0, tufts[k + 1] ?? 0, tufts[k + 2] ?? 0);
    const size = tufts[k + 4] ?? 1;
    turn.setFromAxisAngle(up, tufts[k + 3] ?? 0);
    mesh.setMatrixAt(i, matrix.compose(at, turn, new Vector3(size, size, size)));
  }
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
};
