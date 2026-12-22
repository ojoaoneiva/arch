import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tooltip } from "./tooltip.js";

const triggerLabel = "More information";
const tooltipText = "Additional details";

const meta = {
  title: "Overlays/Tooltip",
  component: Tooltip,
  args: {
    content: tooltipText,
    children: <button type="button">{triggerLabel}</button>,
  },
} satisfies Meta<typeof Tooltip>;

export { meta as default };
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Hover: Story = { args: { open: true } };
export const Focus: Story = { args: { open: true } };
