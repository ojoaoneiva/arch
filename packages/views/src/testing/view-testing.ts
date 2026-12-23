/** Test helpers for saved views (excluded from coverage like other fixtures). */
import type { Element, Model, View, ViewId } from "@grafita/core";
import { house, houseElements, id, LEVEL, modelOf } from "../bim/house.fixture.ts";
import { bimPlans } from "../bim/bim-plans.ts";
import { createPlanRegistry } from "../plan/plan-registry.ts";
import { BIM_SOLIDS } from "../solids/bim-solids.ts";
import { createSolidRegistry } from "../solids/solids.ts";
import type { ViewRegistries } from "../view/derive-view.ts";

export const registries: ViewRegistries = {
  plans: createPlanRegistry(bimPlans((m2) => `${m2.toFixed(2)} m2`)),
  solids: createSolidRegistry(BIM_SOLIDS),
};

export const planView = (patch: Partial<View> = {}): View => ({
  id: "00000000-0000-4000-8000-00000000bbbb" as ViewId,
  name: "Planta",
  kind: "plan",
  levelId: LEVEL,
  template: "general",
  style: "technical",
  scale: 50,
  hidden: [],
  ...patch,
});

const device = (n: number, props: object): Element => ({
  id: id(n),
  kind: "device",
  levelId: LEVEL,
  props: { rotation: Math.PI / 2, height: 300, circuit: "1C", note: "", ...props },
});

/** The test house with finishes, levels and a few devices. */
export const technicalHouse = (): Model => {
  const elements = houseElements().map((e) =>
    e.kind === "room"
      ? {
          ...e,
          props: {
            ...e.props,
            finishes: { floor: "01", wall: "02", ceiling: "01", baseboard: "01" },
            floorLevel: -20,
            ceilingHeight: 2500,
            ceilingFinish: "drop",
          },
        }
      : e,
  );
  return modelOf([
    ...elements,
    device(40, {
      system: "electrical",
      symbol: "outlet-low",
      position: { x: 3000, y: 75 },
      voltage: 127,
    }),
    device(41, {
      system: "electrical",
      symbol: "outlet-mid",
      position: { x: 75, y: 2000 },
      rotation: 0,
      voltage: 220,
    }),
    device(42, {
      system: "lighting",
      symbol: "spot-square",
      position: { x: 2500, y: 2000 },
      note: "GU10 7 W",
    }),
    device(43, {
      system: "lighting",
      symbol: "led-strip",
      position: { x: 2500, y: 3500 },
      length: 2000,
      circuit: "",
    }),
  ]);
};

export { house, LEVEL };
