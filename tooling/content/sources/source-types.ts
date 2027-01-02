/**
 * What the curated source lists say about each asset (M8, ADR-062): where to fetch it, its
 * category and names in the three interface languages, and what the pipeline cannot read
 * from the source (a material's size when the source gives none, a tile's size in plan).
 */
import type {
  MaterialCategory,
  ModelCategory,
} from "../../../packages/content/src/catalog-schema.ts";

export interface Names {
  readonly pt: string;
  readonly en: string;
  readonly es: string;
}

export type SourceName = "ambientcg" | "polyhaven";

export interface MaterialSource {
  readonly id: string;
  readonly category: MaterialCategory;
  readonly names: Names;
  /** Fetched maps; absent for physical materials (glass) and generated ones. */
  readonly from?: { readonly source: SourceName; readonly asset: string };
  /** Another entry's maps, under this entry's tint (paint colours). */
  readonly shares?: string;
  /** Metres one copy covers when the source does not say. */
  readonly size?: number;
  readonly tags?: readonly string[];
  readonly tint?: readonly [number, number, number];
  readonly pattern?:
    | { readonly kind: "tile"; readonly size: number }
    | { readonly kind: "herringbone"; readonly width: number; readonly length: number };
  readonly physical?: {
    readonly transmission: number;
    readonly ior: number;
    readonly thickness: number;
    readonly tint: readonly [number, number, number];
    readonly roughness: number;
    readonly metalness?: number;
  };
  /**
   * A ground cover baked from a Poly Haven grass scan (cover-bake.ts): a square `size`
   * metres wide; `tufts` lets the realistic views grow blades over it (lawns, not moss);
   * clumps named with a `skip` part (seed heads) are left out.
   */
  readonly cover?: {
    readonly asset: string;
    readonly size: number;
    readonly tufts: boolean;
    readonly skip?: readonly string[];
  };
  /** A map the pipeline draws itself (fluted glass ribs). */
  readonly generated?: "flutes";
}

export interface ModelSource {
  readonly id: string;
  readonly category: ModelCategory;
  readonly names: Names;
  readonly from:
    | { readonly source: "polyhaven"; readonly asset: string }
    | { readonly generator: string }
    /** A file with its three levels, made in Blender (authored-model.ts). */
    | { readonly authored: string };
  readonly mount?: "floor" | "wall" | "ceiling" | "table";
  readonly tags?: readonly string[];
  /** Keep only these top-level nodes (a set holds several plants side by side). */
  readonly nodes?: readonly string[];
  /** Split a set into one variant per top-level node (seeded choice in the app). */
  readonly split?: boolean;
  /** Scale the model so its tallest variant is this tall, in mm (a scan's odd scale). */
  readonly height?: number;
  /** Largest texture side in pixels (default 1024): a scanned frond atlas needs more. */
  readonly textureMax?: number;
  /** Triangle budget of the closest level of detail. */
  readonly budget?: number;
  readonly emitter?: number;
}
