import React from "react";
import { Meta, StoryObj } from "@storybook/react";
import ViewDetails from "../Viewdetails";
import { MemoryRouter } from "react-router-dom";

const meta: Meta<typeof ViewDetails> = {
  title: "Components/User Management Components/ViewDetails",
  component: ViewDetails,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  parameters: {
    layout: "centered",
  },
};

export default meta;
type Story = StoryObj<typeof ViewDetails>;

const mockUser = {
  firstName: "John",
  lastName: "Doe",
  email: "john.doe@example.com",
  roleId: "2",
  active: true,
};

const mockRoles = [
  { id: "1", name: "Admin" },
  { id: "2", name: "Editor" },
  { id: "3", name: "Viewer" }
];

export const Default: Story = {
  args: {
    userData: mockUser,
    roles: mockRoles,
  },
};

export const LoadingState: Story = {
  args: {
    ...Default.args,
    loading: true,
  },
};

export const InactiveUser: Story = {
  args: {
    userData: { ...mockUser, active: false },
    roles: mockRoles,
  },
};

export const WithError: Story = {
  args: {
    ...Default.args,
    error: "Failed to load user data",
  },
};