import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tabs } from "./tabs.js";

const planViewText = "Plan view";
const threeDimensionalViewText = "Three-dimensional view";
const tabs = [
  { value: "plan", label: "Plan", content: <span>{planViewText}</span> },
  { value: "3d", label: "3D", content: <span>{threeDimensionalViewText}</span> },
  { value: "sheet", label: "Sheet", disabled: true },
];

const meta = {
  title: "Navigation/Tabs",
  component: Tabs,
  args: { label: "Views", tabs, value: "plan", onValueChange: () => undefined },
} satisfies Meta<typeof Tabs>;

export { meta as default };
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Hover: Story = {
  render: (args) => (
    <div className="ui-story-state ui-story-state--hover">
      <Tabs {...args} />
    </div>
  ),
};
export const Focus: Story = {
  render: (args) => (
    <div className="ui-story-state ui-story-state--focus">
      <Tabs {...args} />
    </div>
  ),
};
export const Active: Story = { args: { value: "3d" } };
export const Disabled: Story = {};
