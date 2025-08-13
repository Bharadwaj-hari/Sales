import React from "react";
import ViewDetails from "../Viewdetails";
import { useNavigate } from "react-router-dom";

const Example = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(false);
  
  // Mock data
  const userData = {
    firstName: "John",
    lastName: "Doe",
    email: "john.doe@example.com",
    roleId: "2",
    active: true,
  };

  const roles = [
    { id: "1", name: "Admin" },
    { id: "2", name: "Editor" },
    { id: "3", name: "Viewer" }
  ];

  const handleUpdate = async (updatedData: typeof userData) => {
    setLoading(true);
    console.log("Updating user:", updatedData);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setLoading(false);
    navigate("/users");
  };

  const handleStatusChange = (active: boolean) => {
    console.log(`User ${active ? "activated" : "deactivated"}`);
  };

  return (
    <ViewDetails
      userData={userData}
      roles={roles}
      loading={loading}
      onUpdate={handleUpdate}
      onCancel={() => navigate("/users")}
      onStatusChange={handleStatusChange}
    />
  );
};

export default Example;