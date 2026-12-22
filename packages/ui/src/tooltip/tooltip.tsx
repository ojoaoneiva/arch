import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import type { JSX, ReactElement, ReactNode } from "react";

export type TooltipProps = {
  readonly content: ReactNode;
  readonly children: ReactElement;
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
};

export function Tooltip({ content, children, open, onOpenChange }: TooltipProps): JSX.Element {
  return (
    <TooltipPrimitive.Provider>
      <TooltipPrimitive.Root onOpenChange={onOpenChange} open={open}>
        <TooltipPrimitive.Trigger asChild className="ui-tooltip-trigger">
          {children}
        </TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content className="ui-tooltip-content" sideOffset={4}>
            {content}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
