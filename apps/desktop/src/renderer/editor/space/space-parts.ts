/** What the parts of the 3D editing share (space-session.ts wires them). */
import type { LevelId } from "@grafita/core";
import type { Driver, SessionSetup, snapper, WorkingStore } from "../session-working.ts";
import type { SpaceScene, SpaceView } from "./space-types.ts";

export interface SpaceDeps {
  readonly setup: SessionSetup & { readonly defaultTool: string };
  readonly driver: Driver;
  readonly store: WorkingStore;
  readonly snap: ReturnType<typeof snapper>;
  readonly activate: (id: string | undefined) => void;
}

export interface SpaceParts extends SpaceDeps {
  readonly scene: () => SpaceScene;
  /** Changes what the 3D view shows, without telling the interface yet. */
  readonly show: (patch: Partial<SpaceView>) => void;
  /** Puts a hint on the command bar, keeping the tool's step. */
  readonly hint: (key: string) => void;
}

export const SPACE_HINTS = {
  planOnly: "hint.planOnly",
  enter: "hint.enterBlock",
  inside: "hint.insideBlock",
  nothing: "hint.spaceNothing",
  move: "hint.spaceMove",
  paint: "hint.spacePaint",
  noMaterial: "hint.materialNone",
  noSurface: "hint.spaceNoSurface",
} as const;

/** The level a gesture on empty space belongs to: the entered one, else the plan's. */
export const workLevel = ({ store }: SpaceDeps): LevelId =>
  store.get().space.blocks.level ?? store.get().levelId;
