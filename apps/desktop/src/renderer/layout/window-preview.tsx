/**
 * A window seen from the front (M5B.17, board JanelasDivididas): the frame, each leaf with the
 * symbol of its operation, dashed like the elevations (a casement's V points to its hinge, a
 * maxim-ar's to the top, a pivot's to its axis), an arrow on a sliding leaf, and the transom
 * band at the top. Drawn in a 200-wide box keeping the window's proportions.
 */
import { windowPanels, type WindowOperation, type WindowProps } from "@grafita/core";
import type { JSX } from "react";

const BOX = 200;

interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** The symbol's polyline points; `left` hinges a casement on its left edge. */
const symbolOf = (op: WindowOperation, r: Rect, left: boolean): string | undefined => {
  const { x, y, w, h } = r;
  const pts = (list: readonly (readonly [number, number])[]): string =>
    list.map(([a, b]) => `${String(a)},${String(b)}`).join(" ");
  switch (op) {
    case "casement":
      return left
        ? pts([
            [x + w, y],
            [x, y + h / 2],
            [x + w, y + h],
          ])
        : pts([
            [x, y],
            [x + w, y + h / 2],
            [x, y + h],
          ]);
    case "awning":
      return pts([
        [x, y + h],
        [x + w / 2, y],
        [x + w, y + h],
      ]);
    case "pivot":
      return pts([
        [x, y],
        [x + w / 2, y + h / 2],
        [x, y + h],
      ]);
    case "sliding":
    case "fixed":
      return undefined;
  }
};

const Leaf = ({ op, r, left }: { op: WindowOperation; r: Rect; left: boolean }): JSX.Element => {
  const symbol = symbolOf(op, r, left);
  const mid = r.y + r.h / 2;
  return (
    <g>
      <rect className="app-window-glass" height={r.h} width={r.w} x={r.x} y={r.y} />
      {symbol === undefined ? null : <polyline className="app-window-symbol" points={symbol} />}
      {op === "sliding" ? (
        <polyline
          className="app-window-arrow"
          points={`${String(r.x + r.w * 0.3)},${String(mid)} ${String(r.x + r.w * 0.7)},${String(mid)} ${String(r.x + r.w * 0.62)},${String(mid - 5)}`}
        />
      ) : null}
    </g>
  );
};

export const WindowPreview = ({ window }: { readonly window: WindowProps }): JSX.Element => {
  const k = BOX / Math.max(window.width, window.height);
  const [w, h] = [window.width * k, window.height * k];
  const transom =
    window.transom === undefined ? 0 : Math.min(window.transom.height, window.height / 2) * k;
  const top = { x: 0, y: 0, w, h: transom };
  return (
    <svg
      aria-hidden="true"
      className="app-window-preview"
      viewBox={`-4 -4 ${String(w + 8)} ${String(h + 8)}`}
    >
      <rect className="app-window-frame" height={h} width={w} x={0} y={0} />
      {transom > 0 && window.transom !== undefined ? (
        <Leaf left op={window.transom.operation} r={top} />
      ) : null}
      {windowPanels(window).map((span, i) => (
        <Leaf
          key={i}
          left={i % 2 === 0}
          op={span.operation}
          r={{ x: span.from * k, y: transom, w: (span.to - span.from) * k, h: h - transom }}
        />
      ))}
    </svg>
  );
};
