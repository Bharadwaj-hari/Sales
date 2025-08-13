import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useRawMaterialData, useRawMaterialStoreActions } from "../../store/configuration/rawMaterial.store";
import { validateForm, ValidationRules } from "../../util/validation.helper";

interface EditRawMaterialModalProps {
    onClose: () => void;
    rawMaterial: string;
}

const EditRawMaterialModal: React.FC<EditRawMaterialModalProps> = ({ onClose, rawMaterial }) => {
    const { updateRawMaterial, getRawMaterials } = useRawMaterialStoreActions();
    const rawMaterials = useRawMaterialData();

    const [form, setForm] = useState({
        materialCode: "",
        materialName: "",
        materialDescription: "",
        materialSourceTime: "",
    });

    const [errors, setErrors] = useState<Record<string, string>>({});

    const rules: ValidationRules<typeof form> = {
        materialCode: { label: "Material Code", required: true },
        materialName: { label: "Material Name", required: true },
        materialDescription: { label: "Material Description", required: true },
        materialSourceTime: { label: "Sourcing Time", required: true, isNumber: true },
    };

    useEffect(() => {
        const selectedMaterial = rawMaterials?.find((m) => m.id === rawMaterial);
        if (selectedMaterial) {
            setForm({
                materialCode: selectedMaterial.materialCode,
                materialName: selectedMaterial.materialName,
                materialDescription: selectedMaterial.materialDescription,
                materialSourceTime: String(selectedMaterial.materialSourceTime),
            });
        }
    }, [rawMaterial, rawMaterials]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: undefined }));
    };
console.log(rawMaterial)
    const handleSubmit = async () => {
        const validationErrors = validateForm(form, rules);
        setErrors(validationErrors);
        if (Object.keys(validationErrors).length !== 0) return;

        const payload = {
            id: rawMaterial,
            materialCode: form.materialCode,
            materialName: form.materialName,
            materialDescription: form.materialDescription,
            materialSourceTime: form.materialSourceTime,
        };

        const response = await updateRawMaterial(payload);
        if (response.id) {
            toast.success("Sucess");
            getRawMaterials();
            onClose();
        } else {
            toast.error(response.message || "Failed to update raw material.");
        }
    };

    return (
        <div className="fixed inset-0 bg-opacity-30 backdrop-blur-sm z-50 flex justify-end transform transition-all duration-600 translate-x-0">
            <div className="w-[500px] h-full bg-white shadow-lg flex flex-col rounded-lg">
                <div className="px-5 py-4 border-b rounded-lg bg-gradient-to-r from-gray-200 to-gray-100 border-gray-300 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-gray-800">Edit Raw Material</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl cursor-pointer">
                        &times;
                    </button>
                </div>

                <div className="p-5 flex-1 overflow-y-auto font-poppins space-y-4">
                    <div>
                        <label className="block mb-1 font-medium">Material Code</label>
                        <input
                            className={`w-full border ${errors?.materialCode ? "border-red-500" : "border-gray-300"} rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                            type="text"
                            name="materialCode"
                            value={form.materialCode}
                            onChange={handleChange}
                        />
                        {errors.materialCode && (
                            <span className="text-red-500 text-xs mt-1 block">{errors.materialCode}</span>
                        )}
                    </div>

                    <div>
                        <label className="block mb-1 font-medium">Material Name</label>
                        <input
                            className={`w-full border ${errors?.materialName ? "border-red-500" : "border-gray-300"} rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                            type="text"
                            name="materialName"
                            value={form.materialName}
                            onChange={handleChange}
                        />
                        {errors.materialName && (
                            <span className="text-red-500 text-xs mt-1 block">{errors.materialName}</span>
                        )}
                    </div>

                    <div>
                        <label className="block mb-1 font-medium">Material Description</label>
                        <input
                            className={`w-full border ${errors?.materialDescription ? "border-red-500" : "border-gray-300"} rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                            type="text"
                            name="materialDescription"
                            value={form.materialDescription}
                            onChange={handleChange}
                        />
                        {errors.materialDescription && (
                            <span className="text-red-500 text-xs mt-1 block">{errors.materialDescription}</span>
                        )}
                    </div>

                    <div>
                        <label className="block mb-1 font-medium">Sourcing Time</label>
                        <input
                            className={`w-full border ${errors?.materialSourceTime ? "border-red-500" : "border-gray-300"} rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                            type="text"
                            name="materialSourceTime"
                            value={form.materialSourceTime}
                            onChange={handleChange}
                        />
                        {errors.materialSourceTime && (
                            <span className="text-red-500 text-xs mt-1 block">{errors.materialSourceTime}</span>
                        )}
                    </div>
                </div>

                <div className="px-5 py-3 flex justify-end gap-2">
                    <button className="px-2 py-0 bg-white border-2 border-cyan-700 text-sm font-medium rounded hover:bg-gray-200 cursor-pointer" onClick={onClose}>Cancel</button>
                    <button onClick={handleSubmit} className="px-4 py-2 text-white text-sm font-medium rounded bg-[#1C61AD] cursor-pointer">Update</button>
                </div>
            </div>
        </div>
    );
};

export default EditRawMaterialModal;
