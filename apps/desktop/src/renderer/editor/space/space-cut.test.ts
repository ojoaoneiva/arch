import { cutWidget } from "@grafita/render3d";
import { describe, expect, it } from "vitest";
import { cutToggle } from "../scene-state.ts";
import { pointing, roomSession } from "./space-testing.ts";

const bounds = { min: { x: 0, y: 0, z: 0 }, max: { x: 6000, y: 4000, z: 2800 } };

/** A plane across the middle (y = 2000), its handle in its centre. */
const cutRoom = () => {
  const opened = roomSession();
  const { session } = opened;
  session.setScene({ bounds });
  session.setSceneSettings({ cut: cutToggle(undefined, bounds) });
  return opened;
};
const from = { x: 3000, y: -6000, z: 1400 };

describe("the cut plane under the 3D pointer (M11.1, M11.2)", () => {
  it("selects the plane where nothing else shows, and lets it go on an element", () => {
    const { session, wall } = cutRoom();
    session.space.click(pointing({ from, at: { x: 1500, y: 2000, z: 900 } }));
    expect(session.state().view3d.cutSelected).toBe(true);
    session.space.click(pointing({ from, at: { x: 1500, y: 0, z: 900 }, source: wall.id }));
    expect(session.state().view3d.cutSelected).toBe(false);
    expect(session.state().selection).toEqual(new Set([wall.id]));
  });

  it("is dragged by its handle, in centimetres, inside the model", () => {
    const { session } = cutRoom();
    const side = { x: -9000, y: 2000, z: 1400 };
    const plane = () => session.state().view3d.settings.cut?.position;
    const { cut } = session.state().view3d.settings;
    if (cut === undefined) throw new Error("setup");
    const { handle } = cutWidget(cut, bounds, false);
    session.space.down(pointing({ from: side, at: handle }));
    session.space.move(pointing({ from: side, at: { ...handle, y: 2504 } }), true);
    expect(plane()).toBe(2500);
    session.space.move(pointing({ from: side, at: { ...handle, y: 90_000 } }), true);
    expect(plane()).toBeLessThanOrEqual(4000);
  });

  it("is not there to be picked when it is hidden", () => {
    const { session } = cutRoom();
    const { settings } = session.state().view3d;
    if (settings.cut === undefined) throw new Error("setup");
    session.setSceneSettings({ cut: { ...settings.cut, visible: false } });
    session.space.click(pointing({ from, at: { x: 1500, y: 2000, z: 900 } }));
    expect(session.state().view3d.cutSelected).toBe(false);
  });
});
