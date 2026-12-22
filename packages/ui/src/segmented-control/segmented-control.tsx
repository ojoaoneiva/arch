import * as ToggleGroup from "@radix-ui/react-toggle-group";
import type { JSX } from "react";

export type SegmentedControlOption = {
  readonly value: string;
  readonly label: string;
};

export type SegmentedControlProps = {
  readonly label: string;
  readonly options: readonly SegmentedControlOption[];
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly disabled?: boolean;
};

export function SegmentedControl({
  label,
  options,
  value,
  onValueChange,
  disabled = false,
}: SegmentedControlProps): JSX.Element {
  return (
    <ToggleGroup.Root
      aria-label={label}
      className="ui-segmented-root"
      disabled={disabled}
      onValueChange={onValueChange}
      type="single"
      value={value}
    >
      {options.map((option) => (
        <ToggleGroup.Item className="ui-segmented" key={option.value} value={option.value}>
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
