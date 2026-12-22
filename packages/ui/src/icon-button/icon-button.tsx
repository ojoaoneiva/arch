import type { ButtonHTMLAttributes, JSX, ReactNode } from "react";

export type IconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-label" | "aria-pressed" | "children" | "className"
> & {
  readonly label: string;
  readonly icon: ReactNode;
  readonly active?: boolean;
};

export function IconButton({
  label,
  icon,
  active = false,
  ...props
}: IconButtonProps): JSX.Element {
  return (
    <button
      aria-label={label}
      aria-pressed={active}
      className="ui-icon-button"
      data-active={active}
      type="button"
      {...props}
    >
      {icon}
    </button>
  );
}
