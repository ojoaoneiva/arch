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

/** The + on a folder row (a new level). */
export interface TreeAdd {
  readonly folder: string;
  readonly labelKey: string;
  readonly run: () => void;
}

export interface ProjectTreeProps {
  readonly nodes: readonly TreeNode[];
  readonly onOpen: (open: TreeOpen) => void;
  readonly adds?: readonly TreeAdd[];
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

const Row = (props: RowsProps & { readonly node: TreeNode }): JSX.Element => {
  const t = useTranslate();
  const { node, closed, onToggle, onOpen } = props;
  const open = node.children !== undefined && !closed.has(node.id);
  const add = props.adds?.find((a) => a.folder === node.id);
  return (
    <li className="app-nav-item" data-folder={node.icon === "folder"}>
      <div className="app-nav-row" data-current={node.current === true}>
        {node.children === undefined ? (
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
        )}
        <button
          aria-current={node.current === true ? "true" : undefined}
          className="app-nav-open"
          onClick={() => {
            if (node.open === undefined) onToggle(node.id);
            else onOpen(node.open);
          }}
          type="button"
        >
          <Label node={node} open={open} />
        </button>
        {add === undefined ? null : (
          <button
            aria-label={t(add.labelKey)}
            className="app-nav-add"
            onClick={add.run}
            title={t(add.labelKey)}
            type="button"
          >
            <LineIcon name="plus" size={12} />
          </button>
        )}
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

export const ProjectTree = ({ nodes, onOpen, adds }: ProjectTreeProps): JSX.Element => {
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
      />
    </nav>
  );
};
