import { useEffect, useState } from "react";
import { User, CreateUserData } from '../store/store.interface';
import UserManagement from "../components/userManagement/Usermanagement";
import AddUserModal from "../components/userManagement/addUserModal";
import { useUsers, useUserActions } from "../store/user.store";
import { toast } from "react-toastify";

const UserManagementPage = () => {
  const users = useUsers();
  const { getAllUsers, registerUser, updateUser  } = useUserActions();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addUserModal, setAddUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [tableKey, setTableKey] = useState(0);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        await getAllUsers();
      } catch (err: any) {
        setError(err.message || "Failed to fetch users");
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [getAllUsers]);

const handleToggleStatus = async (id: string, newStatus: boolean) => {
  try {
    await updateUser(id, { active: newStatus });  // ✅ no error
   // toast.success(`User status updated to ${newStatus ? "Active" : "Inactive"}`);
    await getAllUsers();
  } catch (err) {
    console.error("Failed to update status", err);
    toast.error("Failed to update status");
  }
};



const handleAddUser = async (data: CreateUserData) => {
  try {
    console.log("Adding user (raw):", data);

    // ✅ Transform payload for backend
    const payload = {
      ...data,
      role: data.roleId || data.roleName, // backend only needs one field
    };
    delete (payload as any).roleId;
    delete (payload as any).roleName;

    console.log("Payload sent to backend:", payload);

    await registerUser(payload);
    await getAllUsers();
   // toast.success("User created successfully");
  } catch (err) {
    console.error(err);
    toast.error("Failed to create user");
  } finally {
    setSelectedUser(null);
    setTableKey(prev => prev + 1);
    setAddUserModal(false);
  }
};


  const openAddModal = () => {
    setSelectedUser(null);
    setAddUserModal(true);
  };

  const openEditModal = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      setSelectedUser(user);
      setAddUserModal(true);
    }
  };


  return (
    <div>
      <UserManagement
        users={users}
        loading={loading}
        error={error}
        onFetchUsers={getAllUsers}
        onAddUser={handleAddUser}
        onViewDetails={openEditModal}
        onToggleStatus={handleToggleStatus}
         onUpdateUser={({ id, data }) => updateUser(id, data)}  
        tableKey={tableKey}
      />
      {addUserModal && (
        <AddUserModal
          onClose={() => {
            setSelectedUser(null);
            setAddUserModal(false);
          }}
          onSave={handleAddUser}
          initialData={
            selectedUser
              ? {
                  email: selectedUser.email,
                  roleId: selectedUser.role.id,
                  roleName: selectedUser.role.name,
                  createdBy: selectedUser.createdBy,
                  active: selectedUser.active,
                }
              : undefined
          }
          isEdit={!!selectedUser}
        />
      )}
    </div>
  );
};

export default UserManagementPage;
