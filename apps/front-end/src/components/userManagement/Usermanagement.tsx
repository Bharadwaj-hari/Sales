import React from "react";
import { Chip, Switch } from '@mui/material';
import { VikiTable } from "../common/Table";
import { User } from '../../store/store.interface'


interface UserManagementProps {
  users?: User[];
  loading?: boolean;
  error?: string | null;
  onAddUser?: () => void;
  onViewDetails?: (userId: string) => void;
  onToggleStatus?: (userId: string, newStatus: boolean) => void;
  onFetchUsers?: () => void;
  tableKey?: number; 
}

const UserManagement: React.FC<UserManagementProps> = ({
  users = [],
  loading = false,
  error = null,
  onAddUser,
  onViewDetails,
  onToggleStatus,
  onFetchUsers,
  tableKey
}) => {

  // React.useEffect(() => {
  //   onFetchUsers?.();
  // }, [onFetchUsers]);


  const columns = [
    {
      key: "status",
      label: "Status",
      sortable: false,
      render: (value: any, row: User) => (
        <div className="flex items-center justify-center gap-2">
          <Switch
            checked={row.active}
            onChange={() => onToggleStatus?.(row.id, !row.active)}
            color="primary"
          />
          <Chip
            label={row.active ? "Active" : "Inactive"}
            sx={{
              fontWeight: 500,
              fontSize: '0.700rem',
              px: 0,
              py: 0.1,
              borderRadius: '9999px',
              border: '1px solid',
              color: row.active ? '#09BA09' : '#D12222',
              borderColor: row.active ? '#09BA09' : '#D12222',
              height: '25px',
              backgroundColor: row.active ? 'rgba(9, 186, 9, 0.1)' : 'rgba(209, 34, 34, 0.1)',
            }}
          />
        </div>
      )
    },
    {
      key: "firstName",
      label: 'Name',
      sortable: true,
      render: (value: any, row: User) => (
        <span className="font-medium font-poppins">
          {row.firstName} {row.lastName || ""}
        </span>
      )
    },
    {
      key: "role",
      label: 'Role',
      sortable: true,
      render: (value: any, row: User) => row.role?.name
    },
    {
      key: "email",
      label: 'Email ID',
      sortable: true
    },
    {
      key: "action",
      label: "Action",
      sortable: false,
      render: (value: any, row: User) => (
        <div className="text-center">
          <button
            onClick={() => onViewDetails?.(row.id)}
            className="text-[#1782F9] hover:underline cursor-pointer bg-transparent border-none"
          >
            View
          </button>
        </div>
      )
    }
  ];

  return (
    <div className=" p-[10px] bg-white rounded-[17px]">
      <div className="flex justify-end items-center mb-[20px] px-[10px]">
        <button
          onClick={onAddUser}
          className="px-[16px] py-[8px] bg-[#0973BA] text-white rounded-[8.13px] cursor-pointer text-[14px] hover:bg-[#0869a8]"
          disabled={!onAddUser}
        >
          + Add User
        </button>
      </div>

      {loading && <p className="text-[#666]">Loading users...</p>}
      {error && <p className="text-[#f44336]">{error}</p>}

      <div className="bg-white rounded-[17px]">
        {users.length > 0 ? (
          <VikiTable
            key={tableKey}
            title="User List"
            columns={columns}
            data={users}
            pageSize={10}
            striped
            hoverEffect
          />
        ) : (
          <p>No users available</p>
        )}
      </div>
    </div>
  );
};

export default UserManagement;