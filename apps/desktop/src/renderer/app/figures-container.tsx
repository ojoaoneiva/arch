/**
 * Figuras in Properties (M9): every variant of the vegetation library's plants, each with its
 * picture; choosing one puts it in the defaults, and the Figuras tool sets it down at each
 * click. Only the author's own plants are in the library (ADR-064).
 */
import { libraryEntries, sectionOf, type CatalogModel } from "@grafita/content";
import type { JSX } from "react";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate, type Translate } from "../i18n/i18n-context.tsx";
import { FigurePicker, type FigureOption } from "../layout/figure-picker.tsx";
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

const parsed = (id: string): { model: string; variant: number } => {
  const [model = "", variant = "0"] = id.split(SEPARATOR);
  return { model, variant: Number(variant) };
};

export const FiguresContainer = ({ session }: { readonly session: EditorSession }): JSX.Element => {
  const t = useTranslate();
  const figure = useEditorValue(session, (s) => s.defaults.figure, session.state().defaults.figure);
  return (
    <>
      <PanelHeader subtitle={t("figures.subtitle")} title={t("toolbar.figures")} />
      <FigurePicker
        chosen={`${figure.model}${SEPARATOR}${String(figure.variant)}`}
        empty={t("figures.empty")}
        onChoose={(id) => {
          session.setDefaults({ figure: parsed(id) });
        }}
        options={figureOptions(t)}
      />
    </>
  );
};
