import { describe, expect, it } from "vitest";
import { createDocument } from "../document.ts";
import type { ElementId, ViewId } from "../ids.ts";
import { box, emptyModel, level, testContext, toPlain, uid } from "../testing/support.ts";
import { concealedIn, withHosted, type ConcealPlace } from "../views/concealed.ts";
import { VIEW_MAX_CONCEALED } from "../views/view-schemas.ts";
import type { View } from "../views/views.ts";
import { addElements, removeElements } from "./bulk-element-commands.ts";
import { setConcealed } from "./conceal-commands.ts";
import { removeElement } from "./element-commands.ts";
import { addLevel } from "./level-commands.ts";
import { putView } from "./view-commands.ts";

const [A, B] = [uid(2) as ElementId, uid(3) as ElementId];
const VIEW = uid(50) as ViewId;
const PLACES: readonly ConcealPlace[] = [
  { kind: "plan" },
  { kind: "scene" },
  { kind: "view", id: VIEW },
];

const setup = () => {
  const doc = createDocument(emptyModel(), testContext());
  doc.execute(addLevel(level(uid(1))));
  doc.execute(addElements([box(A, uid(1)), box(B, uid(1))]));
  const view: View = {
    id: VIEW,
    name: "Planta",
    kind: "plan",
    levelId: uid(1) as View["levelId"],
    template: "general",
    style: "technical",
    scale: 50,
    hidden: [],
  };
  expect(doc.execute(putView(view)).ok).toBe(true);
  return doc;
};

describe("hiding elements in one view (M11.4, ADR-080)", () => {
  it.each(PLACES)("hides in $kind alone, and undoes to the same file", (place) => {
    const doc = setup();
    const before = toPlain(doc.model());
    expect(doc.execute(setConcealed(place, [A, A])).ok).toBe(true);
    expect(PLACES.map((p) => concealedIn(doc.model(), p).length)).toEqual(
      PLACES.map((p) => (p.kind === place.kind ? 1 : 0)),
    );
    doc.undo();
    expect(toPlain(doc.model())).toEqual(before);
    doc.redo();
    expect(concealedIn(doc.model(), place)).toEqual([A]);
  });

  it("refuses unknown elements and views, and too many", () => {
    const doc = setup();
    const refused = (place: ConcealPlace, ids: readonly ElementId[]) => {
      const result = doc.execute(setConcealed(place, ids));
      return result.ok ? undefined : result.error.code;
    };
    expect(refused({ kind: "plan" }, [uid(9) as ElementId])).toBe("element-not-found");
    expect(refused({ kind: "view", id: uid(99) as ViewId }, [A])).toBe("view-not-found");
    expect(VIEW_MAX_CONCEALED).toBeGreaterThan(10_000);
  });

  it("forgets an element that is deleted, in every view, and remembers it on undo", () => {
    for (const remove of [removeElement(A), removeElements([A])]) {
      const doc = setup();
      for (const place of PLACES) doc.execute(setConcealed(place, [A, B]));
      const before = toPlain(doc.model());
      expect(doc.execute(remove).ok).toBe(true);
      for (const place of PLACES) expect(concealedIn(doc.model(), place)).toEqual([B]);
      doc.undo();
      expect(toPlain(doc.model())).toEqual(before);
    }
  });

  it("takes what a hidden element hosts with it", () => {
    const doc = setup();
    const door = { ...box(uid(4), uid(1)), props: { hostId: A } };
    const model = doc.model();
    const hosted = { ...model, elements: new Map(model.elements).set(door.id, door) };
    expect(withHosted(hosted, [A])).toEqual(new Set([A, door.id]));
    expect(withHosted(hosted, undefined).size).toBe(0);
  });
});
