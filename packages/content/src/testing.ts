/**
 * Test objects for the code that still handles furniture and lamps (M8): since 2026-12-27
 * (ADR-067) the bundled library holds only plants, but the plan symbols, mounting heights and
 * night lights of objects stay, and are tested on these. `withTestObjects` adds them to the
 * real module in a test's `vi.mock("@grafita/content", ...)`; nothing else imports this file.
 */
import type { CatalogEntry, CatalogModel, ModelCategory } from "./catalog-schema.ts";
import type * as Content from "./index.ts";

interface TestObject {
  readonly id: string;
  readonly category: ModelCategory;
  readonly size: readonly [number, number, number];
  readonly mount: CatalogModel["mount"];
  readonly emitter?: number;
}

const OBJECTS: readonly TestObject[] = [
  { id: "sofa-modern", category: "furniture", size: [1807, 818, 709], mount: "floor" },
  {
    id: "pendant-modern",
    category: "lighting",
    size: [432, 432, 952],
    mount: "ceiling",
    emitter: 150,
  },
  {
    id: "table-lamp-pipe",
    category: "lighting",
    size: [183, 262, 364],
    mount: "table",
    emitter: 300,
  },
  { id: "wall-sconce", category: "lighting", size: [150, 252, 342], mount: "wall", emitter: 200 },
  { id: "wall-lamp", category: "lighting", size: [273, 140, 430], mount: "wall", emitter: 200 },
  { id: "street-lamp", category: "urban", size: [704, 465, 3870], mount: "floor", emitter: 3700 },
];

const model = (o: TestObject): CatalogModel => {
  const [x, y] = [o.size[0] / 2, o.size[1] / 2];
  return {
    kind: "model",
    id: o.id,
    category: o.category,
    tags: [],
    source: {
      name: "polyhaven",
      url: `https://example.com/test-objects/${o.id}`,
      asset: o.id,
      authors: ["Test"],
      license: "CC0-1.0",
    },
    thumb: `content/thumbs/${o.id}.webp`,
    file: `content/models/${o.id}.glb`,
    bytes: 1000,
    variants: [
      {
        node: "v0",
        size: [...o.size],
        outline: [
          [-x, -y],
          [x, -y],
          [x, y],
          [-x, y],
        ],
        triangles: [1000, 250, 60],
      },
    ],
    mount: o.mount,
    ...(o.emitter === undefined ? {} : { emitter: { height: o.emitter } }),
  };
};

export const TEST_OBJECTS: readonly CatalogModel[] = OBJECTS.map(model);
const BY_ID = new Map(TEST_OBJECTS.map((m) => [m.id, m]));

type Module = typeof Content;

/** The real module with the test objects added after the bundled entries. */
export const withTestObjects = (real: Module): Module => ({
  ...real,
  libraryEntries: (): readonly CatalogEntry[] => [...real.libraryEntries(), ...TEST_OBJECTS],
  libraryEntry: (id) => BY_ID.get(id ?? "") ?? real.libraryEntry(id),
  modelEntry: (id) => BY_ID.get(id ?? "") ?? real.modelEntry(id),
});
