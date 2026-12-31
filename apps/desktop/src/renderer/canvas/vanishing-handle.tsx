/**
 * The vanishing point of a perspective section (M10.23), dragged on the drawing: the handle
 * follows the pointer and the section is redrawn when it is let go, as one undoable command.
 * Arrows move it by 100 mm; a double click gives back the default.
 */
import { putView, type Vec2 } from "@grafita/core";
import { screenToWorld, worldToScreen, type Viewport } from "@grafita/render2d";
import type { JSX, KeyboardEvent, PointerEvent } from "react";
import { useState } from "react";
import type { EditorSession } from "../editor/editor-session.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface VanishingHandleProps {
  readonly session: EditorSession;
  readonly view: Viewport;
  readonly vanish: Vec2;
}

const STEP = 100;
const ARROWS: Readonly<Record<string, Vec2>> = {
  ArrowLeft: { x: -STEP, y: 0 },
  ArrowRight: { x: STEP, y: 0 },
  ArrowDown: { x: 0, y: -STEP },
  ArrowUp: { x: 0, y: STEP },
};

/** Writes the open section's vanishing point; undefined goes back to the default one. */
export const placeVanish = (session: EditorSession, vanish: Vec2 | undefined): void => {
  const { model, target } = session.state();
  const view = target.kind === "view" ? model.views.get(target.id) : undefined;
  if (view?.perspective === undefined) return;
  const rounded = vanish && { x: Math.round(vanish.x), y: Math.round(vanish.y) };
  session.execute(putView({ ...view, perspective: { ...view.perspective, vanish: rounded } }));
};

const CENTRE = 10;

export const VanishingHandle = ({ session, view, vanish }: VanishingHandleProps): JSX.Element => {
  const t = useTranslate();
  const [dragged, setDragged] = useState<Vec2 | undefined>();
  const at = worldToScreen(view, dragged ?? vanish);
  const pointAt = (event: PointerEvent<HTMLButtonElement>): Vec2 => {
    const box = (event.currentTarget.parentElement ?? event.currentTarget).getBoundingClientRect();
    return screenToWorld(view, { x: event.clientX - box.left, y: event.clientY - box.top });
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const step = ARROWS[event.key];
    if (step === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    placeVanish(session, { x: vanish.x + step.x, y: vanish.y + step.y });
  };
  return (
    <button
      type="button"
      className="app-vanishing-handle"
      aria-label={t("views.vanish")}
      title={t("views.vanish")}
      style={{ left: at.x - CENTRE, top: at.y - CENTRE }}
      onKeyDown={onKeyDown}
      onDoubleClick={() => {
        placeVanish(session, undefined);
      }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) setDragged(pointAt(event));
      }}
      onPointerUp={() => {
        if (dragged !== undefined) placeVanish(session, dragged);
        setDragged(undefined);
      }}
      onPointerCancel={() => {
        setDragged(undefined);
      }}
    />
  );
};
