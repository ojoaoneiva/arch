/**
 * The project tree of the Navigator (design board "Navegador do projeto", M5B): levels, 2D views
 * by kind, cabinet runs with their modules, sheets and comments (M5.10), each folder with its count. Pure: it reads
 * the model and says what a row opens; the container turns that into session calls.
 */
import type {
  Element,
  ElementId,
  Level,
  LevelId,
  Model,
  SheetId,
  View,
  ViewId,
} from "@grafita/core";
import type { Translate } from "../../i18n/i18n-context.tsx";
import type { ViewTarget } from "../view-target.ts";
import { elevationMetres, sortedLevels } from "./levels.ts";
import { sortedSheets, sortedViews } from "./saved-views.ts";

export type TreeIcon =
  "folder" | "level" | "plan" | "section" | "joinery" | "sheet" | "comment" | "cube";

/** What a row opens: a level plan, a view or sheet, or an element to select. */
export type TreeOpen =
  | { readonly kind: "level"; readonly id: LevelId }
  | { readonly kind: "view"; readonly id: ViewId }
  | { readonly kind: "sheet"; readonly id: SheetId }
  | { readonly kind: "element"; readonly id: ElementId; readonly levelId: LevelId };

export interface TreeNode {
  readonly id: string;
  readonly label: string;
  readonly icon: TreeIcon;
  readonly detail?: string;
  readonly count?: number;
  readonly current?: boolean;
  readonly open?: TreeOpen;
  readonly children?: readonly TreeNode[];
}

export interface TreeContext {
  readonly model: Model;
  readonly target: ViewTarget;
  readonly levelId: LevelId;
  readonly selection: ReadonlySet<ElementId>;
  readonly t: Translate;
  /** Level elevations as the locale writes them: +2,92. */
  readonly metres: (value: number) => string;
}

const folder = (id: string, label: string, children: readonly TreeNode[], count?: number) => ({
  id,
  label,
  icon: "folder" as const,
  count: count ?? children.length,
  children,
});

/** The elevation, and for a pavimento tipo (M5C.8) the level it repeats. */
const levelDetail = (c: TreeContext, level: Level): string => {
  const metres = c.metres(elevationMetres(level));
  const source = level.repeats === undefined ? undefined : c.model.levels.get(level.repeats);
  return source === undefined ? metres : c.t("levels.repeatsDetail", { metres, name: source.name });
};

const levels = (c: TreeContext): TreeNode =>
  folder(
    "levels",
    c.t("panel.levels"),
    sortedLevels(c.model).map((level) => ({
      id: level.id,
      label: level.name,
      icon: "level",
      detail: levelDetail(c, level),
      current: c.target.kind === "level" && c.levelId === level.id,
      open: { kind: "level", id: level.id },
    })),
  );

const VIEW_FOLDERS = [
  { id: "plans", key: "panel.plans", kinds: ["plan", "ceiling"], icon: "plan" },
  { id: "sections", key: "panel.sections", kinds: ["section"], icon: "section" },
  { id: "elevations", key: "panel.elevations", kinds: ["elevation"], icon: "section" },
  { id: "details", key: "panel.details", kinds: ["joinery"], icon: "joinery" },
] as const;

const viewRow = (c: TreeContext, view: View, icon: TreeIcon): TreeNode => ({
  id: view.id,
  label: view.name,
  icon,
  detail: `1:${String(view.scale)}`,
  current: c.target.kind === "view" && c.target.id === view.id,
  open: { kind: "view", id: view.id },
});

const views2d = (c: TreeContext): TreeNode => {
  const views = sortedViews(c.model).filter((v) => v.kind !== "3d");
  const folders = VIEW_FOLDERS.map((f) =>
    folder(
      f.id,
      c.t(f.key),
      views
        .filter((v) => (f.kinds as readonly string[]).includes(v.kind))
        .map((v) => viewRow(c, v, f.icon)),
    ),
  ).filter((f) => f.id !== "details" || f.children.length > 0);
  return folder("views2d", c.t("panel.views2d"), folders, views.length);
};

const modulesOf = (run: Element): readonly { readonly width: number }[] => {
  const modules = run.props["modules"];
  return Array.isArray(modules) ? (modules as readonly { readonly width: number }[]) : [];
};

const cabinetRow = (c: TreeContext, run: Element): TreeNode => {
  const open = { kind: "element", id: run.id, levelId: run.levelId } as const;
  const modules = modulesOf(run).map((m, i) => ({
    id: `${run.id}:${String(i)}`,
    label: `${c.t("properties.section.module", { n: String(i + 1) })} · ${String(m.width)}`,
    icon: "plan" as const,
    open,
  }));
  return {
    id: run.id,
    label: typeof run.props["name"] === "string" ? run.props["name"] : c.t("toolbar.cabinet"),
    icon: "joinery",
    count: modules.length,
    current: c.selection.has(run.id),
    open,
    children: modules,
  };
};

const joinery = (c: TreeContext): TreeNode =>
  folder(
    "joinery",
    c.t("panel.joinery"),
    [...c.model.elements.values()].filter((e) => e.kind === "joinery").map((e) => cabinetRow(c, e)),
  );

const sheets = (c: TreeContext): TreeNode =>
  folder(
    "sheets",
    c.t("panel.sheets"),
    sortedSheets(c.model).map((s) => ({
      id: s.id,
      label: `${s.number} · ${s.name}`,
      icon: "sheet",
      detail: s.size,
      current: c.target.kind === "sheet" && c.target.id === s.id,
      open: { kind: "sheet", id: s.id },
    })),
  );

const commentText = (e: Element): string =>
  typeof e.props["text"] === "string" ? (e.props["text"].split("\n")[0] ?? "") : "";

/** The working notes, each selecting its comment on its level; only when there are any. */
const comments = (c: TreeContext): readonly TreeNode[] => {
  const rows = [...c.model.elements.values()]
    .filter((e) => e.kind === "comment")
    .map((e) => ({
      id: e.id,
      label: commentText(e),
      icon: "comment" as const,
      detail: c.model.levels.get(e.levelId)?.name ?? "",
      current: c.selection.has(e.id),
      open: { kind: "element", id: e.id, levelId: e.levelId } as const,
    }));
  return rows.length === 0 ? [] : [folder("comments", c.t("views.category.comments"), rows)];
};

/** Saved 3D scenes (M5B.3), each opened in the 3D view with its camera and sun. */
const views3d = (c: TreeContext): TreeNode => {
  const views = sortedViews(c.model).filter((v) => v.kind === "3d");
  return folder(
    "views3d",
    c.t("panel.views3d"),
    views.map((v) => ({
      id: v.id,
      label: v.name,
      icon: "cube" as const,
      current: c.target.kind === "view" && c.target.id === v.id,
      open: { kind: "view" as const, id: v.id },
    })),
  );
};

/** The whole tree, in the order of the design board. */
export const projectTree = (c: TreeContext): readonly TreeNode[] => [
  levels(c),
  views2d(c),
  views3d(c),
  joinery(c),
  sheets(c),
  ...comments(c),
];

const plain = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Rows whose name holds the query, with the folders that lead to them; all when it is empty. */
export const filterTree = (nodes: readonly TreeNode[], query: string): readonly TreeNode[] => {
  const wanted = plain(query.trim());
  if (wanted === "") return nodes;
  return nodes.flatMap((node): TreeNode[] => {
    if (plain(node.label).includes(wanted)) return [node];
    const children = filterTree(node.children ?? [], query);
    return children.length > 0 ? [{ ...node, children }] : [];
  });
};

/** Ids of every folder (a row with children), to collapse them all at once. */
export const folderIds = (nodes: readonly TreeNode[]): readonly string[] =>
  nodes.flatMap((n) => (n.children === undefined ? [] : [n.id, ...folderIds(n.children)]));

/** Without the folders that hold nothing (the Filtrar button). */
export const withoutEmpty = (nodes: readonly TreeNode[]): readonly TreeNode[] =>
  nodes.flatMap((n): TreeNode[] => {
    if (n.children === undefined) return [n];
    if (n.icon !== "folder") return [{ ...n, children: withoutEmpty(n.children) }];
    const children = withoutEmpty(n.children);
    return children.length === 0 ? [] : [{ ...n, children }];
  });
