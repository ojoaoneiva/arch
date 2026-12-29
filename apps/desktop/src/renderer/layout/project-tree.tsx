/**
 * The Navigator's project tree (design board "Navegador do projeto", M5B): a search field,
 * Filtrar (hide what is empty) and Recolher tudo, then folders with counts that open and close.
 * A row opens its level, view, sheet or element. Presentational: nodes and callbacks come in.
 */
import { useState, type JSX } from "react";
import {
  filterTree,
  folderIds,
  withoutEmpty,
  type TreeNode,
  type TreeOpen,
} from "../editor/bim/navigator-tree.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { LineIcon } from "../icons/line-icon.tsx";
import { RenameField, RowMenu, type RowAction } from "./tree-row-menu.tsx";

/** The + on a folder row (a new level). */
export interface TreeAdd {
  readonly folder: string;
  readonly labelKey: string;
  readonly run: () => void;
}

/** The row menu (M5B.5): which entries a row has, and what each does. */
export interface TreeRowActions {
  readonly of: (open: TreeOpen | undefined) => readonly RowAction[];
  /** Shows a level alone in the 3D view (M10.20). */
  readonly isolate: (open: TreeOpen) => void;
  readonly rename: (open: TreeOpen, name: string) => void;
  readonly duplicate: (open: TreeOpen) => void;
  readonly remove: (open: TreeOpen) => void;
}

export interface ProjectTreeProps {
  readonly nodes: readonly TreeNode[];
  readonly onOpen: (open: TreeOpen) => void;
  readonly adds?: readonly TreeAdd[];
  readonly actions?: TreeRowActions;
}

interface RowsProps extends Omit<ProjectTreeProps, "nodes"> {
  readonly nodes: readonly TreeNode[];
  readonly closed: ReadonlySet<string>;
  readonly onToggle: (id: string) => void;
}

const Label = ({ node, open }: { readonly node: TreeNode; readonly open: boolean }) => (
  <>
    <LineIcon name={node.icon === "folder" && open ? "folderOpen" : node.icon} size={14} />
    <span className="app-nav-label">{node.label}</span>
    {node.count === undefined ? null : <span className="app-nav-count">{node.count}</span>}
    {node.detail === undefined ? null : <span className="app-nav-detail">{node.detail}</span>}
  </>
);

interface TwistProps {
  readonly node: TreeNode;
  readonly open: boolean;
  readonly onToggle: (id: string) => void;
}

const Twist = ({ node, open, onToggle }: TwistProps): JSX.Element =>
  node.children === undefined ? (
    <span aria-hidden="true" className="app-nav-twist" />
  ) : (
    <button
      aria-expanded={open}
      aria-label={node.label}
      className="app-nav-twist"
      onClick={() => {
        onToggle(node.id);
      }}
      type="button"
    >
      <LineIcon name={open ? "down" : "chevron"} size={12} />
    </button>
  );

interface HeadProps extends TwistProps {
  readonly renaming: boolean;
  readonly onRenaming: (on: boolean) => void;
  readonly canRename: boolean;
  readonly onOpen: (open: TreeOpen) => void;
  readonly onRename: ((open: TreeOpen, name: string) => void) | undefined;
}

/** The row's name: a button that opens it (two clicks rename it), or the rename field. */
const Head = (p: HeadProps): JSX.Element => {
  const { node } = p;
  if (p.renaming)
    return (
      <RenameField
        initial={node.label}
        onDone={(name) => {
          p.onRenaming(false);
          if (name !== undefined && node.open !== undefined) p.onRename?.(node.open, name);
        }}
      />
    );
  return (
    <button
      aria-current={node.current === true ? "true" : undefined}
      className="app-nav-open"
      onClick={() => {
        if (node.open === undefined) p.onToggle(node.id);
        else p.onOpen(node.open);
      }}
      onDoubleClick={() => {
        if (p.canRename) p.onRenaming(true);
      }}
      type="button"
    >
      <Label node={node} open={p.open} />
    </button>
  );
};

const AddButton = ({ add }: { readonly add: TreeAdd | undefined }): JSX.Element | null => {
  const t = useTranslate();
  if (add === undefined) return null;
  return (
    <button
      aria-label={t(add.labelKey)}
      className="app-nav-add"
      onClick={add.run}
      title={t(add.labelKey)}
      type="button"
    >
      <LineIcon name="plus" size={12} />
    </button>
  );
};

const Row = (props: RowsProps & { readonly node: TreeNode }): JSX.Element => {
  const { node, closed } = props;
  const open = node.children !== undefined && !closed.has(node.id);
  const [renaming, setRenaming] = useState(false);
  const actions = props.actions?.of(node.open) ?? [];
  const act = (action: RowAction): void => {
    const target = node.open;
    if (target === undefined || props.actions === undefined) return;
    if (action === "rename") setRenaming(true);
    else props.actions[action](target);
  };
  return (
    <li className="app-nav-item" data-folder={node.icon === "folder"}>
      <div className="app-nav-row" data-current={node.current === true}>
        <Twist node={node} onToggle={props.onToggle} open={open} />
        <Head
          canRename={actions.includes("rename")}
          node={node}
          onOpen={props.onOpen}
          onRename={props.actions?.rename}
          onRenaming={setRenaming}
          onToggle={props.onToggle}
          open={open}
          renaming={renaming}
        />
        <AddButton add={props.adds?.find((a) => a.folder === node.id)} />
        <RowMenu actions={renaming ? [] : actions} label={node.label} onAction={act} />
      </div>
      {open ? <Rows {...props} nodes={node.children ?? []} /> : null}
    </li>
  );
};

const Rows = (props: RowsProps): JSX.Element => (
  <ul className="app-nav-tree">
    {props.nodes.map((node) => (
      <Row {...props} key={node.id} node={node} />
    ))}
  </ul>
);

interface ToolsProps {
  readonly query: string;
  readonly onQuery: (query: string) => void;
  readonly filtered: boolean;
  readonly onFilter: () => void;
  readonly onCollapse: () => void;
}

const Tools = ({ query, onQuery, filtered, onFilter, onCollapse }: ToolsProps): JSX.Element => {
  const t = useTranslate();
  return (
    <div className="app-nav-tools">
      <label className="app-nav-search">
        <LineIcon name="search" size={13} />
        <input
          aria-label={t("panel.search")}
          onChange={(event) => {
            onQuery(event.currentTarget.value);
          }}
          placeholder={t("panel.search")}
          type="search"
          value={query}
        />
      </label>
      <button
        aria-label={t("panel.filterEmpty")}
        aria-pressed={filtered}
        className="app-nav-tool"
        onClick={onFilter}
        title={t("panel.filterEmpty")}
        type="button"
      >
        <LineIcon name="filter" size={13} />
      </button>
      <button
        aria-label={t("panel.collapseAll")}
        className="app-nav-tool"
        onClick={onCollapse}
        title={t("panel.collapseAll")}
        type="button"
      >
        <LineIcon name="collapse" size={13} />
      </button>
    </div>
  );
};

export const ProjectTree = ({ nodes, onOpen, adds, actions }: ProjectTreeProps): JSX.Element => {
  const t = useTranslate();
  const [query, setQuery] = useState("");
  const [filtered, setFiltered] = useState(false);
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const shown = filterTree(filtered ? withoutEmpty(nodes) : nodes, query);
  const toggle = (id: string): void => {
    setClosed((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };
  return (
    <nav aria-label={t("panel.project")} className="app-nav">
      <Tools
        filtered={filtered}
        onCollapse={() => {
          setClosed(new Set(folderIds(nodes)));
        }}
        onFilter={() => {
          setFiltered((on) => !on);
        }}
        onQuery={setQuery}
        query={query}
      />
      <Rows
        closed={query.trim() === "" ? closed : new Set()}
        nodes={shown}
        onOpen={onOpen}
        onToggle={toggle}
        {...(adds === undefined ? {} : { adds })}
        {...(actions === undefined ? {} : { actions })}
      />
    </nav>
  );
};
