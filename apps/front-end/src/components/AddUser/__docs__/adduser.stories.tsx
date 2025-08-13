import React from "react";
import { Meta, StoryObj } from "@storybook/react";
import AddUser from "../Adduser";

const meta: Meta<typeof AddUser> = {
  title: "Components/User Management Components/AddUser",
  component: AddUser,
  decorators: [
    (Story) => (
      <div className="p-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
};

export default meta;
type Story = StoryObj<typeof AddUser>;

export const Default: Story = {
  args: {
    roles: [
      { id: "1", name: "Admin" },
      { id: "2", name: "Editor" },
      { id: "3", name: "Viewer" }
    ],
    loading: false,
    error: null,
  },
};

export const ErrorState: Story = {
  args: {
    ...Default.args,
    error: "Failed to create user. Please try again.",
  },
};