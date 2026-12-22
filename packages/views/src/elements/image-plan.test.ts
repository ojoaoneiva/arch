import {
  createModel,
  IMAGE,
  newProjectId,
  vec2,
  type Element,
  type ElementId,
  type LayerId,
  type LevelId,
  type Model,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import { imagePlacements, imagePlan } from "./image-plan.ts";

const level = "00000000-0000-4000-8000-000000000001" as LevelId;
const hidden = "00000000-0000-4000-8000-000000000002" as LayerId;
const image = (n: number, extra: Partial<Element> = {}): Element => ({
  id: `00000000-0000-4000-8000-00000000001${String(n)}` as ElementId,
  kind: IMAGE,
  levelId: level,
  props: {
    assetId: "00000000-0000-4000-8000-0000000000aa",
    position: vec2(0, 0),
    width: 300,
    height: 200,
    rotation: 0,
    mirrored: false,
  },
  ...extra,
});

const withElements = (elements: readonly Element[]): Model => ({
  ...createModel({ id: newProjectId(), name: "Casa" }),
  layers: new Map([[hidden, { id: hidden, name: "Base", visible: false, locked: false }]]),
  elements: new Map(elements.map((e) => [e.id, e])),
});

describe("image plan", () => {
  it("outlines the image with four frame lines", () => {
    const model = withElements([image(1)]);
    const lines = imagePlan.draw(image(1), { model, drawPart: () => [] });
    expect(lines.map((l) => l.kind === "line" && l.style)).toEqual([
      "frame",
      "frame",
      "frame",
      "frame",
    ]);
  });

  it("lists the visible images of the level with their matrix", () => {
    const model = withElements([image(1), image(2, { layerId: hidden })]);
    const placements = imagePlacements(model, level);
    expect(placements).toHaveLength(1);
    expect(placements[0]?.matrix).toMatchObject({ a: 300, d: 200, e: 0, f: 0 });
  });
});
