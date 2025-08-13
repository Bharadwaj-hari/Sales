import React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import Tooltip from "../Tooltip";

const meta: Meta<typeof Tooltip> = {
  title: "Components/Tooltip",
  component: Tooltip,
  tags: ["autodocs"],
  argTypes: {
    title: { control: "text" },
    content: { control: "text" },
    children: { control: false },
  },
};
export default meta;

type Story = StoryObj<typeof Tooltip>;

export const Top: Story = {
  args: {
    title: "Top Tooltip",
    content: "Tooltip appears when you hover over the element.",
    children: (
      <button className="px-4 py-2 bg-blue-600 text-white rounded">
        H
      </button>
    ),
  },
};
