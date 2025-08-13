import { useEffect, useState } from "react";
import AddPlantModal from "./plants.modal";
import EditPlantModal from "./plantEdit.modal";
import { usePlantData, usePlantStoreActions } from "../../store/configuration/plant.store";
import PlantLines from "../line/line.list";
import { VikiTable } from "../common/Table";

const Plants = () => {
    const [openModal, setOpenModal] = useState(false);
    const [editModal, setEditModal] = useState(false);
    const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);

    const plants = usePlantData();
    const { getPlants } = usePlantStoreActions();
    useEffect(() => {
        getPlants();
    }, []);

    const plantColumns = [
        { key: 'id', label: 'ID', sortable: true },
        { key: 'plantCode', label: 'Plant Code', sortable: true },
        { key: 'plantName', label: 'Plant Name', sortable: true },
        { key: 'workingHours', label: 'Working Hours', sortable: true },
        { key: 'plantManager', label: 'Plant Manager', sortable: true },
        {
            key: 'contactNumber',
            label: 'Contact Number',
            sortable: true,
            render: (value: string) => (
                <div>{value}</div>
            )
        },
        {
            key: 'id',
            label: "Action",
            render: (value: any, row: any) => (
                <div
                    onClick={() => {
                        setEditModal(true)
                        setSelectedPlantId(value)
                    }}
                    className="text-sm underline text-blue-400 text-start ml-2 cursor-pointer"
                >
                    view
                </div>
            )
        }
    ];

    const handleClose = () => setOpenModal(false);
    const handleEditClose = () => {
        setEditModal(false);
        setSelectedPlantId(null);
    };

    return (
        <div>
            <div className="flex justify-end mb-4">
                <button
                    onClick={() => setOpenModal(true)}
                    className="bg-background text-primary font-semibold border-2 border-cyan-700 hover:bg-[#1C61AD] hover:text-white hover:bg-layoutBg px-3 py-1 rounded-md transition-all duration-200 cursor-pointer"
                >
                    + Add Plant
                </button>
            </div>
            <VikiTable
                title="Plants"
                columns={plantColumns}
                data={plants}
                pageSize={10}
                renderDrawerContent={(row, toggleDrawer, isOpen) => (
                    <div className="p-4 bg-gray-50">
                        {isOpen && <PlantLines lines={row.lines} plantId={row.id} plantName={row.plantName} />}
                    </div>
                )}
            />

            {openModal && <AddPlantModal onClose={handleClose} />}
            {editModal && selectedPlantId && (
                <EditPlantModal onClose={handleEditClose} plantId={selectedPlantId} />
            )}
        </div>
    );
};

export default Plants;


