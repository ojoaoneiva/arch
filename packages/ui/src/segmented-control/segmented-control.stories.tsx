import type { Meta, StoryObj } from "@storybook/react-vite";
import { SegmentedControl } from "./segmented-control.js";

const options = [
  { value: "plan", label: "Plan" },
  { value: "3d", label: "3D" },
];

const meta = {
  title: "Controls/SegmentedControl",
  component: SegmentedControl,
  args: { label: "View", options, value: "plan", onValueChange: () => undefined },
} satisfies Meta<typeof SegmentedControl>;

export { meta as default };
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Hover: Story = {
  render: (args) => (
    <div className="ui-story-state ui-story-state--hover">
      <SegmentedControl {...args} />
    </div>
  ),
};
export const Focus: Story = {
  render: (args) => (
    <div className="ui-story-state ui-story-state--focus">
      <SegmentedControl {...args} />
    </div>
  ),
};
export const Active: Story = { args: { value: "3d" } };
export const Disabled: Story = { args: { disabled: true } };
