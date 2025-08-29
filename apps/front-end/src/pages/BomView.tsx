import { useEffect } from 'react';

import { useBomStore } from '../store/useBom.sotre';


import { useParams } from 'react-router-dom';
import Loader from '@components/common/Spinner/Spinner';
import { VikiTable } from '@components/common/Table';


export default function BomPage() {
    const { materialCode } = useParams<{ materialCode: string }>();

    const { bomData, loading, error } = useBomStore();
    const { fetchBomData } = useBomStore((state) => state.actions);

    useEffect(() => {
        if (materialCode) {
            fetchBomData(materialCode);
        }
    }, [materialCode, fetchBomData]);

    if (loading) return <Loader />;
    if (error) return <p style={{ color: 'red' }}>Error: {error}</p>;
    if (!bomData) return <p>No data available.</p>;

    const columns = [
        { key: "material_no", label: "Material Code", sortable: true, },
        { key: "material_description", label: "Material Description", sortable: true },
        { key: "plant", label: "Plant", sortable: true },
        { key: "bom_number", label: "BOM Number", sortable: true },
        { key: "alternative_bom", label: "Alternative BOM", sortable: true },
        {
            key: "valid_from", label: "Valid From", sortable: true, render: (date: string) => {
                // Convert from "dd.mm.yyyy" to "yyyy-mm-dd" format for proper parsing
                const [day, month, year] = date.split('/');
                const isoDate = `${year}-${month}-${day}`;

                return new Date(isoDate).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric"
                });
            }
        },
        {
            key: "valid_to",
            label: "Valid To",
            sortable: true,
            render: (date: string) => {
                // Convert from "dd.mm.yyyy" to "yyyy-mm-dd" format for proper parsing
                const [day, month, year] = date.split('.');
                const isoDate = `${year}-${month}-${day}`;

                return new Date(isoDate).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric"
                });
            }
        },
        {
            key: "component_material",
            label: "Component Material",
            sortable: true,
            render: (value) => value || "-"
        },
        {
            key: "component_description",
            label: "Component Description",
            sortable: true,
            render: (value) => value || "-"
        },
        {
            key: "component_qty",
            label: "Component Qty",
            sortable: true,
            render: (value) => value || "0"
        },
        {
            key: "component_uom",
            label: "Component UOM",
            sortable: true,
            render: (value) => value || "-"
        }
        // Output: "31/12/9999"
    ];

    return (
        <>
            <button className="relative top-2 left-4 text-underline-blue">
                &lt; Back
            </button>
            <div style={{ padding: '20px' }} className='w-full h-full bg-white'>

                <VikiTable
                    title="BOM Details"
                    columns={columns}
                    className='p-5'
                    data={bomData}
                    pageSize={10}

                />
            </div>
        </>
    );
}
