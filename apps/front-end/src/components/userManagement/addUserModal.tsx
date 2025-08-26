import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { validateForm } from "../../util/validation.helper";
import { CreateUserData } from "../../store/store.interface";
import MultiSelectDropdown, { MultiSelectOption } from "../../components/common/Select/Select";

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

  useEffect(() => {
    if (initialData) {
      setEmails(initialData.email);
      setRole({ role: initialData.roleId, roleName: initialData.roleName });
    }
  }, [initialData]);

  const roleOptions: MultiSelectOption<string>[] = [
    { label: "Admin", value: "admin" },
    { label: "Manager", value: "manager" },
    { label: "Staff", value: "staff" },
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

  const handleSubmit = () => {
    const emailList = parseEmails();

    if (emailList.length === 0) {
      setErrors({ email: "At least one valid email is required" });
      return;
    }
    if (!role.role) {
      setErrors({ role: "Role is required" });
      return;
    }

    const invalids = validateEmails(emailList);
    if (invalids.length > 0) {
      setErrors({ email: `Invalid emails: ${invalids.join(", ")}` });
      return;
    }

    const users: CreateUserData[] = emailList.map((email) => ({
      email,
      roleId: role.role,
      roleName: role.roleName,
      createdBy: "admin",
      active: true,
    }));

    // if editing, single; if adding, bulk
    if (isEdit) {
      onSave?.(users[0]);
      toast.success("User updated");
    } else {
      onSave?.(users);
      toast.success(`${users.length} user(s) added`);
    }

    onClose();
  };

  return (
    <div className="w-full bg-gray-50 border-b border-gray-200 p-4 flex flex-wrap items-start gap-4 rounded-t-lg shadow">
      <div className="flex-1">
        <label className="block mb-1 font-medium">Emails (comma, space, or new line separated)</label>
        <textarea
          name="emails"
          value={emails}
          onChange={(e) => {
            setEmails(e.target.value);
            setErrors((prev) => ({ ...prev, email: undefined }));
          }}
          placeholder="Enter one or more emails..."
          rows={3}
          className={`w-full px-3 py-2 border rounded-md text-sm font-poppins resize-none ${
            errors.email ? "border-red-500" : "border-gray-300"
          } focus:outline-none focus:ring-1 focus:ring-blue-400`}
        />
        {errors.email && <span className="text-red-500 text-xs">{errors.email}</span>}
      </div>

      <div className="w-48">
        <label className="block mb-1 font-medium">Role</label>
        <MultiSelectDropdown
          options={roleOptions}
          selectedOptions={role.role ? [{ label: role.roleName, value: role.role }] : []}
          onChange={handleRoleChange}
          multiple={false}
          placeholder="Select role*"
        />
        {errors.role && <span className="text-red-500 text-xs">{errors.role}</span>}
      </div>

      <div className="flex gap-2 self-end ml-auto">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 bg-gray-300 text-gray-800 font-medium rounded-lg hover:bg-gray-400"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          className="px-4 py-2 bg-[#0973BA] text-white font-medium rounded-lg hover:bg-[#0869a8]"
        >
          {isEdit ? "Update" : "Save"}
        </button>
      </div>
    </div>
  );
};

export default AddUserBar;
