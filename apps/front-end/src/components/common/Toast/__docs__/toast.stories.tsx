import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import Toast from "../Toast";

const meta: Meta<typeof Toast> = {
  title: "Components/Toast",
  component: Toast,
  tags: ["autodocs"],
  argTypes: {
    title: { control: "text" },
    body: { control: "text", required: true },
    size: { control: { type: "select" }, options: ["big", "small"] },
    variant: { control: { type: "select" }, options: ["error", "warning", "info", "success"] },
    onClose: { action: "closed" },
  },
};

export default meta;
type Story = StoryObj<typeof Toast>;

export const BigSuccess: Story = {
  args: {
    title: "Success!",
    body: "Your action was successful.",
    size: "big",
    variant: "success",
    onClose: () => {},
  },
};

export const SmallWarning: Story = {
  args: {
    title: "Warning",
    body: "This is a warning toast.",
    size: "small",
    variant: "warning",
    onClose: () => {},
  },
};

export const WithoutTitle: Story = {
  args: {
    body: "This toast has no title or close button.",
    size: "big",
    variant: "info",
    onClose: () => {},
  },
};

export const WithCloseButton: Story = {
  render: (args) => {
    const [show, setShow] = useState(true);
    return show ? (
      <Toast {...args} onClose={() => setShow(false)} />
    ) : (
      <button onClick={() => setShow(true)}>Show Toast Again</button>
    );
  },
  args: {
    title: "Dismiss me!",
    body: "You can close this toast.",
    size: "big",
    variant: "success",
  },
};
