/**
 * The sun dial bound to the project (M5B.4): the hour and month are the 3D view's settings; the
 * north is the project's, so turning the ring is one invertible command (rule 2).
 */
import { updateProject } from "@grafita/core";
import type { JSX } from "react";
import type { View3dSettings } from "../editor/bim/view3d-options.ts";
import type { EditorSession } from "../editor/editor-session.ts";
import { SunBar } from "../layout/sun-bar.tsx";
import { SunDial } from "../layout/sun-dial.tsx";
import { useEditorValue } from "./use-editor-value.ts";

export interface SunDialContainerProps {
  readonly session: EditorSession;
  readonly settings: View3dSettings;
  readonly onChange: (patch: Partial<View3dSettings>) => void;
}

/** Radians kept within (−π, π], as the project schema expects one turn at most. */
const wrapped = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

export const SunDialContainer = ({
  session,
  settings,
  onChange,
}: SunDialContainerProps): JSX.Element => {
  const north = useEditorValue(session, (s) => s.model.project.north ?? 0, 0);
  return (
    <>
      <SunDial
        north={north}
        onChange={onChange}
        onNorth={(next) => {
          session.execute(updateProject({ north: wrapped(next) }));
        }}
        settings={settings}
      />
      <SunBar onChange={onChange} settings={settings} />
    </>
  );
};
