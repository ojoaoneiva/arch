/**
 * Values typed in the command bar while a tool runs (doc 08: "Enter confirma o valor digitado").
 * - "1200" or "1200,5": a length in mm along the cursor direction (comma or point as decimal);
 * - "1200<90": a length and an angle in degrees, counter-clockwise from the x axis;
 * - "300;400": an offset from the last point (or a position when there is none).
 * The pair separator is ";" so the comma can stay the pt-BR decimal mark.
 */
import { add2, vec2, type Vec2 } from "@grafita/core";

export type TypedValue =
  | { readonly kind: "number"; readonly value: number }
  | { readonly kind: "polar"; readonly length: number; readonly degrees: number }
  | { readonly kind: "offset"; readonly delta: Vec2 };

const NUMBER = /^[-+]?(\d+([.,]\d*)?|[.,]\d+)$/;

const parseNumber = (text: string): number | undefined => {
  const trimmed = text.trim();
  if (!NUMBER.test(trimmed)) return undefined;
  const value = Number(trimmed.replace(",", "."));
  return Number.isFinite(value) ? value : undefined;
};

export const parseTyped = (text: string): TypedValue | undefined => {
  const polar = text.split("<");
  if (polar.length === 2) {
    const length = parseNumber(polar[0] as string);
    const degrees = parseNumber(polar[1] as string);
    return length === undefined || degrees === undefined
      ? undefined
      : { kind: "polar", length, degrees };
  }
  const pair = text.split(";");
  if (pair.length === 2) {
    const x = parseNumber(pair[0] as string);
    const y = parseNumber(pair[1] as string);
    return x === undefined || y === undefined ? undefined : { kind: "offset", delta: vec2(x, y) };
  }
  const value = parseNumber(text);
  return value === undefined ? undefined : { kind: "number", value };
};

/** Whether a key can be part of a typed value (so the command bar keeps it, not a shortcut). */
export const isValueKey = (key: string): boolean => /^[\d.,;<+-]$/.test(key);

/** The point a typed value means, from the anchor and the cursor direction. */
export const typedPoint = (
  value: TypedValue,
  anchor: Vec2 | undefined,
  cursor: Vec2 | undefined,
): Vec2 | undefined => {
  if (value.kind === "offset")
    return anchor === undefined ? value.delta : add2(anchor, value.delta);
  if (anchor === undefined) return undefined;
  if (value.kind === "polar") {
    const angle = (value.degrees * Math.PI) / 180;
    return add2(anchor, vec2(value.length * Math.cos(angle), value.length * Math.sin(angle)));
  }
  const dx = (cursor?.x ?? anchor.x) - anchor.x;
  const dy = (cursor?.y ?? anchor.y) - anchor.y;
  const length = Math.hypot(dx, dy);
  const [ux, uy] = length === 0 ? [1, 0] : [dx / length, dy / length];
  return add2(anchor, vec2(ux * value.value, uy * value.value));
};
