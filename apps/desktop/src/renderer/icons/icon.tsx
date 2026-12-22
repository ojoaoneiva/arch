/** An icon of the approved library. Decorative: the control around it carries the label. */
import type { JSX } from "react";
import { iconUrl, isClay, type IconRef } from "./icon-library.ts";

export interface IconProps {
  readonly icon: IconRef;
  readonly size?: number;
}

export const Icon = ({ icon, size = 24 }: IconProps): JSX.Element => (
  <img
    alt=""
    aria-hidden="true"
    className="app-icon"
    data-clay={isClay(icon)}
    draggable={false}
    height={size}
    src={iconUrl(icon)}
    width={size}
  />
);
