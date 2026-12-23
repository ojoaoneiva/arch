import { describe, expect, it } from "vitest";
import type { ElementId, LevelId } from "../ids.ts";
import { uid } from "../testing/support.ts";
import { vec2 } from "../vector.ts";
import { cleanCopy } from "./clean-copy.ts";
import { createModel, type Element } from "./model.ts";

const at = (n: number, kind: string, props: Record<string, unknown>): Element => ({
  id: uid(n) as ElementId,
  kind,
  levelId: uid(1) as LevelId,
  props,
});

describe("clean copy", () => {
  it("leaves the comments out and keeps everything drawn", () => {
    const line = at(2, "line", { a: vec2(0, 0), b: vec2(1, 0) });
    const note = at(3, "comment", { position: vec2(0, 0), text: "interno", hidden: false });
    const base = createModel({ id: uid(9) as never, name: "Casa" }, []);
    const model = {
      ...base,
      elements: new Map([
        [line.id, line],
        [note.id, note],
      ]),
    };
    expect([...cleanCopy(model).elements.keys()]).toEqual([line.id]);
  });
});
