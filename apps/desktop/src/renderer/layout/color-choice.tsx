/**
 * A colour: ready swatches and the system's own picker. The picker reports every colour the
 * pointer passes over; only the one it closes with is handed on, so an edit is one undo step.
 */
import { useEffect, useRef, type JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface ColorChoiceProps {
  readonly label: string;
  /** "#rrggbb". */
  readonly value: string;
  readonly swatches: readonly string[];
  readonly onPick: (color: string) => void;
}

/** CSSOM, not a style attribute: allowed by the CSP. */
const paint =
  (color: string) =>
  (element: HTMLElement | null): void => {
    element?.style.setProperty("background", color);
  };

export const ColorChoice = ({ label, value, swatches, onPick }: ColorChoiceProps): JSX.Element => {
  const t = useTranslate();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const picker = input.current;
    if (picker === null) return undefined;
    // React's onChange is the input event; the native change comes once, when the picker closes.
    const picked = (): void => {
      onPick(picker.value);
    };
    picker.addEventListener("change", picked);
    return () => {
      picker.removeEventListener("change", picked);
    };
  }, [onPick]);
  return (
    <div aria-label={label} className="app-color-choice" role="group">
      {swatches.map((color) => (
        <button
          aria-label={t("properties.colorSwatch", { color })}
          aria-pressed={color === value}
          className="app-color-swatch"
          key={color}
          onClick={() => {
            onPick(color);
          }}
          ref={paint(color)}
          type="button"
        />
      ))}
      <input
        aria-label={t("properties.colorOther")}
        className="app-color-other"
        defaultValue={value}
        key={value}
        ref={input}
        type="color"
      />
    </div>
  );
};
