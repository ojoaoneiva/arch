/** The banner of the block open in the 3D view (M10.10), bound to the session. */
import { seriesSource, type Model } from "@grafita/core";
import type { JSX } from "react";
import type { EditorSession } from "../editor/editor-session.ts";
import { copiesOf, type Blocks } from "../editor/space/blocks.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";
import { BlockBanner } from "../layout/block-banner.tsx";
import { useEditorValue } from "./use-editor-value.ts";

/** The open block's name and on how many floors it is drawn; none when nothing is open. */
const openBlock = (model: Model, { level: id, group }: Blocks) => {
  const level = id === undefined ? undefined : model.levels.get(id);
  if (level === undefined) return group === undefined ? undefined : { name: undefined, copies: 1 };
  const source = model.levels.get(seriesSource(model, level.id)) ?? level;
  return {
    name: group === undefined ? source.name : undefined,
    copies: copiesOf(model, level.id),
  };
};

export const BlockBannerContainer = (props: {
  readonly session: EditorSession;
  readonly isolated: boolean;
}): JSX.Element | null => {
  const { session, isolated } = props;
  const t = useTranslate();
  const { blocks } = useEditorValue(session, (s) => s.space, session.state().space);
  const model = useEditorValue(session, (s) => s.model, session.state().model);
  const open = openBlock(model, blocks);
  if (open === undefined) return null;
  const leave = (): void => {
    session.space.leave();
  };
  return (
    <BlockBanner
      copies={open.copies}
      name={open.name ?? t("view3d.group")}
      onLeave={isolated && blocks.group === undefined ? undefined : leave}
    />
  );
};
