/**
 * Figuras in Properties (M9, M10.27): the people, and every variant of the vegetation library's plants, each with its
 * picture; choosing one puts it in the defaults, and the Figuras tool sets it down at each
 * click. Only the author's own plants are in the library (ADR-064).
 */
import { libraryEntries, sectionOf, type CatalogModel } from "@grafita/content";
import { ENTOURAGE_FIGURES, type EntourageFigure } from "@grafita/core";
import { personDrawing } from "@grafita/views";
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

/** The defaults a chosen tile sets: a person, or a plant's variant. */
export const chosenFigure = (id: string, current: FigureDefaults): FigureDefaults => {
  const person = ENTOURAGE_FIGURES.find((figure) => id === `${PERSON}${figure}`);
  if (person !== undefined) return { ...current, person };
  const [model = "", variant = "0"] = id.split(SEPARATOR);
  return { model, variant: Number(variant) };
};

const idOf = ({ model, variant, person }: FigureDefaults): string =>
  person === undefined ? `${model}${SEPARATOR}${String(variant)}` : `${PERSON}${person}`;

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
          { title: t("figures.people"), options: peopleOptions(t), empty: "" },
        ]}
        onChoose={(id) => {
          session.setDefaults({ figure: chosenFigure(id, figure) });
        }}
      />
    </>
  );
};
