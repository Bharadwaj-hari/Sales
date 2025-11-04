import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { validateForm } from "../../util/validation.helper";
import { CreateUserData } from "../../store/store.interface";
import MultiSelectDropdown, { MultiSelectOption } from "../../components/common/Select/Select";
import { Tooltip } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useUserActions ,useUsers} from "store/user.store";

interface AddUserBarProps {
  onClose: () => void;
  onSave?: (user: CreateUserData | CreateUserData[]) => void; // allow bulk
  initialData?: CreateUserData;
  isEdit?: boolean;
}

const AddUserBar: React.FC<AddUserBarProps> = ({ onClose, onSave, initialData, isEdit }) => {
  const [emails, setEmails] = useState<string>(""); // bulk emails input
  const [role, setRole] = useState<{ role: string; roleName: string }>({ role: "", roleName: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const {  getAllUsers } = useUserActions();
  const users = useUsers();
const [existingEmails, setExistingEmails] = useState<string[]>([]);

useEffect(() => {
  getAllUsers(); // just populates the store
}, []);

useEffect(() => {
  if (users.length > 0) {
    console.log("Users from store:", users);
    setExistingEmails(users.map((u: any) => u.email?.toLowerCase()));
  }
}, [users]);

  useEffect(() => {
    if (initialData) {
      setEmails(initialData.email);
      setRole({ role: initialData.roleId, roleName: initialData.roleName });
    }
  }, [initialData]);

  const roleOptions: MultiSelectOption<string>[] = [
    { label: "Admin", value: "Admin" },
    { label: "Sales Personnel", value: "Sales Personnel" },
    { label: "Approver", value: "Approver" },
  ];



  const handleRoleChange = (selected: MultiSelectOption<string>[]) => {
    const r = selected[0];
    setRole({ role: r?.value || "", roleName: r?.label || "" });
    setErrors((prev) => ({ ...prev, roleId: undefined }));
  };

  const parseEmails = () => {
    return emails
      .split(/[\s,;]+/) // split by spaces, commas, semicolons, new lines
      .map((e) => e.trim())
      .filter((e) => e.length > 0);
  };

  const validateEmails = (emailList: string[]) => {
    const invalidEmails = emailList.filter((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    return invalidEmails;
  };

const handleSubmit = async () => {
  await getAllUsers(); // refresh state
  const latestUsers = users.map((u: any) => u.email?.toLowerCase().trim());

  const emailList = parseEmails();
  const newErrors: Record<string, string> = {};

  if (emailList.length === 0) {
    newErrors.email = "At least one valid email is required";
  } else {
    const issues: string[] = [];

    const invalids = validateEmails(emailList);
    if (invalids.length > 0) issues.push(`Invalid: ${invalids.join(", ")}`);

    const duplicates = emailList.filter(
      (email, idx) => emailList.indexOf(email) !== idx
    );
    if (duplicates.length > 0) issues.push(`Duplicates: ${[...new Set(duplicates)].join(", ")}`);

    const existing = emailList.filter((email) => {
      const normalized = email.toLowerCase().trim();
      return (
        latestUsers.includes(normalized) &&
        (!isEdit || normalized !== initialData?.email.toLowerCase().trim())
      );
    });
    if (existing.length > 0) issues.push(`Already exist: ${existing.join(", ")}`);

    if (issues.length > 0) newErrors.email = issues.join(" | ");
  }

  if (!role.role) newErrors.role = "Role is required";

  if (Object.keys(newErrors).length > 0) {
    setErrors(newErrors);
    return;
  }

  const usersToSave: CreateUserData[] = emailList.map((email) => ({
    email,
    roleId: role.role,
    roleName: role.roleName,
    createdBy: "admin",
    active: true,
  }));

  try {
    if (isEdit) {
      await onSave?.(usersToSave[0]);
      toast.success("User updated");
    } else {
      await onSave?.(usersToSave);
      toast.success(`${usersToSave.length} user(s) added successfully`);
    }
    onClose();
  } catch (err: any) {
  const message = err?.response?.data?.message;

  if (typeof message === "string" && message.includes("Email already in use")) {
    setErrors({ email: "Email already exists" });
    return;
  }

  if (Array.isArray(message) && message.some((m) => m.includes("Email already in use"))) {
    setErrors({ email: "Email already exists" });
    return;
  }

  toast.error("Something went wrong");
  console.error(err);
}

};




  return (
    <div className="w-full bg-white border border-gray-200 p-6 flex flex-wrap items-start gap-6 rounded-lg shadow-sm">
      {/* Emails */}
      <div className="w-72 flex flex-col">
        <label className="block mb-2 text-sm font-medium text-gray-700 flex items-center gap-1">
          Emails
          <Tooltip title="Enter emails separated by commas" arrow>
            <InfoOutlinedIcon className="text-gray-400 cursor-pointer" fontSize="small" />
          </Tooltip>
        </label>
        <input
          name="emails"
          value={emails}
          onChange={(e) => {
            setEmails(e.target.value);
            setErrors((prev) => ({ ...prev, email: undefined }));
          }}
          placeholder="Enter one or more emails..."
          rows={3}
          className={`w-full px-3 py-2.5 border rounded-lg text-sm font-poppins resize-none transition-colors ${
            errors.email 
              ? "border-red-500 focus:ring-red-500" 
              : "border-gray-300 focus:ring-blue-500 focus:border-blue-500"
          } focus:outline-none focus:ring-2`}
        />
        {errors.email && <span className="text-red-500 text-xs mt-1.5">{errors.email}</span>}
      </div>

      {/* Role */}
      <div className="w-60 flex flex-col">
        <label className="block mb-2 text-sm font-medium text-gray-700">Role</label>
        <MultiSelectDropdown
          options={roleOptions}
          selectedOptions={role.role ? [{ label: role.roleName, value: role.role }] : []}
          onChange={handleRoleChange}
          multiple={false}
          placeholder="Select role*"
          error={!!errors.role}
        />
        {errors.role && <span className="text-red-500 text-xs mt-1.5">{errors.role}</span>}
      </div>

      {/* Buttons - Aligned to bottom */}
      <div className="flex gap-3 self-end ml-auto">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-300"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          className="px-4 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          {isEdit ? "Update" : "Save"}
        </button>
      </div>
    </div>
  );
};

export default AddUserBar;