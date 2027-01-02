import { DEVICE, type DeviceProps } from "@grafita/core";
import { lightOf } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { aimedAt, tipOf } from "./space-aim.ts";
import { elementsOf, pointing, roomSession } from "./space-testing.ts";

const down = { x: 0, y: 0, z: -1 };
const aim = { from: { x: 0, y: 0, z: 2600 }, toward: down, beam: 36, reach: 1500 };

/** The room with a free spot set down on the ceiling, in the 3D view. */
const litRoom = () => {
  const opened = roomSession();
  const { session, wall } = opened;
  const { figure } = session.state().defaults;
  session.setDefaults({ figure: { ...figure, light: "spot-round" } });
  session.activateTool("figures");
  const at = { x: 3000, y: 2000, z: 2600 };
  session.space.click(pointing({ at, source: wall.id, normal: down, from: { ...at, z: 100 } }));
  session.activateTool(undefined);
  const [lamp] = elementsOf(session, DEVICE);
  if (lamp === undefined) throw new Error("setup");
  const props = (): DeviceProps =>
    session.document.model().elements.get(lamp.id)?.props as unknown as DeviceProps;
  return { ...opened, lamp, props };
};

describe("lights in the 3D view (M11.6)", () => {
  it("hangs a light on the ceiling it is clicked on", () => {
    const { props } = litRoom();
    expect(props()).toMatchObject({ symbol: "spot-round", height: 2600, system: "lighting" });
    expect(props().position).toEqual({ x: 3000, y: 2000 });
  });

  it("turns the spot by its handle, one undo step", () => {
    const { session, lamp, props } = litRoom();
    session.select([lamp.id]);
    const shown = session.state().space.aim;
    if (shown === undefined) throw new Error("no cone");
    const from = { x: 3000, y: -8000, z: 1400 };
    session.space.down(pointing({ from, at: tipOf(shown) }));
    // Towards +x at the lamp's height: level.
    session.space.move(pointing({ from, at: { x: 4500, y: 2000, z: 2600 } }), true);
    session.space.drop(pointing({ from, at: { x: 4500, y: 2000, z: 2600 } }));
    const { tilt } = lightOf(props());
    expect(tilt).toBeGreaterThan(80);
    expect(Math.abs(props().rotation)).toBeLessThan(0.6);
    session.undo();
    expect(lightOf(props()).tilt).toBe(0);
  });

  it("keeps to the side of the sphere where the handle was, and follows outside it", () => {
    const above = { origin: { x: 0, y: 0, z: 9000 }, direction: down };
    expect(aimedAt(above, aim)).toEqual(down);
    const beside = { origin: { x: 5000, y: 0, z: 9000 }, direction: down };
    expect(aimedAt(beside, aim).x).toBeCloseTo(1);
  });
});
