import { useEffect, useState } from "react";
import { AddRawMaterialData, IPlant, IRawMaterial } from "../../pages/interface/configuration.interface";
import AddRawMaterialModal from "./rawMaterial.modal";
import EditRawMaterialModal from "./rawMaterialEdit.modal"; 
import { useRawMaterialData, useRawMaterialStoreActions } from "../../store/configuration/rawMaterial.store";
import PlantLines from "../line/line.list";
import { usePlantData, usePlantStoreActions } from "../../store/configuration/plant.store";
import { VikiTable } from "../common/Table";
import { TableColumn } from "../../components/common/Table/Table";


const RawMaterials = () => {

    const [openModal, setOpenModal] = useState(false);
    const [errors, setErrors] = useState<any>()
    const rawMaterials = useRawMaterialData()
    const { getRawMaterials } = useRawMaterialStoreActions()
    const { getPlants } = usePlantStoreActions()
    const plantList = usePlantData()
    const [plant, setPlant] = useState<IPlant>({
        id: "",
        plantCode: "",
        plantName: "",
        workingHours: "",
        status: "",
        plantManager: "",
        contactNumber: "",
        lines: [],
    });
    const [editModal, setEditModal] = useState(false);
    const [selectedRawMaterial, setSelectedRawMaterial] = useState<string | null>(null);
   

    useEffect(() => {
        getRawMaterials()
        getPlants()
    }, [])

    const rawMaterialColumns: TableColumn[] = [
        { key: 'id', label: 'ID', sortable: true },
        { key: 'materialCode', label: 'Material Code', sortable: true },
        { key: 'materialName', label: 'Material Name', sortable: true,type:'string', filterable:true },
        { key: 'materialDescription', label: 'Material Description', sortable: true },
        { key: "materialSourceTime", label: 'Sourcing Time', sortable: true,filterable:true,selectMultiple:false },
        {
            key: 'createdAt', label: 'Created Date', sortable: true,type: 'date' ,filterable:true,dateFilterType:"single", render: (date: string) => {
                return (
                    <div>
                        {new Date(date).toLocaleDateString('en-IN', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                        })}
                    </div>
                )
            },

        },
        
    ]

    const handleClose = () => {
        setOpenModal(false)
    }


    return (
        <div>
            <div className="flex justify-end mb-4">
                <button
                    onClick={() => setOpenModal(true)}
                    className="bg-background text-primary font-semibold border-2 border-cyan-700 hover:bg-[#1C61AD] hover:text-white hover:bg-layoutBg px-3 py-1 rounded-md transition-all duration-200 cursor-pointer"
                >
                    + Add Raw Material
                </button>
            </div>
              
            {
                openModal && (
                    <AddRawMaterialModal onClose={handleClose} />
                )
            }
            <VikiTable title="Raw Materials" columns={rawMaterialColumns} data={rawMaterials} pageSize={10} />

            {openModal && (
                <AddRawMaterialModal onClose={() => setOpenModal(false)} />
            )}

            {editModal && selectedRawMaterial && (
                <EditRawMaterialModal
                    onClose={() => setEditModal(false)}
                    rawMaterial={selectedRawMaterial}
                />
            )}
        </div>
    );
};

export default RawMaterials;
