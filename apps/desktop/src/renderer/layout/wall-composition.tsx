/**
 * The wall's "Composição" in Properties (board "Parede com camadas e esquadrias configuráveis"):
 * the total thickness, the section strip, one row per layer (a click opens its fields: name,
 * thickness, function, material and cut fill, and moves or removes it), "+ Adicionar camada",
 * and, for a composition of the wall's own, "Salvar como tipo" and "Voltar ao tipo".
 * Presentational: the container turns each action into a command (rule 2).
 */
import { LAYER_FILLS, LAYER_ROLES, WALL_MATERIALS, type WallLayer } from "@grafita/core";
import { useState, type JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LayerStrip, LayerSwatch } from "./layer-strip.tsx";
import { PropertiesForm, type FormField, type FormOption } from "./properties-form.tsx";

export interface WallCompositionProps {
  readonly layers: readonly WallLayer[];
  readonly core: number;
  readonly total: number;
  readonly custom: boolean;
  readonly onLayer: (index: number, key: string, value: string) => void;
  readonly onAdd: (index: number) => void;
  readonly onRemove: (index: number) => void;
  readonly onMove: (index: number, delta: -1 | 1) => void;
  readonly onTotal: (value: string) => void;
  readonly onSaveType: () => void;
  readonly onBackToType: () => void;
}

const options = (values: readonly string[], prefix: string): readonly FormOption[] =>
  values.map((value) => ({ value, label: `${prefix}.${value}` }));

const layerFields = (layer: WallLayer, isCore: boolean): FormField[] => [
  { key: "name", labelKey: "properties.layerName", kind: "text", value: layer.name ?? "" },
  {
    key: "thickness",
    labelKey: "properties.thickness",
    kind: "number",
    value: layer.thickness,
    unit: "mm",
  },
  {
    key: "role",
    labelKey: "properties.layerRole",
    kind: "select",
    value: layer.role ?? (isCore ? "core" : "finish"),
    options: options(LAYER_ROLES, "properties.layerRoles"),
  },
  {
    key: "material",
    labelKey: "properties.layerMaterial",
    kind: "select",
    value: layer.material,
    options: options(WALL_MATERIALS, "properties.layerMaterials"),
  },
  {
    key: "fill",
    labelKey: "properties.layerFill",
    kind: "select",
    value: layer.fill ?? "solid",
    options: options(LAYER_FILLS, "properties.layerFills"),
  },
];

interface RowProps extends Pick<WallCompositionProps, "onLayer" | "onRemove" | "onMove"> {
  readonly layer: WallLayer;
  readonly index: number;
  readonly count: number;
  readonly isCore: boolean;
  readonly open: boolean;
  readonly onOpen: () => void;
}

const Actions = (p: RowProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div className="app-layer-actions">
      <button
        disabled={p.index === 0}
        onClick={() => {
          p.onMove(p.index, -1);
        }}
        type="button"
      >
        {t("properties.layerUp")}
      </button>
      <button
        disabled={p.index === p.count - 1}
        onClick={() => {
          p.onMove(p.index, 1);
        }}
        type="button"
      >
        {t("properties.layerDown")}
      </button>
      <button
        disabled={p.isCore}
        onClick={() => {
          p.onRemove(p.index);
        }}
        type="button"
      >
        {t("properties.layerRemove")}
      </button>
    </div>
  );
};

const Row = (p: RowProps): JSX.Element => {
  const t = useTranslate();
  const name =
    p.layer.name === undefined || p.layer.name === ""
      ? t(`properties.layerMaterials.${p.layer.material}`)
      : p.layer.name;
  return (
    <li className="app-layer" data-open={p.open}>
      <button aria-expanded={p.open} className="app-layer-head" onClick={p.onOpen} type="button">
        <LayerSwatch fill={p.layer.fill} />
        <span className="app-layer-name">{name}</span>
        {p.isCore ? (
          <span className="app-layer-core">{t("properties.layerRoles.core")}</span>
        ) : null}
        <span className="app-layer-thickness">{`${String(p.layer.thickness)} mm`}</span>
      </button>
      {p.open ? (
        <div className="app-layer-editor">
          <PropertiesForm
            fields={layerFields(p.layer, p.isCore)}
            onChange={(key, value) => {
              p.onLayer(p.index, key, value);
            }}
          />
          <Actions {...p} />
        </div>
      ) : null}
    </li>
  );
};

const Own = (p: WallCompositionProps): JSX.Element | null => {
  const t = useTranslate();
  if (!p.custom) return null;
  return (
    <div className="app-layer-own">
      <button onClick={p.onSaveType} type="button">
        {t("properties.saveAsType")}
      </button>
      <button onClick={p.onBackToType} type="button">
        {t("properties.backToType")}
      </button>
    </div>
  );
};

interface ListProps extends WallCompositionProps {
  readonly open: number | undefined;
  readonly onOpen: (index: number | undefined) => void;
}

const List = (p: ListProps): JSX.Element => (
  <ol className="app-layer-list">
    {p.layers.map((layer, index) => (
      <Row
        count={p.layers.length}
        index={index}
        isCore={index === p.core}
        key={index}
        layer={layer}
        onLayer={p.onLayer}
        onMove={p.onMove}
        onOpen={() => {
          p.onOpen(p.open === index ? undefined : index);
        }}
        onRemove={p.onRemove}
        open={p.open === index}
      />
    ))}
  </ol>
);

const totalField = (total: number): FormField => ({
  key: "total",
  labelKey: "properties.totalThickness",
  kind: "number",
  value: Math.round(total * 10) / 10,
  unit: "mm",
});

export const WallComposition = (p: WallCompositionProps): JSX.Element => {
  const t = useTranslate();
  const [open, setOpen] = useState<number | undefined>(undefined);
  const title = t("properties.section.composition", { n: String(p.layers.length) });
  return (
    <section aria-label={title} className="app-properties-section app-composition">
      <h3 className="app-panel-heading">{title}</h3>
      <Own {...p} />
      <PropertiesForm
        fields={[totalField(p.total)]}
        onChange={(_key, value) => {
          p.onTotal(value);
        }}
      />
      <LayerStrip core={p.core} layers={p.layers} />
      <List {...p} onOpen={setOpen} open={open} />
      <button
        className="app-layer-add"
        onClick={() => {
          p.onAdd(open ?? p.layers.length - 1);
        }}
        type="button"
      >
        {t("properties.addLayer")}
      </button>
    </section>
  );
};
