/**
 * A window's leaves as spans along its width (M5B.17, boards CamadasEsquadrias and
 * JanelasDivididas). Leaves with a width keep it; the others share what is left equally. When
 * the fixed widths do not fit, every leaf shrinks in proportion, so the spans always fill the
 * window exactly. A transom (bandeira) takes the top of the window and never more than half.
 */
import type { WindowOperation, WindowPanel, WindowProps } from "./openings.ts";

export interface PanelSpan {
  readonly operation: WindowOperation;
  /** From the window's left jamb, in mm. */
  readonly from: number;
  readonly to: number;
}

const panelsOf = (w: WindowProps): readonly WindowPanel[] =>
  w.panels ?? Array.from({ length: w.leaves }, () => ({ operation: w.operation }));

/** Widths of the leaves, filling `total` exactly. */
const widths = (panels: readonly WindowPanel[], total: number): number[] => {
  const fixed = panels.reduce((sum, p) => sum + (p.width ?? 0), 0);
  const free = panels.filter((p) => p.width === undefined).length;
  const share = free === 0 ? 0 : Math.max(0, total - fixed) / free;
  const raw = panels.map((p) => p.width ?? share);
  const sum = raw.reduce((a, b) => a + b, 0);
  return sum <= 0 ? raw.map(() => total / raw.length) : raw.map((v) => (v * total) / sum);
};

export const windowPanels = (w: WindowProps): PanelSpan[] => {
  const panels = panelsOf(w);
  let from = 0;
  return widths(panels, w.width).map((width, i) => {
    const span = { operation: panels[i]?.operation ?? w.operation, from, to: from + width };
    from += width;
    return span;
  });
};

/** The transom's height, at most half the window; 0 without one. */
export const transomHeight = (w: WindowProps): number =>
  w.transom === undefined ? 0 : Math.min(w.transom.height, w.height / 2);
