import React from 'react';
import { Meta, StoryObj } from '@storybook/react';
import UserManagement from '../userManagement';

const meta: Meta<typeof UserManagement> = {
  title: 'Components/User Management Components/UserManagement',
  component: UserManagement,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof UserManagement>;

// Mock data
const mockUsers = [
  {
    id: "1",
    firstName: "John",
    lastName: "Doe",
    role: { name: "Admin" },
    email: "john.doe@example.com",
    active: true
  },
  {
    id: "2",
    firstName: "Jane",
    lastName: "Smith",
    role: { name: "Editor" },
    email: "jane.smith@example.com",
    active: false
  }
];

// Mock store provider
const MockStore = ({ children }: { children: React.ReactNode }) => (
  <div className="p-4 w-full max-w-6xl">
    {children}
  </div>
);

export const Default: Story = {
  decorators: [
    (Story) => (
      <MockStore>
        <Story />
      </MockStore>
    )
  ],
  args: {
    users: mockUsers,
    loading: false,
    error: null
  }
};