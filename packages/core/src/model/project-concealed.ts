import type { ElementId } from "../ids.ts";

/** Hidden in the two drawings that are not saved views (M11.4, ADR-080). */
export interface ProjectConcealed {
  /** Hidden in the plan of the levels. */
  readonly plan?: readonly ElementId[] | undefined;
  /** Hidden in the working 3D view. */
  readonly scene?: readonly ElementId[] | undefined;
}
