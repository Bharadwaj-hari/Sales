import { useEffect, useState } from "react";
import { User, CreateUserData } from '../store/store.interface';
import UserManagement from "../components/userManagement/Usermanagement";
import AddUserModal from "../components/userManagement/addUserModal";

const generateDummyUser = (id: number): User => ({
  id: `user-${id}`,
  email: `user${id}@example.in`,
  firstName: ['Rahul', 'Priya', 'Amit', 'Neha', 'Arjun', 'Sneha'][id % 6],
  lastName: ['Kumar', 'Sharma', 'Verma', 'Patel', 'Reddy', 'Gupta'][id % 6],
  active: Math.random() > 0.5,
  lastLoggedIn: new Date(),
  createdAt: new Date(),
  createdBy: "system",
  modifiedAt: new Date(),
  modifiedBy: "system",
  role: {
    id: ['admin', 'manager', 'staff'][id % 3],
    name: ['Admin', 'Manager', 'Staff'][id % 3],
  },
});

const UserManagementPage = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addUserModal, setAddUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [tableKey, setTableKey] = useState(0);

  const getAllUsers = () => {
    setLoading(true);
    setTimeout(() => {
      const dummy = Array.from({ length: 10 }, (_, i) => generateDummyUser(i + 1));
      setUsers(dummy);
      setLoading(false);
    }, 500);
  };

  useEffect(() => {
    getAllUsers();
  }, []);

  const handleToggleStatus = (id: string, newStatus: boolean) => {
    const updated = users.map(user =>
      user.id === id ? { ...user, active: newStatus, modifiedAt: new Date() } : user
    );
    setUsers(updated);
  };

  const handleAddUser = (data: CreateUserData) => {
    const isEdit = !!selectedUser;
    if (isEdit) {
      setUsers(prev =>
        prev.map(u => u.id === selectedUser!.id
          ? { ...u, ...data, role: { id: data.roleId, name: data.roleName }, modifiedAt: new Date() }
          : u
        )
      );
    } else {
      const newUser: User = {
        ...data,
        id: `user-${Date.now()}`,
        lastLoggedIn: new Date(),
        createdAt: new Date(),
        modifiedAt: new Date(),
        modifiedBy: "system",
        createdBy: "system",
        role: {
          id: data.roleId,
          name: data.roleName,
        },
      };
      setUsers(prev => [...prev, newUser]);
    }

    setSelectedUser(null);
    setTableKey(prev => prev + 1);
    setAddUserModal(false);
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
        onAddUser={openAddModal}
        onViewDetails={openEditModal}
        onToggleStatus={handleToggleStatus}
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
                  firstName: selectedUser.firstName,
                  lastName: selectedUser.lastName,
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
