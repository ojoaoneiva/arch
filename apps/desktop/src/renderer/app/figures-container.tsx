/**
 * Figuras in Properties (M9, M10.27): the people, and every variant of the vegetation library's plants, each with its
 * picture; choosing one puts it in the defaults, and the Figuras tool sets it down at each
 * click. Only the author's own plants are in the library (ADR-064).
 */
import { libraryEntries, sectionOf, type CatalogModel } from "@grafita/content";
import { ENTOURAGE_FIGURES, type EntourageFigure, type Vec2 } from "@grafita/core";
import { drawSymbol, LIGHT_SYMBOLS, personDrawing } from "@grafita/views";
import { PREVIEW_SOURCE } from "../editor/tools/tool.ts";
import type { JSX } from "react";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate, type Translate } from "../i18n/i18n-context.tsx";
import { FigurePicker, type FigureOption } from "../layout/figure-picker.tsx";
import type { FigureDefaults } from "../editor/tools/bim/bim-defaults.ts";
import { PanelHeader } from "../layout/panel-header.tsx";
import { useEditorValue } from "./use-editor-value.ts";

const SEPARATOR = "#";

const plants = (): CatalogModel[] =>
  libraryEntries().flatMap((e) => (e.kind === "model" && sectionOf(e) === "vegetation" ? [e] : []));

/** One option per variant: "coconut-palm#1", named "Coqueiro 2". */
export const figureOptions = (t: Translate): FigureOption[] =>
  plants().flatMap((entry) =>
    entry.variants.map((variant, i) => ({
      id: `${entry.id}${SEPARATOR}${String(i)}`,
      label: t("figures.option", { name: t(`content:${entry.id}`), n: String(i + 1) }),
      image: variant.thumb ?? entry.thumb,
    })),
  );

const PERSON = "person:";
const STROKE = 10;

type Point = (p: Vec2) => string;

const thick = (a: Vec2, b: Vec2, at: Point): string => {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const n = { x: (-(b.y - a.y) / length) * STROKE, y: ((b.x - a.x) / length) * STROKE };
  return `M${at(a)}L${at(b)}L${at({ x: b.x + n.x, y: b.y + n.y })}L${at({ x: a.x + n.x, y: a.y + n.y })}Z`;
};

const circle = (center: Vec2, radius: number, at: Point): string => {
  const r = String(Math.round(radius));
  const [left, right] = [center.x - radius, center.x + radius].map((x) => at({ x, y: center.y }));
  return `M${left ?? ""}A${r} ${r} 0 1 0 ${right ?? ""}A${r} ${r} 0 1 0 ${left ?? ""}Z`;
};

/** A person's silhouette as an SVG path, y turned down as the screen counts it. */
const outlineOf = (figure: EntourageFigure): FigureOption["outline"] => ({
  path: personDrawing(figure, "side")
    .flatMap(({ shapes }) => shapes.flat())
    .map(
      (ring) =>
        `M${ring.map((p) => `${String(Math.round(p.x))} ${String(Math.round(1800 - p.y))}`).join("L")}Z`,
    )
    .join(""),
  box: "-900 0 1800 1850",
});

export const peopleOptions = (t: Translate): FigureOption[] =>
  ENTOURAGE_FIGURES.map((figure) => ({
    id: `${PERSON}${figure}`,
    label: t(`figures.person.${figure}`),
    outline: outlineOf(figure),
  }));

const LIGHT = "light:";

/** A symbol of the plan as an SVG path: its lines and circles, y turned down. */
const symbolOutline = (symbol: string): FigureOption["outline"] => {
  const at = (p: Vec2): string => `${String(Math.round(p.x))} ${String(Math.round(-p.y))}`;
  const drawn = drawSymbol(symbol, {
    source: PREVIEW_SOURCE,
    position: { x: 0, y: 0 },
    rotation: 0,
    tone: "black",
    length: 300,
  });
  // Lines are given a little width by going there and back beside themselves.
  const path = drawn.flatMap((p) => {
    if (p.kind === "line") return [thick(p.a, p.b, at)];
    if (p.kind !== "arc") return [];
    return [circle(p.center, p.radius, at), circle(p.center, p.radius - STROKE, at)];
  });
  return { path: path.join(""), box: "-200 -200 400 400" };
};

/** The lights, inserted like the vegetation (M11.6): one per symbol. */
export const lightOptions = (t: Translate): FigureOption[] =>
  LIGHT_SYMBOLS.map((symbol) => ({
    id: `${LIGHT}${symbol}`,
    label: t(`symbol.${symbol}`),
    outline: symbolOutline(symbol),
  }));

/** The defaults a chosen tile sets: a person, a light or a plant's variant. */
export const chosenFigure = (id: string, current: FigureDefaults): FigureDefaults => {
  const person = ENTOURAGE_FIGURES.find((figure) => id === `${PERSON}${figure}`);
  if (person !== undefined) return { ...current, person, light: undefined };
  if (id.startsWith(LIGHT)) return { ...current, person: undefined, light: id.slice(LIGHT.length) };
  const [model = "", variant = "0"] = id.split(SEPARATOR);
  return { model, variant: Number(variant) };
};

const idOf = ({ model, variant, person, light }: FigureDefaults): string => {
  if (light !== undefined) return `${LIGHT}${light}`;
  return person === undefined ? `${model}${SEPARATOR}${String(variant)}` : `${PERSON}${person}`;
};

export const FiguresContainer = ({ session }: { readonly session: EditorSession }): JSX.Element => {
  const t = useTranslate();
  const figure = useEditorValue(session, (s) => s.defaults.figure, session.state().defaults.figure);
  return (
    <>
      <PanelHeader subtitle={t("figures.subtitle")} title={t("toolbar.figures")} />
      <FigurePicker
        chosen={idOf(figure)}
        groups={[
          {
            title: t("figures.vegetation"),
            options: figureOptions(t),
            empty: t("figures.empty"),
          },
          { title: t("figures.lights"), options: lightOptions(t), empty: "" },
          { title: t("figures.people"), options: peopleOptions(t), empty: "" },
        ]}
        onChoose={(id) => {
          session.setDefaults({ figure: chosenFigure(id, figure) });
        }}
      />
    </>
  );
};
