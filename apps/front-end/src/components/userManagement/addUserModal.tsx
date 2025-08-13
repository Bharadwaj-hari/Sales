import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { validateForm, ValidationRules } from "../../util/validation.helper";
import { CreateUserData } from "../../store/store.interface";
import Modal from "../../components/common/Modal/Modal";
import MultiSelectDropdown, { MultiSelectOption } from "../../components/common/Select/Select";

interface AddUserProps {
  onClose: () => void;
  onSave?: (user: CreateUserData) => void;
  initialData?: CreateUserData;
  isEdit?: boolean;
}

const AddUserModal: React.FC<AddUserProps> = ({ onClose, onSave, initialData, isEdit }) => {
  const [form, setForm] = useState<CreateUserData>({
    email: "",
    firstName: "",
    lastName: "",
    roleId: "",
    roleName: "",
    createdBy: "admin",
    active: true,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialData) {
      setForm(initialData);
    }
  }, [initialData]);

  const rules: ValidationRules<typeof form> = {
    email: { label: "Email", required: true },
    firstName: { label: "First Name", required: true },
    roleId: { label: "Role", required: true },
  };

  const roleOptions: MultiSelectOption<string>[] = [
    { label: "Admin", value: "admin" },
    { label: "Manager", value: "manager" },
    { label: "Staff", value: "staff" },
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleRoleChange = (selected: MultiSelectOption<string>[]) => {
    const role = selected[0];
    setForm((prev) => ({
      ...prev,
      roleId: role?.value || "",
      roleName: role?.label || "",
    }));
    setErrors((prev) => ({ ...prev, roleId: undefined }));
  };

  const handleSubmit = async () => {
    const validationErrors = validateForm(form, rules);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    onSave?.(form);
    toast.success(isEdit ? "User updated" : "User added");
  };

  return (
    <Modal
      isOpen={true}
      onRequestClose={onClose}
      onConfirm={handleSubmit}
      title={isEdit ? "Edit User" : "Add New User"}
      confirmLabel={isEdit ? "Update" : "Save"}
      cancelLabel="Cancel"
      position="right"
      size="lg"
    >
      <div className="font-poppins space-y-4">
        {["email", "firstName", "lastName"].map((name) => (
          <div key={name}>
            <label className="block mb-1 font-medium capitalize">{name}</label>
            <input
              className={`w-full border ${errors[name] ? "border-red-500" : "border-gray-300"} rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
              type={name === "email" ? "email" : "text"}
              name={name}
              value={(form as any)[name]}
              onChange={handleChange}
            />
            {errors[name] && <span className="text-red-500 text-xs mt-1 block">{errors[name]}</span>}
          </div>
        ))}

        <div className="h-11">
          <label className="block mb-1 font-medium">Role</label>
          <MultiSelectDropdown
            options={roleOptions}
            selectedOptions={form.roleId ? [{ label: form.roleName, value: form.roleId }] : []}
            onChange={handleRoleChange}
            multiple={false}
            placeholder="Select role"
          />
          {errors.roleId && <span className="text-red-500 text-xs mt-1 block">{errors.roleId}</span>}
        </div>
      </div>
    </Modal>
  );
};

export default AddUserModal;
