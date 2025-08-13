'use client';
import { ParameterEnum } from '../../constants/unitMeasurements.enum';
import React, { useEffect, useState } from 'react';
import { FaPlus, FaTrash, FaCheck, FaCircle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useParameterData, useUnitStoreActions } from '../../store/configuration/unit.store';
import { IParameter, IUnit } from '../../pages/interface/configuration.interface';

export default function UnitConfigPage() {
    const [selectedParam, setSelectedParam] = useState<string>('');
    const [unitInputs, setUnitInputs] = useState<Record<string, string>>({});
    const { createParameter, getAllParameters, createParameterUnit, changeActiveUnitForParameter } = useUnitStoreActions();
    const parameters = useParameterData();
    const [enteredUnit, setEnteredUnit] = useState<string>('')

    useEffect(() => {
        getAllParameters();
    }, []);

    const handleAddParam = async () => {
        if (!selectedParam) return;

        try {
            const res = await createParameter({ parameterName: selectedParam });
            if (res?.id) {
                toast.success(`Parameter "${selectedParam}" created`);
                await getAllParameters();
                setSelectedParam('');
            } else {
                toast.error(res?.message || 'Failed to create parameter');
            }
        } catch {
            toast.error('Error creating parameter');
        }
    };

    const handleAddUnit = async (param: IParameter) => {
        try {
            const res = await createParameterUnit({ parameterId: param.id, unitName: enteredUnit });
            if (res?.id) {
                toast.success(`Unit "${res.unitName}" added to "${param.parameterName}"`);
                setUnitInputs((prev) => ({ ...prev, [param.id]: '' }));
                await getAllParameters();
            } else if (res.status === false) {
                toast.error(res?.message || 'Failed to add unit');
            }
        } catch {
            toast.error('Error adding unit');
        }
    };

    const handleSetActive = async (param: IParameter, unit: IUnit) => {
        if (unit.status){
          return toast.error('Already active unit')
        };
        try {

            const res = await changeActiveUnitForParameter({ paramId: param.id, unitId: unit.id })

            if (res.status) {
                await getAllParameters()
                toast.success(res.message)
            } else {
                toast.error('Something went wrong')
            }
        } catch {
            toast.error('Error setting default unit');
        }
    };

    const handleDeleteUnit = async (unitId: string) => {
        // try {
        //   await deleteUnit(unitId);
        //   toast.success('Unit deleted');
        //   await getAllParameters();
        // } catch {
        //   toast.error('Error deleting unit');
        // }
    };

    return (
        <div className="max-w-5xl mx-auto mt-6 p-6 bg-white shadow rounded">
            <h1 className="text-2xl font-semibold text-gray-700 mb-4">
                Unit Configurations
            </h1>

            <div className="mb-6 flex flex-col gap-1">
                <div className="flex gap-3">
                    <select
                        value={selectedParam}
                        onChange={(e) => setSelectedParam(e.target.value)}
                        className="border border-gray-300 p-2 rounded w-full"
                    >
                        <option value="">Select a parameter</option>
                        {Object.values(ParameterEnum).map((param, idx) => (
                            <option key={idx} value={param}>
                                {param}
                            </option>
                        ))}
                    </select>
                    <button
                        onClick={handleAddParam}
                        className="flex items-center bg-background border-2 border-background text-white px-4 rounded hover:bg-white hover:text-background transition"
                    >
                        <FaPlus className="mr-2" />
                        Add
                    </button>
                </div>
                <p className="text-xs text-gray-500 ml-1">Choose a parameter and click Add</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {parameters?.map((param) => (
                    <div
                        key={param.id}
                        className="p-5 bg-white border border-gray-200 rounded-lg shadow"
                    >
                        <h2 className="font-semibold text-lg text-gray-800 mb-3">
                            {param.parameterName}
                        </h2>

                        <div className="flex flex-wrap gap-3 mb-4">
                            {param.units.length > 0 ? (
                                param.units.map((unit) => (
                                    <div
                                        key={unit.id}
                                        className={`flex items-center px-3 py-1 border rounded ${unit.status
                                            ? 'bg-blue-100 border-blue-500'
                                            : 'bg-gray-50'
                                            }`}
                                    >
                                        <span
                                            onClick={() => handleSetActive(param, unit)}
                                            className="cursor-pointer text-sm font-medium mr-2 flex items-center"
                                        >
                                            {unit.status ? (
                                                <FaCheck className="text-blue-600 mr-1" />
                                            ) : (
                                                <FaCircle className="text-gray-400 mr-1 text-xs" />
                                            )}
                                            {unit.unitName}
                                        </span>
                                        <button
                                            onClick={() => handleDeleteUnit(unit.id)}
                                            className="text-red-500 hover:text-red-700"
                                        >
                                            <FaTrash className="w-3 h-3" />
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <p className="text-sm text-gray-400 italic">No units added yet.</p>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                placeholder="Add Unit (e.g., kV)"
                                value={enteredUnit || ''}
                                onChange={(e) => setEnteredUnit(e.target.value)}
                                className="border border-gray-300 p-2 h-9 pl-3 rounded w-full"
                            />
                            <button
                                onClick={() => handleAddUnit(param)}
                                className="bg-mainBackground border-2 border-mainBackground text-white px-2 rounded hover:bg-white hover:text-mainBackground transition"
                            >
                                <FaPlus />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
