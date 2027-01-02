/**
 * Whose turn it is to be drawn among the scene's mirrors (M11.14). Each mirror draws the whole
 * scene again, which costs more than the view itself. So while the camera moves on a machine
 * that falls behind, one mirror at most is drawn every other frame, the one that has waited
 * longest; and while only the water ripples none is, for what they mirror stands still.
 */

/** All of them, one at a time, or none but those never drawn. */
export type MirrorPace = "all" | "turns" | "still";

export interface MirrorTurns {
  /** A new picture starts. */
  readonly begin: (pace: MirrorPace) => void;
  /** Whether `mirror`, in sight, is to be drawn now. */
  readonly ask: (mirror: object) => boolean;
  /** Some mirror in sight shows an older picture than it should. */
  readonly stale: () => boolean;
}

/** Frames between two mirrors drawn. */
const GAP = 2;

interface Waiting {
  /** When it was first refused. */
  readonly since: number;
  /** When it last asked: a mirror out of sight asks no more. */
  readonly last: number;
}

export const mirrorTurns = (): MirrorTurns => {
  const waiting = new Map<object, Waiting>();
  const drawn = new WeakSet<object>();
  const at: { frame: number; any: number; pace: MirrorPace } = { frame: 0, any: -GAP, pace: "all" };

  const firstInLine = (mirror: object): boolean => {
    const since = waiting.get(mirror)?.since ?? at.frame;
    return ![...waiting].some(([other, w]) => other !== mirror && w.since < since);
  };
  const may = (mirror: object): boolean => {
    if (at.pace === "all" || !drawn.has(mirror)) return true;
    return at.pace === "turns" && at.frame - at.any >= GAP && firstInLine(mirror);
  };
  return {
    begin: (pace) => {
      at.frame += 1;
      at.pace = pace;
      for (const [mirror, { last }] of waiting) if (at.frame - last > GAP) waiting.delete(mirror);
    },
    ask: (mirror) => {
      if (may(mirror)) {
        drawn.add(mirror);
        waiting.delete(mirror);
        at.any = at.frame;
        return true;
      }
      if (at.pace === "turns")
        waiting.set(mirror, { since: waiting.get(mirror)?.since ?? at.frame, last: at.frame });
      return false;
    },
    stale: () => waiting.size > 0,
  };
};
