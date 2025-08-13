import React from 'react';
import { Meta, StoryObj } from '@storybook/react';
import UserManagement from '../userManagement';

const mockUsers = [
  {
    id: "1",
    firstName: "John",
    lastName: "Doe",
    role: { name: "Admin" },
    email: "john.doe@example.com",
    active: true
  }
];

const meta: Meta<typeof UserManagement> = {
  title: 'Components/UserManagement',
  component: UserManagement,
};

export default meta;

type Story = StoryObj<typeof UserManagement>;

export const Default: Story = {
  args: {
    users: mockUsers,
    loading: false,
    error: null
  }
};

export const Loading: Story = {
  args: {
    users: [],
    loading: true,
    error: null
  }
};