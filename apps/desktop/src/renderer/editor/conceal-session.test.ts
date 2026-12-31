import { concealedIn, vec2 } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { roomSession } from "./space/space-testing.ts";

const plan = { kind: "plan" } as const;
const scene = { kind: "scene" } as const;

describe("hiding in the editor (M11.4, M11.5)", () => {
  it("hides the selection in the pane last worked on, one undo step", () => {
    const { session, wall } = roomSession();
    const hidden = (place: typeof plan | typeof scene) =>
      concealedIn(session.document.model(), place);
    const drawn = () => session.state().scene.primitives.some((p) => p.source === wall.id);
    session.pointerDown(vec2(4500, 0), 5);
    expect(session.state().selection).toEqual(new Set([wall.id]));
    session.conceal();
    expect(hidden(plan)).toEqual([wall.id]);
    expect(hidden(scene)).toEqual([]);
    expect(session.state().selection.size).toBe(0);
    expect(drawn()).toBe(false);
    session.undo();
    expect(drawn()).toBe(true);
    session.select([wall.id]);
    session.usePane("scene");
    session.conceal();
    expect(hidden(scene)).toEqual([wall.id]);
    expect(drawn()).toBe(true);
  });

  it("shows what is hidden, takes it back, and Esc leaves", () => {
    const { session, wall } = roomSession();
    session.select([wall.id]);
    session.conceal("plan");
    session.toggleReveal();
    expect(session.state().revealing).toBe("plan");
    // Drawn again, in its own ink, so it can be picked.
    session.pickUnder(vec2(4500, 0), 5);
    expect(session.state().selection).toEqual(new Set([wall.id]));
    session.unconceal();
    expect(concealedIn(session.document.model(), plan)).toEqual([]);
    expect(session.state().revealing).toBe("plan");
    session.escape();
    expect(session.state().revealing).toBeUndefined();
    session.select([wall.id]);
    session.conceal("plan");
    session.reveal("plan");
    session.unconcealAll("plan");
    expect(session.state().revealing).toBeUndefined();
    expect(concealedIn(session.document.model(), plan)).toEqual([]);
  });
});
