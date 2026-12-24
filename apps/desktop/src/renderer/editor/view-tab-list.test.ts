import { describe, expect, it } from "vitest";
import { createModel, newProjectId } from "@grafita/core";
import { closeTab, liveTabs, moveTab, tabKey, tabTarget, withTab } from "./view-tab-list.ts";

describe("view tabs", () => {
  it("adds a view once, after the others", () => {
    const tabs = withTab(withTab(["level"], "view:a"), "sheet:b");
    expect(tabs).toEqual(["level", "view:a", "sheet:b"]);
    expect(withTab(tabs, "view:a")).toBe(tabs);
  });

  it("round-trips a target through its key", () => {
    expect(tabTarget(tabKey({ kind: "view", id: "v1" as never }))).toEqual({
      kind: "view",
      id: "v1",
    });
    expect(tabTarget(tabKey({ kind: "sheet", id: "s1" as never }))).toEqual({
      kind: "sheet",
      id: "s1",
    });
    expect(tabTarget("level")).toEqual({ kind: "level" });
  });

  it("shows the neighbour when the shown tab closes", () => {
    const tabs = ["level", "view:a", "view:b"];
    expect(closeTab(tabs, "view:a", "view:a")).toEqual({
      tabs: ["level", "view:b"],
      next: "view:b",
    });
    expect(closeTab(tabs, "view:b", "view:b").next).toBe("view:a");
    expect(closeTab(tabs, "view:b", "level")).toEqual({
      tabs: ["level", "view:a"],
      next: undefined,
    });
    expect(closeTab(tabs, "nope", "level").tabs).toBe(tabs);
  });

  it("keeps the plan when the last tab closes", () => {
    expect(closeTab(["view:a"], "view:a", "view:a")).toEqual({ tabs: ["level"], next: "level" });
    expect(closeTab(["level"], "level", "level")).toEqual({ tabs: ["level"], next: undefined });
  });

  it("puts a tab in another place", () => {
    const tabs = ["a", "b", "c"];
    expect(moveTab(tabs, "c", 0)).toEqual(["c", "a", "b"]);
    expect(moveTab(tabs, "a", 9)).toEqual(["b", "c", "a"]);
    expect(moveTab(tabs, "x", 0)).toBe(tabs);
  });

  it("drops views the model no longer has", () => {
    const tabs = ["level", "view:gone"];
    expect(liveTabs(tabs, createModel({ id: newProjectId(), name: "T" }))).toEqual(["level"]);
    expect(liveTabs(["level"], createModel({ id: newProjectId(), name: "T" }))).toEqual(["level"]);
  });
});
