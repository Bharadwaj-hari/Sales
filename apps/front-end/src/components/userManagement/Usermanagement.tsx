import React, { useState, useCallback, useMemo } from "react";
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
    { id: "admin", name: "Admin" },
    { id: "manager", name: "Manager" },
    { id: "staff", name: "Staff" },
  ],
}) => {
  const [showAddBar, setShowAddBar] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editedData, setEditedData] = useState<{ email: string; role: string }>(
    { email: "", role: "" }
  );

  /** Handlers */
  const handleEdit = useCallback((user: User) => {
    setEditingUserId(user.id);
    setEditedData({ email: user.email, role: user.role || "" });
  }, []);

  const handleCancel = useCallback(() => {
    setEditingUserId(null);
    setEditedData({ email: "", role: "" });
  }, []);

  const handleSave = useCallback(
    async (id: string) => {
      if (!onUpdateUser) return;
      try {
        await onUpdateUser({
          id,
          data: { email: editedData.email, role: editedData.role },
        });
        toast.success("User updated successfully");
        onFetchUsers?.();
      } catch (err) {
        toast.error("Failed to update user");
        console.error(err);
      } finally {
        setEditingUserId(null);
      }
    },
    [editedData, onUpdateUser, onFetchUsers]
  );

  const handleToggleStatus = useCallback(
    async (userId: string, currentStatus: boolean) => {
      try {
        await onToggleStatus?.(userId, !currentStatus);
        toast.success("User status updated");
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
            <TextField
              size="small"
              value={editedData.email}
              onChange={(e) =>
                setEditedData((prev) => ({ ...prev, email: e.target.value }))
              }
            />
          ) : (
            row.email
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
            >
              {roles.map((r) => (
                <MenuItem key={r.id} value={r.id}>
                  {r.name}
                </MenuItem>
              ))}
            </Select>
          ) : (
            row.role || "-"
          ),
      },
      {
        key: "active",
        label: "Status",
        sortable: false,
        render: (value: any, row: User) => (
          <div className="flex items-center justify-center gap-2">
            <Switch
              checked={!!row.active}
              onChange={() => handleToggleStatus(row.id, row.active)}
              color="primary"
            />
            <Chip
              label={row.active ? "Active" : "Inactive"}
              sx={{
                fontWeight: 500,
                fontSize: "0.75rem",
                borderRadius: "9999px",
                border: "1px solid",
                color: row.active ? "#09BA09" : "#D12222",
                borderColor: row.active ? "#09BA09" : "#D12222",
                height: "25px",
                backgroundColor: row.active
                  ? "rgba(9, 186, 9, 0.1)"
                  : "rgba(209, 34, 34, 0.1)",
              }}
            />
          </div>
        ),
      },
      {
        key: "action",
        label: "Action",
        sortable: false,
        render: (value: any, row: User) =>
          editingUserId === row.id ? (
            <div className="flex gap-2 justify-center">
              <Button
                variant="contained"
                size="small"
                color="success"
                onClick={() => handleSave(row.id)}
              >
                Save
              </Button>
              <Button
                variant="outlined"
                size="small"
                onClick={handleCancel}
                color="inherit"
              >
                Cancel
              </Button>
            </div>
          ) : (
            <div className="flex gap-2 justify-center">
              <Button
                variant="text"
                size="small"
                color="warning"
                onClick={() => handleEdit(row)}
              >
                Edit
              </Button>
            </div>
          ),
      },
    ],
    [editingUserId, editedData, handleEdit, handleSave, handleCancel, handleToggleStatus, roles]
  );

  // Create the Add User button for the table header
  const addUserButton = (
    <Button
      variant="contained"
      color="primary"
      size="small"
      onClick={() => setShowAddBar(true)}
      sx={{ height: '28px', fontSize: '0.75rem' }}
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
            try {
              if (Array.isArray(userOrUsers)) {
                for (const u of userOrUsers) {
                  await onAddUser?.(u);
                }
                toast.success(`${userOrUsers.length} users created successfully`);
              } else {
                await onAddUser?.(userOrUsers);
                toast.success("User created successfully");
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
              data={users}
              pageSize={10}
              striped
              hoverEffect
              actionButton={addUserButton} // Pass the button as actionButton prop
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