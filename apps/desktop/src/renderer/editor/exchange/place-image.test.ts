/** Base image (M1.7) end to end in the session: place, calibrate by a typed length, undo. */
import { vec2, type ImageProps, type ModelSnapshot } from "@grafita/core";
import { describe, expect, it, vi } from "vitest";
import { openEditor } from "../open-editor.ts";
import { CALIBRATE_HINTS } from "../tools/calibrate-tool.ts";
import { planImport } from "./import-drawing.ts";
import { MM_PER_IMAGE_PIXEL, placeImage } from "./place-image.ts";

const empty: ModelSnapshot = {
  version: 5,
  project: { id: "00000000-0000-4000-8000-000000000001", name: "Casa" },
  levels: [],
  layers: [],
  blocks: [],
  assets: [],
  types: [],
  elements: [],
  views: [],
  sheets: [],
};

/** PNG signature and IHDR header of a 2 × 1 picture, as base64. */
const PNG_2X1 = btoa(
  String.fromCharCode(
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    0,
    0,
    0,
    13,
    0x49,
    0x48,
    0x44,
    0x52,
    0,
    0,
    0,
    2,
    0,
    0,
    0,
    1,
    8,
    6,
    0,
    0,
    0,
  ),
);

const open = () => {
  const opened = openEditor(empty, { groundLevelName: "Térreo", onCommandError: vi.fn() });
  if (!opened.ok) throw new Error(opened.error.code);
  return opened.value;
};

const imageProps = (session: ReturnType<typeof open>): ImageProps | undefined =>
  [...session.document.model().elements.values()].find((e) => e.kind === "image")
    ?.props as unknown as ImageProps | undefined;

describe("base image", () => {
  it("places the picture as an asset and an image element in one step", () => {
    const session = open();
    const command = placeImage(session.levelId, { mime: "image/png", data: PNG_2X1 });
    if (command === undefined) throw new Error("not placed");
    expect(session.execute(command)).toBe(true);
    expect(session.document.model().assets.size).toBe(1);
    expect(imageProps(session)).toMatchObject({
      width: 2 * MM_PER_IMAGE_PIXEL,
      height: MM_PER_IMAGE_PIXEL,
    });
    expect(session.state().scene.images).toHaveLength(1);
    session.undo();
    expect(session.document.model().assets.size).toBe(0);
  });

  it("refuses a picture whose header is not a PNG or JPEG", () => {
    expect(placeImage(open().levelId, { mime: "image/png", data: btoa("nope") })).toBeUndefined();
  });

  it("calibrates the scale from two clicks and a typed real length", () => {
    const session = open();
    const command = placeImage(session.levelId, { mime: "image/png", data: PNG_2X1 });
    if (command === undefined) throw new Error("not placed");
    session.execute(command);
    session.activateTool("calibrate");
    session.pointerDown(vec2(50, 50), 0.001);
    expect(session.state().hintKey).toBe(CALIBRATE_HINTS.noImage);
    session.pointerDown(vec2(2, 5), 0.001);
    session.pointerDown(vec2(12, 5), 0.001);
    expect(session.state().hintKey).toBe(CALIBRATE_HINTS.distance);
    session.typed("1000");
    expect(imageProps(session)?.width).toBeCloseTo(2000);
    session.undo();
    expect(imageProps(session)?.width).toBeCloseTo(20);
  });

  it("never takes images or block inserts from an imported drawing", () => {
    const session = open();
    const plan = planImport(session.document.model(), session.levelId, {
      layers: [],
      bodies: [
        { kind: "image", props: {} },
        { kind: "block-insert", props: {} },
      ],
      skipped: {},
      unitScale: 1,
      truncated: false,
    });
    expect(plan).toMatchObject({ added: 0, skipped: 2, command: undefined });
  });
});
