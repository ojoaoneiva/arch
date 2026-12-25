/**
 * The chosen library entry (M8): its preview, its facts and its action. A model is inserted
 * with the Biblioteca tool, in the variant and at the scale chosen here; a material is laid
 * with Materiais, on the surface chosen here; a tree species is planted with Vegetação.
 */
import { SPECIES_SIZE, VEGETATION_SPECIES, type VegetationSpecies } from "@grafita/core";
import type { CatalogEntry } from "@grafita/content";
import type { PreviewTarget } from "@grafita/render3d";
import { isPlant } from "@grafita/views";
import type { JSX } from "react";
import { detailsOf } from "../editor/library/library-browser.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import type { BimDefaults, MaterialSurface } from "../editor/tools/bim/bim-defaults.ts";
import { useTranslate, type Translate } from "../i18n/i18n-context.tsx";
import { LibraryDetails, LibrarySelect } from "../layout/library-panel.tsx";
import { LibraryPreviewCanvas } from "./library-preview-canvas.tsx";
import { useEditorValue } from "./use-editor-value.ts";

export interface LibraryEntryDetailsProps {
  readonly session: EditorSession;
  readonly entry: CatalogEntry;
  readonly fallback: string | undefined;
  readonly onSnapshot: (url: string) => void;
  readonly activate: (toolId: string) => void;
}

const SURFACES: readonly MaterialSurface[] = ["auto", "floor", "wall", "ceiling"];
const SCALES = [50, 75, 100, 125, 150, 200] as const;
/** Plants per click (library-spread.ts): a single plant up to a bed or a patch of grass. */
const SPREADS = [1, 3, 5, 9, 15, 25] as const;

const isSpecies = (value: string): value is VegetationSpecies =>
  (VEGETATION_SPECIES as readonly string[]).includes(value);

const targetOf = (entry: CatalogEntry, d: BimDefaults): PreviewTarget =>
  entry.kind === "model"
    ? {
        kind: "model",
        model: entry.id,
        variant: d.library.model === entry.id ? d.library.variant : 0,
      }
    : { kind: entry.kind, id: entry.id };

/** Puts the entry in the defaults and starts the tool that places it. */
const placeEntry = (
  session: EditorSession,
  entry: CatalogEntry,
  activate: (id: string) => void,
) => {
  const d = session.state().defaults;
  if (entry.kind === "material") {
    session.setDefaults({ material: entry.id });
    activate("materials");
    return;
  }
  if (entry.kind === "species") {
    if (!isSpecies(entry.species)) return;
    const vegetation = {
      ...d.placed["vegetation"],
      species: entry.species,
      ...SPECIES_SIZE[entry.species],
    };
    session.setDefaults({ placed: { ...d.placed, vegetation } });
    activate("vegetation");
    return;
  }
  const keep = d.library.model === entry.id;
  session.setDefaults({
    library: {
      model: entry.id,
      variant: keep ? d.library.variant : 0,
      scale: keep ? d.library.scale : 1,
      spread: keep ? d.library.spread : 1,
    },
  });
  activate("library");
};

const ModelControls = (p: {
  readonly session: EditorSession;
  readonly entry: CatalogEntry & { kind: "model" };
  readonly d: BimDefaults;
  readonly t: Translate;
}) => {
  const mine = p.d.library.model === p.entry.id;
  const library = mine ? p.d.library : { model: p.entry.id, variant: 0, scale: 1, spread: 1 };
  const set = (patch: Partial<BimDefaults["library"]>): void => {
    p.session.setDefaults({ library: { ...library, ...patch } });
  };
  return (
    <div className="app-library-controls">
      <LibrarySelect
        label={p.t("library.variant")}
        onChange={(v) => {
          set({ variant: Number(v) });
        }}
        options={p.entry.variants.map((_, i) => ({ value: String(i), label: String(i + 1) }))}
        value={String(library.variant)}
      />
      <LibrarySelect
        label={p.t("library.scale")}
        onChange={(v) => {
          set({ scale: Number(v) / 100 });
        }}
        options={SCALES.map((s) => ({ value: String(s), label: `${String(s)}%` }))}
        value={String(Math.round(library.scale * 100))}
      />
      {isPlant(p.entry.category) ? (
        <LibrarySelect
          label={p.t("library.spread")}
          onChange={(v) => {
            set({ spread: Number(v) });
          }}
          options={SPREADS.map((s) => ({ value: String(s), label: String(s) }))}
          value={String(library.spread)}
        />
      ) : undefined}
    </div>
  );
};

const MaterialControls = (p: {
  readonly session: EditorSession;
  readonly d: BimDefaults;
  readonly t: Translate;
}) => (
  <div className="app-library-controls">
    <LibrarySelect
      label={p.t("library.surface")}
      onChange={(v) => {
        p.session.setDefaults({ materialSurface: v as MaterialSurface });
      }}
      options={SURFACES.map((s) => ({ value: s, label: p.t(`library.surfaces.${s}`) }))}
      value={p.d.materialSurface}
    />
  </div>
);

/** A model's variant and scale, a material's surface; nothing for a tree species. */
const controlsOf = (
  p: LibraryEntryDetailsProps,
  d: BimDefaults,
  t: Translate,
): JSX.Element | undefined => {
  if (p.entry.kind === "model")
    return <ModelControls d={d} entry={p.entry} session={p.session} t={t} />;
  if (p.entry.kind === "material") return <MaterialControls d={d} session={p.session} t={t} />;
  return undefined;
};

export const LibraryEntryDetails = (p: LibraryEntryDetailsProps): JSX.Element => {
  const t = useTranslate();
  const d = useEditorValue(p.session, (s) => s.defaults, p.session.state().defaults);
  const variant =
    p.entry.kind === "model" && d.library.model === p.entry.id ? d.library.variant : 0;
  const lines = detailsOf(p.entry, variant).map((line) => ({
    label: t(line.labelKey),
    value: line.translated === true ? t(line.value) : line.value,
  }));
  return (
    <LibraryDetails
      action={t(p.entry.kind === "material" ? "library.apply" : "library.insert")}
      controls={controlsOf(p, d, t)}
      lines={lines}
      name={t(`content:${p.entry.id}`)}
      onAction={() => {
        placeEntry(p.session, p.entry, p.activate);
      }}
      preview={
        <LibraryPreviewCanvas
          fallback={p.fallback}
          onSnapshot={p.onSnapshot}
          target={targetOf(p.entry, d)}
        />
      }
    />
  );
};
