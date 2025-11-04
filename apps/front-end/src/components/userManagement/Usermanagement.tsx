import React, { useState, useCallback, useMemo, useEffect } from "react";
import {
  Chip,
  Switch,
  TextField,
  Select,
  MenuItem,
  Button,
  CircularProgress,
} from "@mui/material";
import { VikiTable } from "../common/Table";
import {
  User,
  CreateUserData,
  UpdateUserPayload,
} from "../../store/store.interface";
import AddUserBar from "../userManagement/addUserModal";
import { toast } from "react-toastify";

interface UserManagementProps {
  users?: User[];
  loading?: boolean;
  error?: string | null;
  onAddUser?: (user: CreateUserData) => Promise<void> | void;
  onViewDetails?: (userId: string) => void;
  onToggleStatus?: (userId: string, newStatus: boolean) => Promise<void> | void;
  onUpdateUser?: (payload: UpdateUserPayload) => Promise<void> | void;
  onFetchUsers?: () => void;
  tableKey?: number;
  roles?: { id: string; name: string }[];
}

const UserManagement: React.FC<UserManagementProps> = ({
  users = [],
  loading = false,
  error = null,
  onAddUser,
  onViewDetails,
  onToggleStatus,
  onUpdateUser,
  onFetchUsers,
  tableKey,
  roles = [
    { id: "Admin", name: "Admin" },
    { id: "Sales Personnel", name: "Sales Personnel" },
    { id: "Approver", name: "Approver" },
  ],
}) => {
  const [showAddBar, setShowAddBar] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [localUsers, setLocalUsers] = useState<User[]>(users);
  const [editedData, setEditedData] = useState<{ email: string; role: string; active?: boolean }>({ email: "", role: "", active: undefined });
  const [editErrors, setEditErrors] = useState<{email?: string}>({});

  // Replace your current useEffect with this:
useEffect(() => {
  // Only update localUsers when users prop changes, not during editing
  if (!editingUserId) {
    const sorted = [...users].sort((a, b) => {
      // Use modifiedAt first, fallback to createdAt
      const aTime = new Date(a.modifiedAt || a.createdAt).getTime();
      const bTime = new Date(b.modifiedAt || b.createdAt).getTime();
      return bTime - aTime; // latest first
    });
    setLocalUsers(sorted);
  }
}, [users, editingUserId]); // Add editingUserId as dependency


  /** Email validation helper */
  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  /** Handlers */
  const handleEdit = useCallback((user: User) => {
    setEditingUserId(user.id);
    setEditedData({ email: user.email, role: user.role || "", active: user.active });
    setEditErrors({});
  }, []);

  const handleCancel = useCallback(() => {
    setEditingUserId(null);
    setEditedData({ email: "", role: "" });
    setEditErrors({});
  }, []);

  const handleSave = useCallback(
    async (id: string) => {
      // Validate email format
      if (!validateEmail(editedData.email)) {
        setEditErrors({ email: "Invalid email format" });
        return;
      }

      // Check if email already exists (excluding current user)
      const emailExists = users.some(
        user => user.id !== id && user.email.toLowerCase() === editedData.email.toLowerCase()
      );

      if (emailExists) {
        setEditErrors({ email: "Email already exists" });
        return;
      }

      if (!onUpdateUser) return;
    
      try {
        await onUpdateUser({
          id,
          data: { email: editedData.email, role: editedData.role, active: editedData.active },
        });

        setLocalUsers((prev) => {
          const updatedUserIndex = prev.findIndex((u) => u.id === id);
          if (updatedUserIndex === -1) return prev;
          const updatedUser = { ...prev[updatedUserIndex], email: editedData.email, role: editedData.role };
          const newUsers = [...prev];
          newUsers.splice(updatedUserIndex, 1);
          newUsers.unshift(updatedUser);
          return newUsers;
        });

        toast.success("User updated successfully");
        setEditingUserId(null);
        setEditErrors({});
      } catch (err: any) {
        // Check backend message
        const message = err?.response?.data?.message || "Failed to update user";
        if (message.includes("Email already in use")) {
          setEditErrors({ email: "Email already exists" });
        } else {
          toast.error(message);
        }
        console.error(err);
      }
    },
    [editedData, onUpdateUser, users]
  );

  const handleToggleStatus = useCallback(
    async (userId: string, currentStatus: boolean) => {
      try {
        await onToggleStatus?.(userId, !currentStatus);
      } catch (err) {
        toast.error("Failed to update status");
        console.error(err);
      }
    },
    [onToggleStatus]
  );

  const columns = useMemo(
    () => [
      {
        key: "email",
        label: "Email ID",
        sortable: true,
        render: (value: any, row: User) =>
          editingUserId === row.id ? (
            <div>
              <TextField
                size="small"
                value={editedData.email}
                onChange={(e) => {
                  setEditedData((prev) => ({ ...prev, email: e.target.value }));
                  setEditErrors({}); // Clear error when user types
                }}
                error={!!editErrors.email}
                sx={{ 
                  '& .MuiInputBase-root': { 
                    height: '32px',
                    fontSize: '0.875rem'
                  } 
                }}
              />
              {editErrors.email && (
                <div className="text-red-500 text-xs mt-1">{editErrors.email}</div>
              )}
            </div>
          ) : (
            <div className="text-sm">{row.email}</div>
          ),
      },
      {
        key: "role",
        label: "Role",
        sortable: true,
        render: (value: any, row: User) =>
          editingUserId === row.id ? (
            <Select
              size="small"
              value={editedData.role}
              onChange={(e) =>
                setEditedData((prev) => ({ ...prev, role: e.target.value }))
              }
              sx={{ 
                '& .MuiSelect-select': { 
                  height: '32px',
                  paddingTop: '6px',
                  paddingBottom: '6px',
                  fontSize: '0.875rem'
                } 
              }}
            >
              {roles.map((r) => (
                <MenuItem key={r.id} value={r.id}>
                  {r.name}
                </MenuItem>
              ))}
            </Select>
          ) : (
            <div className="text-sm">{row.role || "-"}</div>
          ),
      },
      {
        key: "active",
        label: "Status",
        sortable: false,
        render: (value: any, row: User) => (
          <div className="flex items-center gap-2">
            {editingUserId === row.id ? (
              <>
                <Switch
                  checked={!!editedData.active}
                  onChange={() => setEditedData(prev => ({ ...prev, active: !prev.active }))}
                  color="primary"
                  size="small"
                />
                <Chip
                  label={editedData.active ? "Active" : "Inactive"}
                  sx={{
                    fontWeight: 500,
                    fontSize: "0.75rem",
                    borderRadius: "9999px",
                    border: "1px solid",
                    color: editedData.active ? "#09BA09" : "#D12222",
                    borderColor: editedData.active ? "#09BA09" : "#D12222",
                    height: "22px",
                    backgroundColor: editedData.active
                      ? "rgba(9, 186, 9, 0.1)"
                      : "rgba(209, 34, 34, 0.1)",
                  }}
                />
              </>
            ) : (
              <Chip
                label={row.active ? "Active" : "Inactive"}
                sx={{
                  fontWeight: 500,
                  fontSize: "0.75rem",
                  borderRadius: "9999px",
                  border: "1px solid",
                  color: row.active ? "#09BA09" : "#D12222",
                  borderColor: row.active ? "#09BA09" : "#D12222",
                  height: "22px",
                  backgroundColor: row.active
                    ? "rgba(9, 186, 9, 0.1)"
                    : "rgba(209, 34, 34, 0.1)",
                }}
              />
            )}
          </div>
        ),
      },
      {
        key: "action",
        label: "Action",
        sortable: false,
        render: (value: any, row: User) =>
          editingUserId === row.id ? (
            <div className="flex gap-2">
              <Button
                variant="contained"
                size="small"
                color="success"
                onClick={() => handleSave(row.id)}
                sx={{ 
                  minWidth: 'auto',
                  padding: '4px 8px',
                  fontSize: '0.75rem',
                  height: '28px'
                }}
              >
                Save
              </Button>
              <Button
                variant="outlined"
                size="small"
                onClick={handleCancel}
                color="inherit"
                sx={{ 
                  minWidth: 'auto',
                  padding: '4px 8px',
                  fontSize: '0.75rem',
                  height: '28px'
                }}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="text"
                size="small"
                color="warning"
                onClick={() => handleEdit(row)}
                sx={{ 
                  minWidth: 'auto',
                  padding: '4px 8px',
                  fontSize: '0.75rem',
                  height: '28px'
                }}
              >
                Edit
              </Button>
            </div>
          ),
      },
    ],
    [editingUserId, editedData, editErrors, handleEdit, handleSave, handleCancel, handleToggleStatus, roles]
  );

  // Create the Add User button for the table header
  const addUserButton = (
    <Button
      variant="contained"
      color="primary"
      size="small"
      onClick={() => setShowAddBar(true)}
      sx={{ height: '32px', fontSize: '0.75rem' }}
      disabled={showAddBar}
    >
      + Add User
    </Button>
  );

  return (
    <div className="p-4 bg-white rounded-2xl shadow">
      {showAddBar && (
        <AddUserBar
          onClose={() => setShowAddBar(false)}
          onSave={async (userOrUsers) => {
            if (!onAddUser) return;
            try {
              if (Array.isArray(userOrUsers)) {
                for (const u of userOrUsers) {
                  await onAddUser(u);
                }
              } else {
                await onAddUser(userOrUsers);
              }
              onFetchUsers?.();
            } catch (err) {
              toast.error("Failed to create users");
              console.error(err);
            } finally {
              setShowAddBar(false);
            }
          }}
        />
      )}

      {loading && (
        <div className="flex justify-center items-center py-10">
          <CircularProgress />
        </div>
      )}
      {error && <p className="text-red-500">{error}</p>}

      {!loading && !error && (
        <div className="bg-white rounded-xl">
          {users.length > 0 ? (
            <VikiTable
              key={tableKey}
              title="User List"
              columns={columns}
              data={localUsers}
              pageSize={10}
              striped
              hoverEffect
              actionButton={addUserButton}
              className="compact-table"
            />
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-gray-500">
              <p>No users available</p>
              <Button
                variant="outlined"
                onClick={() => setShowAddBar(true)}
                sx={{ mt: 2 }}
              >
                Add your first user
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default React.memo(UserManagement);