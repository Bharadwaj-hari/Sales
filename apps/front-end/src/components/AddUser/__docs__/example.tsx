import React from "react";
import AddUser from "../Adduser";
import { useNavigate } from "react-router-dom";

const Example = () => {
  const navigate = useNavigate();
  const roles = [
    { id: "1", name: "Admin" },
    { id: "2", name: "Editor" },
    { id: "3", name: "Viewer" }
  ];

  const handleAddUser = async (formData: {
    firstName: string;
    lastName: string;
    email: string;
    roleId: string;
  }) => {
    console.log("Form submitted:", formData);
  };

  return (
    <AddUser 
      roles={roles}
      onAddUser={handleAddUser}
    //   onCancel={() => navigate("/users")}
    />
  );
};

export default Example;