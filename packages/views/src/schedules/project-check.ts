/**
 * Verificação do projeto (M5.7): rules of our own that find what is likely wrong before the
 * drawings go out. Each finding names the rule, the level and the element. Values are design
 * guides, not norm text: the stair comfort uses Blondel's rule (2 risers + 1 tread between
 * 63 and 65 cm) and the ramp limit is 8,33 % (NBR 9050, VERIFICAR).
 */
import {
  RAMP,
  ROOM,
  STAIR,
  TERRAIN,
  type Element,
  type Model,
  type RampProps,
  type RoomProps,
  type StairProps,
  type TerrainProps,
} from "@grafita/core";
import { pointInRing } from "@grafita/geometry";
import { roomRegion } from "../bim/room-region.ts";
import { levelWalls } from "../bim/wall-model.ts";
import { column, label, levelName, type Schedule, type ScheduleCell } from "./schedule-types.ts";

export const BLONDEL_MM = { min: 630, max: 650 } as const;
export const RAMP_MAX_SLOPE = 0.0833;
const RISE_TOLERANCE_MM = 10;

type Severity = "error" | "warning";

const SEVERITY_ORDER: Readonly<Record<Severity, number>> = { error: 0, warning: 1 };

interface Finding {
  readonly severity: Severity;
  readonly rule: string;
  readonly element: Element;
}

const finding = (severity: Severity, rule: string, element: Element): Finding => ({
  severity,
  rule,
  element,
});

const roomFindings = (model: Model, rooms: readonly Element[]): Finding[] => {
  const seen = new Map<string, Element>();
  return rooms.flatMap((room) => {
    const out: Finding[] = [];
    if (roomRegion(model, room) === undefined) out.push(finding("error", "roomOpen", room));
    const number = (room.props as unknown as RoomProps).number;
    const key = `${room.levelId}|${number}`;
    if (number !== "" && seen.has(key)) out.push(finding("warning", "roomNumberRepeated", room));
    seen.set(key, room);
    return out;
  });
};

const openingFindings = (model: Model): Finding[] =>
  [...model.levels.keys()].flatMap((levelId) =>
    [...levelWalls(model, levelId).values()].flatMap((wall) =>
      wall.openings.flatMap(({ element }, i): Finding[] => {
        const position = Number(element.props["position"]);
        const half = Number(element.props["width"]) / 2;
        if (position - half < 0 || position + half > wall.length)
          return [finding("error", "openingOutsideWall", element)];
        const before = wall.openings[i - 1];
        return before !== undefined && before.span.to > position - half
          ? [finding("error", "openingsOverlap", element)]
          : [];
      }),
    ),
  );

const nextLevelRise = (model: Model, element: Element): number | undefined => {
  const here = Number(model.levels.get(element.levelId)?.elevation ?? 0);
  const above = [...model.levels.values()]
    .map((l) => Number(l.elevation))
    .filter((z) => z > here)
    .sort((a, b) => a - b)[0];
  return above === undefined ? undefined : above - here;
};

const stairFindings = (model: Model, stair: Element): Finding[] => {
  const p = stair.props as unknown as StairProps;
  const out: Finding[] = [];
  const step = 2 * p.riserHeight + p.tread;
  if (step < BLONDEL_MM.min || step > BLONDEL_MM.max)
    out.push(finding("warning", "stairComfort", stair));
  const rise = nextLevelRise(model, stair);
  if (rise !== undefined && Math.abs(p.risers * p.riserHeight - rise) > RISE_TOLERANCE_MM)
    out.push(finding("error", "stairRise", stair));
  return out;
};

const rampFindings = (ramp: Element): Finding[] => {
  const p = ramp.props as unknown as RampProps;
  const run = Math.hypot(p.end.x - p.start.x, p.end.y - p.start.y);
  return run > 0 && Math.abs(p.rise) / run > RAMP_MAX_SLOPE + 1e-6
    ? [finding("warning", "rampSlope", ramp)]
    : [];
};

const terrainFindings = (terrain: Element): Finding[] => {
  const p = terrain.props as unknown as TerrainProps;
  return p.points.some((s) => !pointInRing(s, p.boundary))
    ? [finding("warning", "spotOutsideLot", terrain)]
    : [];
};

const findings = (model: Model): Finding[] => {
  const all = [...model.elements.values()];
  const of = (kind: string): Element[] => all.filter((e) => e.kind === kind);
  return [
    ...roomFindings(model, of(ROOM)),
    ...openingFindings(model),
    ...of(STAIR).flatMap((s) => stairFindings(model, s)),
    ...of(RAMP).flatMap(rampFindings),
    ...of(TERRAIN).flatMap(terrainFindings),
  ];
};

export const projectCheck = (model: Model): Schedule => ({
  id: "projectCheck",
  columns: ["severity", "rule", "level", "element"].map(column),
  rows: findings(model)
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
    .map((f): ScheduleCell[] => [
      label(`check.severity.${f.severity}`),
      label(`check.rule.${f.rule}`),
      levelName(model, f.element.levelId),
      label(`toolbar.${f.element.kind}`),
    ]),
});
