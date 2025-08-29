import { Meta, StoryObj } from "@storybook/react";
import Navbar from "../navbar";

const meta: Meta<typeof Navbar> = {
  title: "Components/Navbar",
  component: Navbar,
  tags: ["autodocs"],
};

export default meta;

type Story = StoryObj<typeof Navbar>;

export const Default: Story = {
  args: {
    logoSrc: "/logo.svg",
    userImageSrc: "/avatar.jpg",
    userName: "John Doe hi",
    iconButtons: [
      <button
        key="settings"
        onClick={() => console.log("Settings clicked")}
        className="text-disabled-text hover:text-primary transition"
      >
        <img src="/GearSix.svg" className="text-xl" />
      </button>,
      <button
        key="notifications"
        onClick={() => console.log("Notification clicked")}
        className="text-disabled-text hover:text-primary transition"
      >
        <img src="/Bell.svg" className="text-xl" />
      </button>,
    ],
    dropdownOptions: [
      {
        label: "View Profile",
        onClick: () => console.log("View Profile clicked"),
      },
      {
        label: "Settings",
        onClick: () => console.log("Settings clicked"),
      },
      {
        label: "Logout",
        onClick: () => console.log("Logout clicked"),
      },
    ],
  },
};
