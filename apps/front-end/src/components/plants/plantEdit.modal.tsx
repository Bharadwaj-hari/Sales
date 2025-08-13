import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { usePlantData, usePlantStoreActions } from "../../store/configuration/plant.store";
import { AddPlantData } from "../../pages/interface/configuration.interface";
import { validateForm, ValidationRules } from "../../util/validation.helper";

interface EditPlantModalProps {
    onClose: () => void;
    plantId: string;
}

const EditPlantModal: React.FC<EditPlantModalProps> = ({ onClose, plantId }) => {
    const plants = usePlantData();
    const { updatePlant, getPlants } = usePlantStoreActions();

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

    useEffect(() => {
        const selectedPlant = plants.find((p) => p.id === plantId);
        if (selectedPlant) {
            setForm({
                plantCode: selectedPlant.plantCode,
                plantName: selectedPlant.plantName,
                workingHours: selectedPlant.workingHours,
                plantManager: selectedPlant.plantManager,
                contactNumber: selectedPlant.contactNumber
            });
        }
    }, [plants, plantId]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: undefined }));
    };

    const handleSubmit = async () => {
        const validationErrors = validateForm(form, rules);
        setErrors(validationErrors);
        if (Object.keys(validationErrors).length !== 0) return;

        const payload = {
            data:form,
            id: plantId
        };

        const response = await updatePlant(payload);
        console.log(response)
        if (response?.id) {
            toast.success('Plant details updated successfully');
            getPlants();
            onClose();
        } else {
            toast.error(response.message || "Failed to update plant.");
        }
    };

    return (
        <div className="fixed inset-0 bg-opacity-30 backdrop-blur-sm z-50 flex justify-end transform transition-all duration-600 translate-x-0">
            <div className="w-[500px] h-full bg-white shadow-lg flex flex-col rounded-lg">
                <div className="px-5 py-4 border-b rounded-lg bg-gradient-to-r from-gray-200 to-gray-100 border-gray-300 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-gray-800">Edit Plant</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl cursor-pointer">
                        &times;
                    </button>
                </div>

                <div className="p-5 flex-1 overflow-y-auto font-poppins space-y-4">
                    <div>
                        <label className="block mb-1 font-medium">Plant Code</label>
                        <input
                            className={`w-full border ${errors.plantCode ? "border-red-500" : "border-gray-300"} rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                            type="text"
                            name="plantCode"
                            value={form.plantCode}
                            onChange={handleChange}
                        />
                        {errors.plantName && <span className="text-red-500 text-xs mt-1 block">{errors.plantCode}</span>}
                    </div>

                    <div>
                        <label className="block mb-1 font-medium">Plant Name</label>
                        <input
                            className={`w-full border ${errors.plantName ? "border-red-500" : "border-gray-300"} rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                            type="text"
                            name="plantName"
                            value={form.plantName}
                            onChange={handleChange}
                        />
                        {errors.plantName && <span className="text-red-500 text-xs mt-1 block">{errors.plantName}</span>}
                    </div>

                    <div>
                        <label className="block mb-1 font-medium">Working Hours</label>
                        <input
                            className={`w-full border ${errors.workingHours ? "border-red-500" : "border-gray-300"} rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                            type="number"
                            name="workingHours"
                            value={form.workingHours}
                            onChange={handleChange}
                        />
                        {errors.workingHours && <span className="text-red-500 text-xs mt-1 block">{errors.workingHours}</span>}
                    </div>

                    <div>
                        <label className="block mb-1 font-medium">Plant Manager</label>
                        <input
                            className={`w-full border ${errors.plantManager ? "border-red-500" : "border-gray-300"} rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                            type="text"
                            name="plantManager"
                            value={form.plantManager}
                            onChange={handleChange}
                        />
                        {errors.plantManager && <span className="text-red-500 text-xs mt-1 block">{errors.plantManager}</span>}
                    </div>

                    <div>
                        <label className="block mb-1 font-medium">Contact Number</label>
                        <input
                            className={`w-full border ${errors.contactNumber ? "border-red-500" : "border-gray-300"} rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                            type="number"
                            name="contactNumber"
                            value={form.contactNumber}
                            onChange={handleChange}
                        />
                        {errors.contactNumber && <span className="text-red-500 text-xs mt-1 block">{errors.contactNumber}</span>}
                    </div>
                </div>

                <div className="px-5 py-3 flex justify-end gap-2">
                    <button
                        className="px-2 py-0 bg-white border-2 border-cyan-700 text-sm font-medium rounded hover:bg-gray-200 cursor-pointer"
                        onClick={onClose}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        className="px-4 py-2 text-white text-sm font-medium rounded bg-[#1C61AD] cursor-pointer"
                    >
                        Update
                    </button>
                </div>
            </div>
        </div>
    );
};

export default EditPlantModal;
