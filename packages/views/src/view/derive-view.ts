/**
 * The drawing of a saved view (M3.1, M3.2, M3.8): plans and ceilings from the plan
 * representations, filtered by category and phase, with the annotations of their template;
 * sections and elevations from the 3D solids. Texts are written for 1:50 and scaled to the
 * view's scale, so they keep their size on paper.
 */
import { inItsView } from "../figure/figure-cards.ts";
import { joineryDetail } from "../joinery/joinery-detail.ts";
import {
  ROOM,
  DEVICE,
  withHosted,
  type DeviceProps,
  type Element,
  type Model,
  type View,
} from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { derivePlan, scopeAt } from "../plan/derive-plan.ts";
import type { PlanRegistry } from "../plan/plan-registry.ts";
import type { SolidRegistry } from "../solids/solids.ts";
import { deviceLabelPoint } from "../technical/device-plan.ts";
import { categoryOf, hiddenCategories } from "./categories.ts";
import { viewMarkers } from "./markers.ts";
import { ceilingRoomPrimitives } from "./plan-ceiling.ts";
import { roomFinishPrimitives } from "./plan-finishes.ts";
import { floorLevelPrimitives, openingTagPrimitives } from "./plan-tags.ts";
import { styledGround } from "./section-ground.ts";
import { sectionDrawing, type SectionDrawing } from "./section-view.ts";
import { levelDimensions } from "./level-dimensions.ts";
import { groundBand, levelMarks } from "./level-marks.ts";
import { drawnBox, sectionAxes, sectionTitle } from "./section-annotations.ts";
import { levelsBelowPlan } from "../style/levels-below.ts";
import { styledPlan } from "../style/styled-plan.ts";
import { styleTraits } from "../style/style-traits.ts";
import { BASE_SCALE, type ViewFormat } from "./view-format.ts";

export interface ViewRegistries {
  readonly plans: PlanRegistry;
  readonly solids: SolidRegistry;
}

const onLevel = (model: Model, view: View, kind: string): Element[] =>
  [...model.elements.values()].filter((e) => e.levelId === view.levelId && e.kind === kind);

const deviceNotes = (model: Model, view: View): DrawingPrimitive[] =>
  onLevel(model, view, DEVICE).flatMap((device) => {
    const p = device.props as unknown as DeviceProps;
    if (p.system !== "lighting" || p.note === "") return [];
    const at = deviceLabelPoint(p);
    return [
      {
        kind: "text",
        source: device.id,
        position: { x: at.x, y: at.y - 100 },
        text: p.note,
        height: 55,
        rotation: 0,
        align: "center",
        style: "note",
      } as const,
    ];
  });

/** What the view's template adds on top of the elements. */
const templateOverlays = (model: Model, view: View, format: ViewFormat): DrawingPrimitive[] => {
  const rooms = onLevel(model, view, ROOM);
  if (view.kind === "ceiling")
    return rooms.flatMap((room) => ceilingRoomPrimitives(model, room, format));
  switch (view.template) {
    case "base":
      return [
        ...openingTagPrimitives(model, view.levelId, format),
        ...rooms.flatMap((r) => floorLevelPrimitives(r, format)),
      ];
    case "finishes":
      return rooms.flatMap((r) => [
        ...roomFinishPrimitives(model, r),
        ...floorLevelPrimitives(r, format),
      ]);
    case "lighting":
      return deviceNotes(model, view);
    case "general":
    case "electrical":
      return [];
  }
};

const scaledTexts = (
  primitives: readonly DrawingPrimitive[],
  scale: number,
): readonly DrawingPrimitive[] => {
  if (scale === BASE_SCALE) return primitives;
  const k = scale / BASE_SCALE;
  return primitives.map((p) => (p.kind === "text" ? { ...p, height: p.height * k } : p));
};

/** A section's vertical dimensions, grid axes, title and graphic scale (M5C.14). */
const sectionExtras = (
  model: Model,
  view: View,
  drawn: readonly DrawingPrimitive[],
  format: ViewFormat,
): DrawingPrimitive[] => {
  const box = drawnBox(model, drawn);
  if (box === undefined) return [];
  return [
    ...levelDimensions(model, drawn, format),
    ...sectionAxes(model, view, box),
    ...sectionTitle(view, box, format),
  ];
};

const groundOf = (model: Model, view: View, section: SectionDrawing): DrawingPrimitive[] => {
  const { primitives, cuts, terrain } = section;
  if (!styleTraits(view.style).joinedCut) return groundBand(model, primitives, view.kind);
  const box = drawnBox(model, primitives);
  return box === undefined ? [] : styledGround({ model, view, box, terrain, cuts });
};

export const deriveView = (
  model: Model,
  view: View,
  registries: ViewRegistries,
  format: ViewFormat,
): readonly DrawingPrimitive[] => {
  if (view.kind === "joinery") return joineryDetail(model, view, format);
  if (view.kind === "section" || view.kind === "elevation") {
    const section = sectionDrawing(model, view, registries.solids);
    const drawn = section.primitives;
    const dims = view.kind === "section" ? sectionExtras(model, view, drawn, format) : [];
    const ground = groundOf(model, view, section);
    return scaledTexts(
      [...ground, ...drawn, ...levelMarks(model, drawn, format), ...dims],
      view.scale,
    );
  }
  const hidden = hiddenCategories(view);
  const phases = view.phases === undefined ? undefined : new Set(view.phases);
  const concealed = withHosted(model, view.concealed);
  const include = (element: Element): boolean =>
    !hidden.has(categoryOf(element)) &&
    !concealed.has(element.id) &&
    inItsView(model, element, view.id);
  const elements = derivePlan(model, view.levelId, registries.plans, { phases, include });
  const styled = styledPlan(model, view, elements, styleTraits(view.style));
  const below =
    view.kind === "plan" && view.showBelow === true
      ? levelsBelowPlan(model, view, {
          include: (e) => include(e) && (phases === undefined || phases.has(e.phase ?? "new")),
          draw: (e) => registries.plans.draw(e, scopeAt(model, registries.plans, 0)),
        })
      : [];
  return scaledTexts(
    [
      ...below,
      ...styled,
      // Tags and notes go with what they name.
      ...templateOverlays(model, view, format).filter((p) => !concealed.has(p.source)),
      ...viewMarkers(model, view.levelId),
    ],
    view.scale,
  );
};
