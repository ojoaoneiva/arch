import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "./button.js";

const buttonText = "Continue";

const meta = {
  title: "Controls/Button",
  component: Button,
  args: { children: buttonText },
} satisfies Meta<typeof Button>;

export { meta as default };
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Secondary: Story = { args: { variant: "secondary" } };
export const Hover: Story = {
  render: (args) => (
    <div className="ui-story-state ui-story-state--hover">
      <Button {...args} />
    </div>
  ),
};
export const Focus: Story = {
  render: (args) => (
    <div className="ui-story-state ui-story-state--focus">
      <Button {...args} />
    </div>
  ),
};
export const Active: Story = {
  render: (args) => (
    <div className="ui-story-state ui-story-state--active">
      <Button {...args} />
    </div>
  ),
};
export const Disabled: Story = { args: { disabled: true } };
