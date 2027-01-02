/** The building tools (M2), keyed by interface command (rule 4: registered, no switch). */
import type { ToolFactory } from "../tool.ts";
import { createRoomSeparatorTool } from "./room-separator-tool.ts";
import { createDeviceTool } from "./device-tool.ts";
import { createFurnitureTool } from "./furniture-tool.ts";
import { createJoineryTool } from "./joinery-tool.ts";
import { createSectionTool } from "./section-tool.ts";
import { createOpeningTool } from "./opening-tool.ts";
import { createRoomTool } from "./room-tool.ts";
import { createSurfaceTool } from "./surface-tool.ts";
import { createWallTool } from "./wall-tool.ts";
import { createPlacedTool } from "./placed-tool.ts";
import { PLACED } from "./placed-specs.ts";
import { createTerrainTool } from "./terrain-tool.ts";
import { POOL_DEFAULTS } from "@grafita/core";
import { createMaterialTool } from "./material-tool.ts";
import { createFiguresTool } from "./figures-tool.ts";
import { createLibraryTool } from "./library-tool.ts";

export interface BimToolNames {
  /** "Room 3", translated. */
  readonly room: (n: number) => string;
  /** Names of new sections and elevations ("Corte A"), translated. */
  readonly translate: (key: string, values?: Readonly<Record<string, string>>) => string;
}

export const bimTools = (names: BimToolNames): ReadonlyMap<string, ToolFactory> =>
  new Map<string, ToolFactory>([
    ["wall", createWallTool],
    ["door", () => createOpeningTool("door")],
    ["window", () => createOpeningTool("window")],
    ["opening", () => createOpeningTool("opening")],
    ["terrain", createTerrainTool],
    ["materials", createMaterialTool],
    ...Object.keys(PLACED).map((id): [string, ToolFactory] => [id, () => createPlacedTool(id)]),
    ["slab", () => createSurfaceTool("slab")],
    ["floor", () => createSurfaceTool("floor")],
    ["ceiling", () => createSurfaceTool("ceiling")],
    ["pool", () => createSurfaceTool("pool", POOL_DEFAULTS)],
    ["room", () => createRoomTool(names.room)],
    ["roomSeparator", createRoomSeparatorTool],
    ["furniture", createFurnitureTool],
    ["library", () => createLibraryTool()],
    ["figures", createFiguresTool],
    ["cabinet", () => createJoineryTool(names.translate)],
    ["outlet", () => createDeviceTool("electrical")],
    ["luminaire", () => createDeviceTool("lighting")],
    ["symbols", () => createDeviceTool("any")],
    ["section", () => createSectionTool("section", names.translate)],
    ["elevation", () => createSectionTool("elevation", names.translate)],
  ]);
