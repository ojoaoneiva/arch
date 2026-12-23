/**
 * The tabs of the open views (M5B.20): whatever the session shows gets a tab; a tab shows its
 * view again, closes (the neighbour is shown) or moves. Interface state, kept here.
 */
import { useEffect, useMemo, useState } from "react";
import type { EditorSession } from "../editor/editor-session.ts";
import {
  closeTab,
  liveTabs,
  moveTab,
  tabKey,
  tabTarget,
  withTab,
  type TabKey,
} from "../editor/view-tab-list.ts";
import type { Translate } from "../i18n/i18n-context.tsx";
import type { ViewTab } from "../layout/view-tabs.tsx";
import { useEditorValue } from "./use-editor-value.ts";
import { targetTitle } from "./use-shown-title.ts";

export interface ViewTabsState {
  readonly tabs: readonly ViewTab[];
  readonly activeId: string;
  readonly select: (id: string) => void;
  readonly close: (id: string) => void;
  readonly move: (id: string, index: number) => void;
}

export const useViewTabs = (session: EditorSession | undefined, t: Translate): ViewTabsState => {
  const active = useEditorValue(session, (s) => tabKey(s.target), "level");
  const model = useEditorValue(session, (s) => s.model, undefined);
  const levelId = useEditorValue(session, (s) => s.levelId, undefined);
  const [keys, setKeys] = useState<readonly TabKey[]>(["level"]);
  useEffect(() => {
    setKeys((current) => {
      const live = model === undefined ? current : liveTabs(current, model);
      return withTab(live, active);
    });
  }, [active, model]);
  const tabs = useMemo(
    () =>
      keys.map((id) => ({
        id,
        title:
          model === undefined || levelId === undefined
            ? t("views.groundPlan")
            : targetTitle(model, tabTarget(id), levelId, t),
      })),
    [keys, model, levelId, t],
  );
  return {
    tabs,
    activeId: active,
    select: (id) => {
      session?.openView(tabTarget(id));
    },
    close: (id) => {
      const closed = closeTab(keys, id, active);
      setKeys(closed.tabs);
      if (closed.next !== undefined) session?.openView(tabTarget(closed.next));
    },
    move: (id, index) => {
      setKeys((current) => moveTab(current, id, index));
    },
  };
};
