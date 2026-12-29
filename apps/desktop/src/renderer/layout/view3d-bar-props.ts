/** What the 3D view's bar and its menus show and ask for; the container answers. */
import type { LevelId } from "@grafita/core";
import type { RenderPreset } from "@grafita/render3d";
import type { View3dSettings } from "../editor/bim/view3d-options.ts";
import type { FormField } from "./form-field.ts";

export interface View3dBarProps {
  readonly settings: View3dSettings;
  readonly onChange: (patch: Partial<View3dSettings>) => void;
  /** The levels, bottom up, and the one Isolado starts on (M10.20). */
  readonly levels: readonly { readonly id: LevelId; readonly name: string }[];
  readonly currentLevel: LevelId;
  readonly onIsolate: (level: LevelId | undefined) => void;
  /** Câmera de maquete (M10.16), offered in the maquette styles. */
  readonly onMaquette: (on: boolean) => void;
  /** The colour and fill of Monocromático (M10.28), and an edit of one. */
  readonly ink: readonly FormField[];
  readonly onInk: (key: string, value: string) => void;
  /** The 3D view fills the workspace (else it is beside the plan). */
  readonly full: boolean;
  readonly onClose: () => void;
  readonly onExpand: () => void;
  /** Câmera: saves the view as it is (M5B.3). */
  readonly onPhoto: () => void;
  /** The sun dial and hour bar are shown (M5B.4). */
  readonly sunOpen: boolean;
  readonly onSun: (open: boolean) => void;
  /** Shows or takes away the cut plane (M5C.6). */
  readonly onCut: () => void;
  /** Starts a render: an architectural preset (M7.10) or fotorrealista (path traced, M5C.7). */
  readonly onRender: (level: RenderPreset | "photoreal") => void;
  /** The environment card: hour, weather, wind, exposure, quality (M7.5, M7.6). */
  readonly environmentOpen: boolean;
  readonly onEnvironment: (open: boolean) => void;
  /** Walking through the model (M7.2) instead of orbiting it. */
  readonly walking: boolean;
  readonly onWalk: () => void;
}
