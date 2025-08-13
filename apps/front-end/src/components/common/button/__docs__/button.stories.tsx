import type { Meta, StoryObj } from "@storybook/react";
// Ensure this is the correct import for your Button component

import Example from "./example";
import { FaPlus } from "react-icons/fa";

const meta: Meta<typeof Example> = {
  title: "Components/Button", // More specific title for better organization in Storybook
  component: Example,  // Correct reference to the Example component that uses Button
};

export default meta;

type Story = StoryObj<typeof Example>;

// Primary button story
export const Primary: Story = {
  args: {
    text: "Button",
    variant: "primary",
    disabled: false,
    size: "medium",
    onClick: () => console.log("Button"),
  },
};

export const Secondary: Story = {
  args: {
    text: "Button",
    variant: "secondary",
    disabled: false,
    size: "medium",
    onClick: () => console.log("Button"),
  },
};

// export const Tertiary: Story = {
//   args: {
//     text: "Tertiary",
//     variant: "tertiary",
//     size: "medium",
//     onClick: () => console.log("Tertiary"),
//   },
// };

export const WithIcon: Story = {
  args: {
    text: "Label",
    variant: "primary",
    icon: <FaPlus />,
    iconPosition: "left",
    size: "medium"
  },
};

export const Loading: Story = {
  args: {
    text: "Label",
    variant: "primary",
    loading: true,
  },
};

export const FullWidth: Story = {
  args: {
    text: "Full Width",
    variant: "primary",
    fullWidth: true,
  },
};
