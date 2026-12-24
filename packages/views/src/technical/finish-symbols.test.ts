import type { DeviceProps, Element } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { drawDevice } from "./device-plan.ts";
import { TECHNICAL_SYMBOLS } from "./symbols.ts";

const tag = (symbol: string, circuit: string): Element => ({
  id: "00000000-0000-4000-8000-000000000009" as Element["id"],
  kind: "device",
  levelId: "00000000-0000-4000-8000-000000000002" as Element["levelId"],
  props: {
    system: "finish",
    symbol,
    position: { x: 0, y: 0 },
    rotation: 0,
    height: 0,
    circuit,
    note: "Porcelanato 90 × 90",
  } satisfies DeviceProps,
});

describe("finish tags (M5B.16, block Revestimento)", () => {
  it("lists four tags in the finish block", () => {
    expect(TECHNICAL_SYMBOLS.filter((s) => s.system === "finish").map((s) => s.id)).toEqual([
      "finish-floor",
      "finish-wall",
      "finish-ceiling",
      "finish-baseboard",
    ]);
  });

  it("writes the code inside, in black, and no circuit beside", () => {
    const drawn = drawDevice(tag("finish-wall", "R01"));
    expect(drawn.flatMap((p) => (p.kind === "text" ? [p.text] : []))).toEqual(["R01"]);
    expect(drawn.every((p) => p.kind === "fill" || p.style === "detail")).toBe(true);
  });
});
