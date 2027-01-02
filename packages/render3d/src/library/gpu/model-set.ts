/// <reference lib="dom" />
/**
 * The library's models of one view (M8, ADR-062), drawn as instances: one InstancedMesh per
 * model variant, level of detail and material, so a hundred palms cost about what one does.
 *
 * - Progressive loading: files load nearest first, a few at a time, and each group joins the
 *   scene as soon as it is ready (`onGroup` asks the view to draw again).
 * - Levels of detail: `update` sorts every copy into the level its distance calls for and
 *   rewrites only the groups whose copies changed level; it does nothing until the eye has
 *   moved a little.
 * - Variation: each copy's seed scales, turns and tints it (model-instances.ts).
 */
import { Color, InstancedMesh, Matrix4, Object3D, Quaternion, Vector3 } from "three";
import { modelEntry } from "@grafita/content";
import { importedAsset } from "@grafita/core";
import type { LibraryPlacement } from "@grafita/views";
import {
  biasOf,
  groupPlacements,
  heightOf,
  instanceOf,
  lodsFrom,
  nearestFirst,
  type ModelGroup,
} from "../model-instances.ts";
import { acquireModel, releaseModel, type LoadedModel, type ModelSource } from "./model-files.ts";

type Eye = readonly [number, number, number];

export interface ModelSetOptions {
  /** An imported model's file, from the project's assets. */
  readonly imported: (assetId: string) => Uint8Array | undefined;
  readonly eye: Eye;
  /** Above 1 keeps the closest levels longer (renders); below, steps down sooner. */
  readonly bias?: number;
  readonly signal: AbortSignal;
  /** Compiles a group's shaders before it shows, so the view does not freeze meanwhile. */
  readonly prepare?: (group: Object3D) => Promise<void>;
  readonly onGroup?: () => void;
}

export interface ModelSet {
  readonly root: Object3D;
  /** Every group loaded (or failed). */
  readonly ready: Promise<void>;
  /** Levels of detail for this eye; whether anything changed. */
  readonly update: (eye: Eye) => boolean;
  readonly dispose: () => void;
}

interface Copy {
  readonly matrix: Matrix4;
  readonly color: Color;
  readonly position: Eye;
  readonly height: number;
}

interface Drawn {
  readonly copies: readonly Copy[];
  /** Per level of detail, one mesh per material. */
  readonly levels: readonly (readonly InstancedMesh[])[];
  readonly bias: number;
  lods: readonly number[];
}

const UP = new Vector3(0, 1, 0);
const MIRROR = new Matrix4().makeScale(1, 1, -1);
const AT_ONCE = 3;

const sourceOf = (model: string, imported: ModelSetOptions["imported"]) => {
  const asset = importedAsset(model);
  if (asset !== undefined) {
    const data = imported(asset);
    return data === undefined ? undefined : { source: { data } as ModelSource, wind: undefined };
  }
  const entry = modelEntry(model);
  return entry === undefined ? undefined : { source: { url: entry.file }, wind: entry.wind };
};

const copiesOf = (group: ModelGroup): Copy[] => {
  const entry = modelEntry(group.model);
  return group.placements.map((p) => {
    const t = instanceOf(p, entry?.vary);
    const world = new Matrix4().compose(
      new Vector3(...t.position),
      new Quaternion().setFromAxisAngle(UP, t.turn),
      new Vector3(...t.scale),
    );
    // A mirrored group's mesh carries the mirror (see ModelGroup): its copies undo it.
    const matrix = group.mirrored ? MIRROR.clone().multiply(world) : world;
    return {
      matrix,
      color: new Color(...t.tint),
      position: t.position,
      height: heightOf(p, entry),
    };
  });
};

const meshesOf = (model: LoadedModel, group: ModelGroup, count: number): InstancedMesh[][] => {
  const levels = model.variants[Math.min(group.variant, model.variants.length - 1)];
  return (levels ?? [[], [], []]).map((parts) =>
    parts.map((part) => {
      const mesh = new InstancedMesh(part.geometry, part.material, count);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (group.mirrored) mesh.scale.set(1, 1, -1);
      mesh.count = 0;
      return mesh;
    }),
  );
};

/** Puts each copy in the mesh of its level of detail. */
const place = (drawn: Drawn, lods: readonly number[]): void => {
  drawn.levels.forEach((meshes, level) => {
    const mine = drawn.copies.filter((_, i) => lods[i] === level);
    for (const mesh of meshes) {
      mine.forEach((copy, j) => {
        mesh.setMatrixAt(j, copy.matrix);
        mesh.setColorAt(j, copy.color);
      });
      mesh.count = mine.length;
      mesh.visible = mine.length > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  });
  Object.assign(drawn, { lods });
};

const same = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((v, i) => v === b[i]);

/** Read through a call: the signal changes while a file loads. */
const cancelled = (signal: AbortSignal): boolean => signal.aborted;

interface SetState {
  readonly root: Object3D;
  readonly drawn: Drawn[];
  readonly held: string[];
  eye: Eye;
  readonly bias: number;
}

const lodsOf = (state: SetState, d: Drawn): number[] => lodsFrom(state.eye, d.copies, d.bias);

/** Loads one group's file and adds its instances to the scene. */
const showGroup = async (state: SetState, options: ModelSetOptions, group: ModelGroup) => {
  const found = sourceOf(group.model, options.imported);
  if (found === undefined || cancelled(options.signal)) return;
  state.held.push(group.model);
  const model = await acquireModel(group.model, found.source, found.wind);
  if (cancelled(options.signal)) return;
  const copies = copiesOf(group);
  const levels = meshesOf(model, group, copies.length);
  const bias = biasOf(state.bias, modelEntry(group.model)?.authored === true);
  const d: Drawn = { copies, levels, bias, lods: [] };
  place(d, lodsOf(state, d));
  const meshes = levels.flat();
  if (options.prepare !== undefined && meshes.length > 0)
    await options.prepare(new Object3D().add(...meshes));
  if (cancelled(options.signal)) return;
  state.drawn.push(d);
  if (meshes.length > 0) state.root.add(...meshes);
  options.onGroup?.();
};

/** The levels of detail for a new eye; whether any group changed. */
const relevel = (state: SetState, next: Eye): boolean => {
  const last = state.eye;
  if (Math.hypot(next[0] - last[0], next[1] - last[1], next[2] - last[2]) < 0.25) return false;
  Object.assign(state, { eye: next });
  let changed = false;
  for (const d of state.drawn) {
    const lods = lodsOf(state, d);
    if (same(lods, d.lods)) continue;
    place(d, lods);
    changed = true;
  }
  return changed;
};

export const modelSet = (
  placements: readonly LibraryPlacement[],
  options: ModelSetOptions,
): ModelSet => {
  const state: SetState = {
    root: new Object3D(),
    drawn: [],
    held: [],
    eye: options.eye,
    bias: options.bias ?? 1,
  };
  const groups = nearestFirst(
    groupPlacements(placements, (m) => modelEntry(m)?.variants.length ?? 1),
    options.eye,
  );
  const ready = (async () => {
    for (let i = 0; i < groups.length && !cancelled(options.signal); i += AT_ONCE)
      await Promise.all(
        groups
          .slice(i, i + AT_ONCE)
          .map((g) => showGroup(state, options, g).catch(() => undefined)),
      );
  })();
  return {
    root: state.root,
    ready,
    update: (next) => relevel(state, next),
    dispose: () => {
      state.root.children.forEach((o) => {
        if (o instanceof InstancedMesh) o.dispose();
      });
      state.root.clear();
      state.held.splice(0).forEach(releaseModel);
    },
  };
};
