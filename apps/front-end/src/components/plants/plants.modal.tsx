import { AddPlantData } from "../../pages/interface/configuration.interface";
import { useState } from "react";
import { toast } from "react-toastify";
import { usePlantStoreActions } from "../../store/configuration/plant.store";
import { validateForm, ValidationRules } from "../../util/validation.helper";

interface AddPlantModalProps {
    onClose: () => void;
}

const AddPlantModal: React.FC<AddPlantModalProps> = ({ onClose }) => {
    const { getPlants, createPlant } = usePlantStoreActions();

    const [form, setForm] = useState<AddPlantData>({
        plantCode: "",
        plantName: "",
        workingHours: "",
        plantManager: "",
        contactNumber: ""
    });

    const [errors, setErrors] = useState<Record<string, string>>({});

    const rules: ValidationRules<typeof form> = {
        plantCode: { label: "Plant Code", required: true },
        plantName: { label: "Plant Name", required: true },
        workingHours: { label: "Working Hours", required: true },
        plantManager: { label: "Plant Manager", required: true },
        contactNumber: { label: "Contact Number", required: true }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, [name]: undefined }));
    };

    const handleSubmit = async () => {
        const validationErrors = validateForm(form, rules);
        setErrors(validationErrors);
        if (Object.keys(validationErrors).length > 0) return;

        const response = await createPlant(form);
        if (response?.status) {
            toast.success(response.message);
            getPlants();
            onClose();
        } else {
            toast.error(response.message || "Failed to create plant.");
        }
    };

    return (
        <div className="fixed inset-0 bg-opacity-30 backdrop-blur-sm z-50 flex justify-end transform transition-all duration-600 translate-x-0">
            <div className="w-[600px] h-full bg-white shadow-lg flex flex-col rounded-lg">
                
                {/* Header */}
                <div className="px-5 py-4 border-b rounded-lg bg-gradient-to-r from-gray-200 to-gray-100 border-gray-300 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-gray-800">Add New Plant</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl cursor-pointer">&times;</button>
                </div>

                {/* Form */}
                <div className="p-5 flex-1 overflow-y-auto font-poppins space-y-4">
                    
                    {[
                        { label: "Plant Code", name: "plantCode", type: "text" },
                        { label: "Plant Name", name: "plantName", type: "text" },
                        { label: "Working Hours", name: "workingHours", type: "number" },
                        { label: "Plant Manager", name: "plantManager", type: "text" },
                        { label: "Contact Number", name: "contactNumber", type: "number" }
                    ].map(({ label, name, type }) => (
                        <div key={name}>
                            <label className="block mb-1 font-medium">{label}</label>
                            <input
                                className={`w-full border ${errors[name] ? "border-red-500" : "border-gray-300"} rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                                type={type}
                                name={name}
                                value={(form as any)[name]}
                                onChange={handleChange}
                            />
                            {errors[name] && (
                                <span className="text-red-500 text-xs mt-1 block">{errors[name]}</span>
                            )}
                        </div>
                    ))}
                </div>

                {/* Footer Buttons */}
                <div className="px-5 py-3 flex justify-end gap-2">
                    <button
                        className="px-4 py-1 bg-white border-2 border-cyan-700 text-sm font-medium rounded hover:bg-gray-200 cursor-pointer"
                        onClick={onClose}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        className="px-4 py-2 text-white text-sm font-medium rounded bg-[#1C61AD] cursor-pointer"
                    >
                        Save
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AddPlantModal;

