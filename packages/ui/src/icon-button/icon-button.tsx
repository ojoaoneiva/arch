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
  // Wrappers such as Tooltip (Radix asChild) inject a className: keep ours and add theirs.
  const { className: injected, ...rest } = props as typeof props & { readonly className?: string };
  return (
    <button
      aria-label={label}
      aria-pressed={active}
      data-active={active}
      type="button"
      {...rest}
      className={injected === undefined ? "ui-icon-button" : `ui-icon-button ${injected}`}
    >
      {icon}
    </button>
  );
}
