/** "Editando: Pavimento tipo (×8)" over the 3D view while a block is open (M10.10). */
import type { JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface BlockBannerProps {
  readonly name: string;
  /** How many floors the block is drawn on; 1 says nothing. */
  readonly copies: number;
  /** None when there is nothing to leave (an isolated level). */
  readonly onLeave?: (() => void) | undefined;
}

export const BlockBanner = ({ name, copies, onLeave }: BlockBannerProps): JSX.Element => {
  const t = useTranslate();
  const text =
    copies > 1
      ? t("view3d.editingCopies", { name, n: String(copies) })
      : t("view3d.editing", { name });
  return (
    <div className="app-block-banner" role="status">
      <span>{text}</span>
      {onLeave === undefined ? null : (
        <button className="app-block-leave" onClick={onLeave} type="button">
          {t("view3d.leaveBlock")}
        </button>
      )}
    </div>
  );
};
