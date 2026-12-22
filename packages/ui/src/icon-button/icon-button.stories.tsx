import type { Meta, StoryObj } from "@storybook/react-vite";
import { IconButton } from "./icon-button.js";

const label = "Add item";
const icon = (
  <svg aria-hidden="true" viewBox="0 0 16 16">
    <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

const meta = {
  title: "Controls/IconButton",
  component: IconButton,
  args: { label, icon },
} satisfies Meta<typeof IconButton>;

export { meta as default };
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Hover: Story = {
  render: (args) => (
    <div className="ui-story-state ui-story-state--hover">
      <IconButton {...args} />
    </div>
  ),
};
export const Focus: Story = {
  render: (args) => (
    <div className="ui-story-state ui-story-state--focus">
      <IconButton {...args} />
    </div>
  ),
};
export const Active: Story = { args: { active: true } };
export const Disabled: Story = { args: { disabled: true } };
