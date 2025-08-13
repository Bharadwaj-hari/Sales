import VikiTable, { TableColumn } from "../components/common/Table/Table";
import { useState } from "react";

interface Entity {
  id: string;
  code: string;
  name: string;
  description: string;
  sourceTime: string;
  createdAt: string;
}

const demoData: Entity[] = [
  {
    id: "ENT-001",
    code: "CODE-001",
    name: "Alpha Component",
    description: "This is a placeholder entity used in demos.",
    sourceTime: "4 days",
    createdAt: "2025-07-10T10:00:00Z",
  },
  {
    id: "ENT-002",
    code: "CODE-002",
    name: "Beta Component",
    description: "Generic entity for display.",
    sourceTime: "2 days",
    createdAt: "2025-07-12T14:30:00Z",
  },
  {
    id: "ENT-003",
    code: "CODE-003",
    name: "Gamma Unit",
    description: "A component used for internal testing only.",
    sourceTime: "5 days",
    createdAt: "2025-06-28T09:15:00Z",
  },
  {
    id: "ENT-004",
    code: "CODE-004",
    name: "Delta Resource",
    description: "This entity is meant for audit testing.",
    sourceTime: "1 day",
    createdAt: "2025-07-02T16:45:00Z",
  },
  {
    id: "ENT-005",
    code: "CODE-005",
    name: "Epsilon Material",
    description: "Standard component for verification flows.",
    sourceTime: "3 days",
    createdAt: "2025-07-05T08:20:00Z",
  },
  {
    id: "ENT-006",
    code: "CODE-006",
    name: "Zeta Module",
    description: "Entity for mock integration with systems.",
    sourceTime: "6 days",
    createdAt: "2025-07-07T11:00:00Z",
  },
  {
    id: "ENT-007",
    code: "CODE-007",
    name: "Theta Part",
    description: "Placeholder item for legacy support.",
    sourceTime: "2 days",
    createdAt: "2025-07-09T15:30:00Z",
  },
  {
    id: "ENT-008",
    code: "CODE-008",
    name: "Iota Package",
    description: "This component is meant for training use.",
    sourceTime: "7 days",
    createdAt: "2025-06-29T13:10:00Z",
  },
  {
    id: "ENT-009",
    code: "CODE-009",
    name: "Kappa Element",
    description: "Used in simulated production scenarios.",
    sourceTime: "4 days",
    createdAt: "2025-07-03T10:50:00Z",
  },
  {
    id: "ENT-010",
    code: "CODE-010",
    name: "Lambda Artifact",
    description: "Entity used for presentation demos.",
    sourceTime: "3 days",
    createdAt: "2025-07-06T09:00:00Z",
  },
];

const GenericTable = () => {
  const [entities, setEntities] = useState<Entity[]>(demoData);
  const [openAddModal, setOpenAddModal] = useState(false);
  const [openEditModal, setOpenEditModal] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(null);

  const columns: TableColumn[] = [
    { key: "id", label: "ID", sortable: true },
    { key: "code", label: "Code", sortable: true, filterable: true },
    { key: "name", label: "Name", sortable: true, filterable: true },
    { key: "description", label: "Description", sortable: false },
    {
      key: "sourceTime",
      label: "Source Time",
      sortable: true,
      filterable: true,
    },
    {
      key: "createdAt",
      label: "Created At",
      sortable: true,
      type: "date",
      filterable: true,
      dateFilterType: "single",
      render: (date: string) =>
        new Date(date).toLocaleDateString("en-IN", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
    },
  ];

  const handleAdd = () => setOpenAddModal(true);

  const handleEdit = (entity: Entity) => {
    setSelectedEntity(entity);
    setOpenEditModal(true);
  };

  return (
    <div>
      <div className="flex justify-end mb-4">
        {/* <button
          onClick={handleAdd}
          className="bg-primary text-white font-semibold px-4 py-2 rounded-md hover:bg-primary-dark transition-all"
        >
          + Add Entity
        </button> */}
      </div>

      <VikiTable
        title="Data table"
        columns={columns}
        data={entities}
        pageSize={6}
      />

      {/* {openAddModal && <AddEntityModal onClose={() => setOpenAddModal(false)} />} */}
      {/* {openEditModal && selectedEntity && (
        <EditEntityModal
          entity={selectedEntity}
          onClose={() => {
            setOpenEditModal(false);
            setSelectedEntity(null);
          }}
        />
      )} */}
    </div>
  );
};

export default GenericTable;
