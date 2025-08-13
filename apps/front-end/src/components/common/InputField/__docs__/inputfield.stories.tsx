import React, { useState } from "react";
import { Meta, StoryObj } from "@storybook/react";
import InputField, { InputFieldProps } from "../InputField";

const meta: Meta<InputFieldProps> = {
  title: "Components/InputField",
  component: InputField,
  tags: ["autodocs"],
  argTypes: {
    label: { control: "text" },
    required: { control: "boolean" },
    value: { control: "text" },
    placeholder: { control: "text" },
    type: { control: "text" },
    disabled: { control: "boolean" },
  },
};

export default meta;

type Story = StoryObj<InputFieldProps>;

export const Default: Story = {
  args: {
    label: "Email",
    required: false,
    value: "",
    placeholder: "Enter your email",
    type: "email",
  },
  render: (args) => {
    const [value, setValue] = useState("");
    return (
      <InputField
        {...args}
        value={value}
        onChange={e => setValue(e.target.value)}
      />
    );
  },
};

export const Required: Story = {
  args: {
    label: "Username",
    required: true,
    value: "",
    placeholder: "Enter your username",
  },
  render: (args) => {
    const [value, setValue] = useState("");
    return (
      <InputField
        {...args}
        value={value}
        onChange={e => setValue(e.target.value)}
      />
    );
  },
};
