import type { ButtonHTMLAttributes, JSX, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary";

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
  readonly variant?: ButtonVariant;
  readonly children: ReactNode;
};

export function Button({ variant = "primary", children, ...props }: ButtonProps): JSX.Element {
  return (
    <button className={`ui-button ui-button--${variant}`} type="button" {...props}>
      {children}
    </button>
  );
}
