import { useState, useEffect } from "react";
import { ILine, IUnit } from "../../pages/interface/configuration.interface";
import EditIcon from '@mui/icons-material/Edit';
import DoneIcon from '@mui/icons-material/Done';
import CloseIcon from '@mui/icons-material/Close';
import AddLineModal from "./line.addModal";
import { useParameterData, useUnitStoreActions } from "../../store/configuration/unit.store";
import { ParameterEnum } from "../../constants/unitMeasurements.enum";
import { usePlantStoreActions } from "../../store/configuration/plant.store";
import { toast } from "react-toastify";
import { lineStatusOptions } from "../../config/lineStatus.config";

interface PlantLineProps {
    lines: ILine[];
    plantId: string;
    plantName: string;
}

const PlantLines: React.FC<PlantLineProps> = ({ lines, plantId, plantName }) => {
    const [editingLineId, setEditingLineId] = useState<string | null>(null);
    const [editData, setEditData] = useState<{ managerName: string; lineCapacity: string; capacityUnitId: string, lineId: string, plantId: string } | null>(null);
    const [addLineModal, setOpenAddLineModal] = useState(false);

    const { getAllParameters } = useUnitStoreActions();
    const parameters = useParameterData();
    const { updateLine, getPlants, updateLineStatus } = usePlantStoreActions()

    useEffect(() => {
        getAllParameters();
    }, []);

    const assemblyLineParam = parameters?.find(
        (p) => p?.parameterName === ParameterEnum.ASSEMBLY_LINE_CAPACITY
    );

    const allUnits: IUnit[] = assemblyLineParam?.units || [];

    const startEditing = (line: ILine) => {
        setEditingLineId(line.id);
        setEditData({
            lineId: line.id,
            plantId: plantId,
            managerName: line.managerName,
            lineCapacity: line.lineCapacity,
            capacityUnitId: line.capacityUnit.id,
        });
    };

    const cancelEditing = () => {
        setEditingLineId(null);
        setEditData(null);
    };

    const handleSave = async () => {
        cancelEditing();
        console.log(editData)
        const response = await updateLine(editData)

        if (response.status) {
            getPlants()
            toast.success('Line updated successfully')
        } else {
            toast.error(response.message)
        }
    };
    
    const handleStatusChange = async (lineId: string, status: string) => {

        try {
            const response = await updateLineStatus({ lineId, status })
            if (response.id) {
                toast.success('Line status updated')
                getPlants()
            }
        } catch (error) {
            toast.error('Something went wrong')
        }
    };
    return (
        <div>
            <div className="flex items-center justify-start gap-2 mb-4">
                <h3 className="text-md font-semibold text-gray-500">Assembly Lines</h3>
                <button
                    onClick={() => setOpenAddLineModal(true)}
                    className="h-5 w-5 flex items-center justify-center text-background font-bold border-2 border-background rounded-md hover:bg-background hover:text-white transition"
                >
                    <span className="text-[20px] text-semibold">+</span>
                </button>
            </div>

            {lines && lines.length > 0 ? (
                <div className="overflow-x-auto rounded-md border border-gray-300">
                    <table className="min-w-full bg-white text-sm text-left text-gray-700">
                        <thead className="bg-gray-200 text-gray-600 uppercase text-xs">
                            <tr>
                                <th className="px-4 py-2 border-b border-gray-300">ID</th>
                                <th className="px-4 py-2 border-b border-gray-300">Line Name</th>
                                <th className="px-4 py-2 border-b border-gray-300">Line Manager</th>
                                <th className="px-4 py-2 border-b border-gray-300">Capacity</th>
                                <th className="px-4 py-2 border-b border-gray-300">Status</th>
                                <th className="px-4 py-2 border-b border-gray-300">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {lines.sort((a, b) => a.sequence - b.sequence).map((line) => (
                                <tr key={line.id} className="border-t border-gray-300 hover:bg-gray-50">
                                    <td className="px-4 py-2">{line.id}</td>
                                    <td className="px-4 py-2">{line.lineName}</td>

                                    <td className="px-4 py-2">
                                        {editingLineId === line.id ? (
                                            <input
                                                className="border rounded-sm bg-white px-2 py-1 w-full"
                                                value={editData?.managerName}
                                                onChange={(e) =>
                                                    setEditData({ ...editData!, managerName: e.target.value })
                                                }
                                            />
                                        ) : (
                                            line.managerName
                                        )}
                                    </td>

                                    <td className="px-4 py-2">
                                        {editingLineId === line.id ? (
                                            <div className="flex gap-2 items-center">
                                                <input
                                                    className="border rounded-sm px-2 py-1 w-20"
                                                    value={editData?.lineCapacity}
                                                    onChange={(e) =>
                                                        setEditData({ ...editData!, lineCapacity: e.target.value })
                                                    }
                                                />
                                                <select
                                                    className="border rounded-sm px-2 py-1"
                                                    value={editData?.capacityUnitId}
                                                    onChange={(e) =>
                                                        setEditData({ ...editData!, capacityUnitId: e.target.value })
                                                    }
                                                >
                                                    {allUnits.map((unit) => (
                                                        <option key={unit.id} value={unit.id}>
                                                            {unit.unitName}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        ) : (
                                            `${line.lineCapacity} ${line.capacityUnit.unitName}`
                                        )}
                                    </td>
                                    <td className="px-0 py-1">
                                        <div className="relative inline-block">
                                            <select
                                                className={`appearance-none rounded-sm px-1 py-1 text-xs font-semibold text-center border border-gray-300 bg-white text-gray-800`}
                                                style={{
                                                    backgroundColor: 'white',
                                                    color: 'inherit',
                                                }}
                                                onChange={(e) => handleStatusChange(line.id, e.target.value)}
                                                value={line.status}
                                            >
                                                {Object.keys(lineStatusOptions).map((key) => (
                                                    <option
                                                        key={key}
                                                        value={key}
                                                        className="text-gray-800 bg-white mr-5"
                                                    >
                                                        {lineStatusOptions[key].label}
                                                    </option>
                                                ))}
                                            </select>

                                            <div
                                                className={`absolute inset-0 pointer-events-none flex items-center justify-center rounded-sm px-2 py-1 text-xs font-semibold ${lineStatusOptions[line.status]?.style || ''}`}
                                            >
                                                {lineStatusOptions[line.status]?.label || line.status}
                                            </div>
                                            <span className="absolute right-1 top-1/2 transform -translate-y-1/2 pointer-events-none text-gray-500 text-[8px] mr-1">
                                                ▼
                                            </span>
                                        </div>
                                    </td>

                                    <td className="px-4 py-2">
                                        {editingLineId === line.id ? (
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={handleSave}
                                                    disabled={
                                                        !editData?.managerName.trim() ||
                                                        !editData?.lineCapacity.trim() ||
                                                        !editData?.capacityUnitId
                                                    }
                                                    className={`text-green-600 hover:text-green-800 ${(!editData?.managerName.trim() ||
                                                        !editData?.lineCapacity.trim() ||
                                                        !editData?.capacityUnitId) && 'opacity-50 cursor-not-allowed'
                                                        }`}
                                                >
                                                    <DoneIcon fontSize="medium" />
                                                </button>
                                                <button
                                                    onClick={cancelEditing}
                                                    className="text-red-600 hover:text-red-800"
                                                >
                                                    <CloseIcon fontSize="medium" />
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => startEditing(line)}
                                                className="text-blue-600 hover:text-blue-800"
                                            >
                                                <EditIcon
                                                    fontSize="medium"
                                                    className="text-background border border-background rounded-md p-1 w-7 h-7 ml-3 hover:bg-background hover:text-white"
                                                />
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="text-sm text-gray-400 italic">No lines added yet.</p>
            )}

            {addLineModal && (
                <AddLineModal
                    plantId={plantId}
                    plant={plantName}
                    onClose={() => setOpenAddLineModal(false)}
                />
            )}
        </div>
    );
};

export default PlantLines;
