import { describe, expect, it } from "vitest";
import { DEFAULT_WINDOW, windowSchema, type Element, type ElementId } from "@grafita/core";
import {
  addPanel,
  DEFAULT_TRANSOM,
  editPanel,
  editTransom,
  leavesOf,
  leavesProps,
  plainProps,
  removePanel,
} from "./window-leaves.ts";

const window: Element = {
  id: "00000000-0000-4000-8000-000000000021" as ElementId,
  kind: "window",
  levelId: "00000000-0000-4000-8000-000000000001" as Element["levelId"],
  props: { ...DEFAULT_WINDOW, hostId: "00000000-0000-4000-8000-000000000010", position: 900 },
};

describe("the window configurator", () => {
  it("reads a plain window as equal leaves of its operation, not configured", () => {
    const leaves = leavesOf(window);
    expect(leaves.panels).toEqual([{ operation: "sliding" }, { operation: "sliding" }]);
    expect(leaves.configured).toBe(false);
  });

  it("edits a leaf's operation and width; empty width shares the rest; rejects bad input", () => {
    const { panels } = leavesOf(window);
    expect(editPanel(panels, 0, "operation", "fixed")?.[0]).toEqual({ operation: "fixed" });
    expect(editPanel(panels, 1, "width", "450")?.[1]).toEqual({ operation: "sliding", width: 450 });
    const sized = [{ operation: "fixed" as const, width: 300 }];
    expect(editPanel(sized, 0, "width", "")?.[0]).toEqual({ operation: "fixed" });
    expect(editPanel(panels, 0, "width", "-2")).toBeUndefined();
    expect(editPanel(panels, 0, "operation", "door")).toBeUndefined();
    expect(editPanel(panels, 5, "width", "10")).toBeUndefined();
  });

  it("adds up to eight leaves and keeps at least one", () => {
    const one = [{ operation: "casement" as const }];
    expect(addPanel(one)).toEqual([{ operation: "casement" }, { operation: "casement" }]);
    expect(addPanel(Array.from({ length: 8 }, () => ({ operation: "fixed" as const })))).toBe(
      undefined,
    );
    expect(removePanel(one, 0)).toBeUndefined();
    expect(removePanel([...one, { operation: "fixed" }], 0)).toEqual([{ operation: "fixed" }]);
  });

  it("sets the leaves count with the panels, adds and edits a transom, goes back to plain", () => {
    const panels = [{ operation: "fixed" as const }, { operation: "sliding" as const }];
    const transom = editTransom(undefined, "height", "350");
    expect(transom).toEqual({ ...DEFAULT_TRANSOM, height: 350 });
    expect(editTransom(transom, "operation", "fixed")?.operation).toBe("fixed");
    const props = leavesProps(window.props, [...panels, { operation: "fixed" }], transom);
    expect(props["leaves"]).toBe(3);
    expect(windowSchema.safeParse(props).success).toBe(true);
    const plain = plainProps(props);
    expect(plain["panels"]).toBeUndefined();
    expect(plain["transom"]).toBeUndefined();
    expect(windowSchema.safeParse(plain).success).toBe(true);
    expect(leavesProps(props, panels, undefined)["transom"]).toBeUndefined();
  });
});
