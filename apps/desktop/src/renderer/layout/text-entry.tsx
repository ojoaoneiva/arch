/** The text field of the text tool: Enter places the text, Esc cancels (doc 08). */
import { useState, type JSX } from "react";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface TextEntryProps {
  readonly onSubmit: (text: string) => void;
  readonly onCancel: () => void;
  /** What the field starts with (a room's name to edit). */
  readonly initial?: string;
}

export const TextEntry = ({ onSubmit, onCancel, initial = "" }: TextEntryProps): JSX.Element => {
  const t = useTranslate();
  const [value, setValue] = useState(initial);
  return (
    <input
      aria-label={t("workspace.textEntry")}
      autoFocus
      className="app-text-entry"
      maxLength={1000}
      onChange={(event) => {
        setValue(event.currentTarget.value);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") onSubmit(value);
        else if (event.key === "Escape") onCancel();
      }}
      value={value}
    />
  );
};
