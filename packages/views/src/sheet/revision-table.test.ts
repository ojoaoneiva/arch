import { nextRevisionCode, type Sheet, type SheetId } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { PLAIN_FORMAT } from "../view/view-format.ts";
import { REVISION_ROWS, revisionTable } from "./revision-table.ts";

const sheet = (count: number): Sheet => ({
  id: "00000000-0000-4000-8000-00000000eeee" as SheetId,
  number: "E01",
  name: "Planta",
  size: "A3",
  viewports: [],
  revision: `R${String(count).padStart(2, "0")}`,
  date: "2026-12-23",
  revisions: Array.from({ length: count }, (_, i) => ({
    code: `R${String(i + 1).padStart(2, "0")}`,
    date: i === 0 ? "" : "2026-12-23",
    description: `Alteração ${String(i + 1)}`,
  })),
});
const texts = (prims: ReturnType<typeof revisionTable>): string[] =>
  prims.flatMap((p) => (p.kind === "text" ? [p.text] : []));

describe("revisions", () => {
  it("counts the code up, keeping its digits", () => {
    expect(["R00", "R09", "R99", "A", "", "rev-7"].map(nextRevisionCode)).toEqual([
      "R01",
      "R10",
      "R100",
      "A1",
      "R01",
      "rev-8",
    ]);
  });

  it("prints the last revisions newest on top, over the title block", () => {
    expect(revisionTable(sheet(0), PLAIN_FORMAT, { x: 400, y: 10 })).toEqual([]);
    const words = texts(revisionTable(sheet(7), PLAIN_FORMAT, { x: 400, y: 10 }));
    expect(words.filter((w) => w.startsWith("Alteração"))).toHaveLength(REVISION_ROWS);
    expect(words.indexOf("R07")).toBeLessThan(words.indexOf("R03"));
    expect(words).not.toContain("R02");
    expect(texts(revisionTable(sheet(1), PLAIN_FORMAT, { x: 400, y: 10 }))).toContain("");
  });
});
