/**
 * Thumbnails of plants (M9): each variant drawn by the pipeline's software rasterizer
 * (raster.ts), so the Figuras picker shows what each one looks like. Generated plants are
 * drawn from their document before the model step reduces it; library plants from the parts
 * of their closest level of detail.
 *
 * The view looks at the plant from the front, turned 30° and a little from above, fitted to
 * the image. Light: a sun from the upper left plus sky light. Drawn at twice the size and
 * halved, for smooth edges.
 */
import type { Document, Primitive } from "@gltf-transform/core";
import { decodeImage, fitWithin, type Pixels } from "../codecs.ts";
import { canvasFitting, draw, type P3, type Surface, type View } from "../raster.ts";

const [TURN, TILT] = [(30 * Math.PI) / 180, (12 * Math.PI) / 180];
const SUN: P3 = [-0.45, 0.75, 0.48];

/** View space: x right, y up, z towards the viewer. */
const toView: View = ([x, y, z]) => {
  const [rx, rz] = [
    x * Math.cos(TURN) - z * Math.sin(TURN),
    x * Math.sin(TURN) + z * Math.cos(TURN),
  ];
  return [rx, y * Math.cos(TILT) - rz * Math.sin(TILT), y * Math.sin(TILT) + rz * Math.cos(TILT)];
};

/** Sun and sky on a two-sided face with view-space normal `n`. */
const shade = (n: P3): number => {
  const facing = n[2] < 0 ? -1 : 1;
  const lit = Math.max(0, facing * (n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]));
  return 0.5 + 0.6 * lit;
};

/** Draws the surfaces into a canvas twice `size`, lit, then halves it. */
export const picture = (surfaces: readonly Surface[], size = 256): Pixels => {
  const canvas = canvasFitting(surfaces, toView, size * 2);
  const colour = new Uint8ClampedArray(canvas.width * canvas.height * 4);
  for (const s of surfaces)
    draw(canvas, s, toView, (at, c, n) => {
      const light = shade(n);
      colour.set([...c.map((x) => Math.min(255, x * light * 255)), 255], at * 4);
    });
  return fitWithin({ width: canvas.width, height: canvas.height, data: colour }, size);
};

type Accessor = NonNullable<ReturnType<Primitive["getAttribute"]>>;

/** An accessor's numbers, `size` per element (the generated plants keep plain floats). */
const numbers = (accessor: Accessor, size: number): Float32Array => {
  const out = new Float32Array(accessor.getCount() * size);
  const element: number[] = [];
  for (let v = 0; v < accessor.getCount(); v += 1)
    out.set(accessor.getElement(v, element).slice(0, size), v * size);
  return out;
};

/** The decoded colour texture of a material, decoded once per image. */
export const textureOf = async (
  image: Uint8Array | null | undefined,
  images: Map<Uint8Array, Pixels>,
): Promise<Pixels | undefined> => {
  if (image === null || image === undefined) return undefined;
  const known = images.get(image) ?? (await decodeImage(image));
  images.set(image, known);
  return known;
};

const surfaceOf = async (
  primitive: Primitive,
  images: Map<Uint8Array, Pixels>,
): Promise<Surface | undefined> => {
  const [position, uv, index] = [
    primitive.getAttribute("POSITION"),
    primitive.getAttribute("TEXCOORD_0"),
    primitive.getIndices(),
  ];
  if (position === null || uv === null || index === null) return undefined;
  const material = primitive.getMaterial();
  return {
    positions: numbers(position, 3),
    uvs: numbers(uv, 2),
    indices: Uint32Array.from({ length: index.getCount() }, (_, i) => index.getScalar(i)),
    texture: await textureOf(material?.getBaseColorTexture()?.getImage(), images),
    cutout: material?.getAlphaMode() === "MASK",
  };
};

/** One thumbnail per top node (variant) of a generated plant document, `size` pixels. */
export const plantThumbs = async (doc: Document, size = 256): Promise<Pixels[]> => {
  const images = new Map<Uint8Array, Pixels>();
  const nodes = doc.getRoot().getDefaultScene()?.listChildren() ?? [];
  const out: Pixels[] = [];
  for (const node of nodes) {
    const primitives = node.getMesh()?.listPrimitives() ?? [];
    const surfaces = await Promise.all(primitives.map((p) => surfaceOf(p, images)));
    out.push(
      picture(
        surfaces.flatMap((s) => s ?? []),
        size,
      ),
    );
  }
  return out;
};
