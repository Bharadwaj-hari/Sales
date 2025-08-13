import { ParameterEnum } from "../../constants/unitMeasurements.enum";
import { AddLineData } from "../../pages/interface/configuration.interface";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { usePlantStoreActions } from "../../store/configuration/plant.store";
import { useParameterData, useUnitStoreActions } from "../../store/configuration/unit.store";
import { validateForm, ValidationRules } from "../../util/validation.helper";

interface AddLineModalProps {
    onClose: () => void;
    plant: string;
    plantId: string;
}

const AddLineModal: React.FC<AddLineModalProps> = ({ onClose, plant, plantId }) => {
    const { getPlants, createLine } = usePlantStoreActions();
    const {getAllParameters} = useUnitStoreActions()
    const parameters = useParameterData();
    const navigate = useNavigate()

    const [form, setForm] = useState<AddLineData>({
        plantId, 
        lineCapacity: "",
        managerName: "",
    });

    useEffect(()=>{
          getAllParameters()
    },[])

    const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});

    const rules: ValidationRules<typeof form> = {
        lineCapacity: { label: "Line Capacity", required: true },
        managerName: { label: "Manager Name", required: true },
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: undefined }));
    };
    const paramData = parameters?.find(p => p.parameterName === ParameterEnum.ASSEMBLY_LINE_CAPACITY);
    const configuredUnit = paramData?.units?.find(u => u.status)?.unitName || null;
    const isUnitConfigured = Boolean(configuredUnit);

    const handleSubmit = async () => {
        const validationErrors = validateForm(form, rules);
        setErrors(validationErrors);
        if (Object.keys(validationErrors).length !== 0) return;
        if (!isUnitConfigured) {
            toast.error('Configure unit for line capacity to proceed')
            return
        }
        try {
            const response = await createLine(form);
            if (response?.status) {
                toast.success(`${response.message} (ID: ${response.data.id})`);
                const newLine = response.data;
                getPlants(); // refresh plant & line data
                onClose();   // close modal
                setForm({ plantId, lineCapacity: "", managerName: "" });
            } else {
                toast.error(response.message || "Failed to create line");
            }
        } catch (err) {
            toast.error("Something went wrong. Please try again.");
        }
    };



    return (
        <div className="fixed inset-0 bg-opacity-30 backdrop-blur-sm z-50 flex justify-end transform transition-all duration-600 translate-x-0 ">
            <div className="w-[600px] h-full bg-white shadow-lg flex flex-col rounded-lg">
                <div className="px-5 py-4 border-b rounded-lg bg-gradient-to-r from-gray-200 to-gray-100 border-gray-300 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-gray-800">Add Assembly Line ( Plant - {plant} )</h3>
                    <button
                        onClick={onClose}
                        className="text-gray-500 hover:text-gray-800 text-2xl"
                    >
                        &times;
                    </button>
                </div>

                <div className="p-5 flex-1 space-y-4 font-poppins">
                    <div>
                        <label className="block text-sm text-gray-700 mb-1 font-medium">
                            Line Capacity
                        </label>
                        <div className="relative flex flex-col items-start">
                            <input
                                className={`text-black w-full pr-24 border ${errors.lineCapacity ? "border-red-500" : "border-gray-300"} rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                                type="text"
                                name="lineCapacity"
                                value={form.lineCapacity}
                                onChange={handleChange}
                            />
                            <div
                                className={`absolute right-2 ${!isUnitConfigured ? 'top-1/3' : 'top-1/2'} -translate-y-1/2 px-6 py-1 text-xs rounded cursor-pointer border text-center group
                                    ${isUnitConfigured
                                        ? "bg-background  text-white font-semibold border-gray-300 hover:bg-blue-100"
                                        : "bg-red-100 text-red-700 border-red-300 animate-pulse"
                                    }`}
                                onClick={() => {
                                    if (!isUnitConfigured) {
                                        navigate('/UnitConfiguration');
                                    }
                                }}
                            >
                                {configuredUnit || "Unit not set"}
                                <span className="absolute  right-[-80px]  -translate-x-1/2 mb-1 w-max px-2 py-1 rounded bg-black text-white text-xs opacity-0 group-hover:opacity-100 transition">
                                    {isUnitConfigured
                                        ? "Configured in Unit Configuration"
                                        : "Unit not configured. Click to set"}
                                </span>
                            </div>
                            {!isUnitConfigured && <p className="text-xs text-gray-400 italic">hint : Configure assembly line capacity in unit configuration</p>}

                        </div>
                        {errors.lineCapacity && (
                            <span className="text-red-500 text-xs mt-1 block">
                                {errors.lineCapacity}
                            </span>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm text-gray-700 mb-1 font-medium">
                            Line Manager
                        </label>
                        <input
                            className={`text-black w-full border ${errors.managerName ? "border-red-500" : "border-gray-300"} rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                            type="text"
                            name="managerName"
                            value={form.managerName}
                            onChange={handleChange}
                        />
                        {errors.managerName && (
                            <span className="text-red-500 text-xs mt-1 block">
                                {errors.managerName}
                            </span>
                        )}
                    </div>
                </div>

                <div className="px-5 py-3 flex justify-end gap-2">
                    <button
                        className="text-background px-4 py-1 bg-white border-2 border-cyan-700 text-sm font-medium rounded hover:bg-gray-200"
                        onClick={onClose}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        className="px-4 py-2 text-white text-sm font-medium rounded bg-[#1C61AD]"
                    >
                        Save
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AddLineModal;
