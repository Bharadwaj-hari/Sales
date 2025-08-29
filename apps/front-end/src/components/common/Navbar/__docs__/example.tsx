import React from "react";
import Navbar from "../navbar";

const Example = () => {
  return (
    <Navbar
      userImageSrc="https://i.pravatar.cc/300"
      userName="John Doe"
      iconButtons={[
        <button
          key="notifications"
          onClick={() => console.log("Notifications clicked")}
          className="text-disabled-text hover:text-primary transition"
        >
          <img src="/Bell.svg" className="text-xl" />

        </button>,
        <button
          key="settings"
          onClick={() => console.log("Settings clicked")}
          className="text-disabled-text hover:text-primary transition"
        >
          <img src="/GearSix.svg" className="text-xl" />
        </button>,
      ]}
      dropdownOptions={[
        { label: "View Profile", onClick: () => console.log("Profile") },
        { label: "Settings", onClick: () => console.log("Settings") },
        { label: "Logout", onClick: () => console.log("Logout") },
      ]}
    />
  );
};

export default Example;
