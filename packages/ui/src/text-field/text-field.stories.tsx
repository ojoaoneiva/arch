import type { Meta, StoryObj } from "@storybook/react-vite";
import { TextField } from "./text-field.js";

const meta = {
  title: "Controls/TextField",
  component: TextField,
  args: { label: "Length", defaultValue: "1200", unit: "mm" },
} satisfies Meta<typeof TextField>;

export { meta as default };
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Hover: Story = {
  render: (args) => (
    <div className="ui-story-state ui-story-state--hover">
      <TextField {...args} />
    </div>
  ),
};
export const Focus: Story = {
  render: (args) => (
    <div className="ui-story-state ui-story-state--focus">
      <TextField {...args} />
    </div>
  ),
};
export const Disabled: Story = { args: { disabled: true } };
export const Error: Story = { args: { error: "Enter a valid length." } };
