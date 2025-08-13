import type { Meta, StoryObj } from '@storybook/react';
import { VikiTable } from '../Table';
import { TableColumn } from '../table.interface';

const meta: Meta<typeof VikiTable> = {
  title: 'Components/VikiTable',
  component: VikiTable,
  tags: ['autodocs'],
  argTypes: {
    pageSize: {
      control: { type: 'number', min: 1 },
    },
    striped: {
      control: 'boolean',
    },
    hoverEffect: {
      control: 'boolean',
    },
    title: {
      control: 'text',
    },
  },
};

export default meta;

type Story = StoryObj<typeof VikiTable>;

const sampleData = [
  { id: 1, name: 'Lena Rivers', email: 'lena@example.com', status: 'Active', lastLogin: '2023-10-15' },
  { id: 2, name: 'Marcus Chen', email: 'marcus@example.com', status: 'Inactive', lastLogin: '2023-09-28' },
  { id: 3, name: 'Olivia Santoro', email: 'olivia@example.com', status: 'Active', lastLogin: '2023-10-20' },
  { id: 4, name: 'Jamie Zhang', email: 'jamie@example.com', status: 'Pending', lastLogin: '2023-10-01' },
  { id: 5, name: 'Nia Johnson', email: 'nia@example.com', status: 'Active', lastLogin: '2023-10-18' },
];

const columns:TableColumn[] = [
  { key: 'id', label: 'ID', sortable: true },
  { key: 'name', label: 'Name', sortable: true },
  { key: 'email', label: 'Email', sortable: true },
  { key: 'status', label: 'Status', sortable: true },
  { key: 'lastLogin', label: 'Last Login', sortable: true },
];

export const Default: Story = {
  args: {
    title: 'User Table',
    data: sampleData,
    columns,
    pageSize: 5,
  },
};

export const StripedRows: Story = {
  args: {
    title: 'Striped Table',
    data: sampleData,
    columns,
    pageSize: 5,
    striped: true,
  },
};

export const WithHoverEffects: Story = {
  args: {
    title: 'Hoverable Table',
    data: sampleData,
    columns,
    pageSize: 5,
    hoverEffect: true,
  },
};

export const SmallPageSize: Story = {
  args: {
    title: 'Compact Table',
    data: sampleData,
    columns,
    pageSize: 2,
  },
};

export const EmptyState: Story = {
  args: {
    title: 'No Data Available',
    data: [],
    columns,
    pageSize: 5,
  },
};

export const CustomStyled: Story = {
  args: {
    title: 'Styled Table',
    data: sampleData,
    columns,
    pageSize: 5,
    striped: true,
    hoverEffect: true,
    className: "border-2 border-blue-200 rounded-lg shadow-lg",
  },
};

export const WithCustomRender: Story = {
  args: {
    title: 'Status Highlight',
    data: sampleData,
    pageSize: 5,
    columns: [
      { key: 'name', label: 'Name', sortable: true },
      { key: 'email', label: 'Email', sortable: true },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        render: (value: string) => (
          <span className={`px-2 py-1 rounded text-white text-xs font-medium ${
            value === 'Active' ? 'bg-green-500' : value === 'Inactive' ? 'bg-red-500' : 'bg-yellow-500'
          }`}>
            {value}
          </span>
        ),
      },
      { key: 'lastLogin', label: 'Last Login', sortable: true },
    ],
  },
};