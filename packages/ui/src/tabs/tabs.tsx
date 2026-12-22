import * as TabsPrimitive from "@radix-ui/react-tabs";
import type { JSX, ReactNode } from "react";

export type TabOption = {
  readonly value: string;
  readonly label: string;
  readonly content?: ReactNode;
  readonly disabled?: boolean;
};

export type TabsProps = {
  readonly label: string;
  readonly tabs: readonly TabOption[];
  readonly value: string;
  readonly onValueChange: (value: string) => void;
};

export function Tabs({ label, tabs, value, onValueChange }: TabsProps): JSX.Element {
  return (
    <TabsPrimitive.Root onValueChange={onValueChange} value={value}>
      <TabsPrimitive.List aria-label={label} className="ui-tabs-list">
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger
            className="ui-tab"
            disabled={tab.disabled}
            key={tab.value}
            value={tab.value}
          >
            {tab.label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {tabs.map((tab) => (
        <TabsPrimitive.Content key={tab.value} value={tab.value}>
          {tab.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}
