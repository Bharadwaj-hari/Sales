import React from "react";
import { useNavigate } from "react-router-dom";

interface Role {
  id: string;
  name: string;
}

interface AddUserProps {
  roles?: Role[];
  loading?: boolean;
  error?: string | null;
  onAddUser?: (formData: {
    firstName: string;
    lastName: string;
    email: string;
    roleId: string;
  }) => void;
  onCancel?: () => void;
}

const AddUser: React.FC<AddUserProps> = ({
  roles = [],
  loading = false,
  error = null,
  onAddUser,
  onCancel,
}) => {
  const [formData, setFormData] = React.useState({
    firstName: "",
    lastName: "",
    email: "",
    roleId: "",
  });
  const [errors, setErrors] = React.useState({
    firstName: false,
    email: false,
    roleId: false,
  });

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-sm">
      <h2 className="font-poppins font-semibold text-xl text-gray-800 mb-6">
        Add New User
      </h2>
      
      {error && (
        <div className="text-red-500 mb-4 font-poppins text-sm p-2 bg-red-50 rounded border border-red-100">
          {error}
        </div>
      )}
      
      <form className="space-y-6" onSubmit={e => {
        e.preventDefault();
        onAddUser
      }}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="font-poppins font-medium text-sm text-gray-700 block">
              First Name<span className="text-red-500 ml-1">*</span>
            </label>
            <input
              name="firstName"
              value={formData.firstName}
              className={`w-full px-4 py-2 border rounded-lg font-poppins text-sm ${
                errors.firstName 
                  ? 'border-red-500 focus:border-red-500' 
                  : 'border-gray-300 focus:border-blue-500'
              } focus:outline-none focus:ring-1 focus:ring-blue-200`}
              placeholder="Enter First Name"
            />
            {errors.firstName && (
              <div className="text-red-500 text-xs font-poppins">
                This field is required
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="font-poppins font-medium text-sm text-gray-700 block">
              Last Name
            </label>
            <input
              name="lastName"
              value={formData.lastName}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg font-poppins text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-200"
              placeholder="Enter Last Name"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="font-poppins font-medium text-sm text-gray-700 block">
              Role<span className="text-red-500 ml-1">*</span>
            </label>
            <div className="relative">
              <select
                name="roleId"
                value={formData.roleId}
                className={`w-full px-4 py-2 border rounded-lg font-poppins text-sm appearance-none ${
                  errors.roleId 
                    ? 'border-red-500 focus:border-red-500' 
                    : 'border-gray-300 focus:border-blue-500'
                } focus:outline-none focus:ring-1 focus:ring-blue-200 pr-10`}
              >
                <option value="">Select Role</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
            {errors.roleId && (
              <div className="text-red-500 text-xs font-poppins">
                This field is required
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="font-poppins font-medium text-sm text-gray-700 block">
              Email<span className="text-red-500 ml-1">*</span>
            </label>
            <input
              name="email"
              type="email"
              value={formData.email}
              className={`w-full px-4 py-2 border rounded-lg font-poppins text-sm ${
                errors.email 
                  ? 'border-red-500 focus:border-red-500' 
                  : 'border-gray-300 focus:border-blue-500'
              } focus:outline-none focus:ring-1 focus:ring-blue-200`}
              placeholder="Enter Email"
            />
            {errors.email && (
              <div className="text-red-500 text-xs font-poppins">
                This field is required
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-end gap-4 pt-6">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-3 bg-gray-500 text-white font-poppins font-medium rounded-lg hover:bg-gray-600 transition-colors w-full sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-[#0973BA] text-white font-poppins font-medium rounded-lg hover:bg-[#0869a8] disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors w-full sm:w-auto"
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Saving...
              </span>
            ) : (
              "Save"
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddUser;