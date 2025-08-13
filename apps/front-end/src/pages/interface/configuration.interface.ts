

export interface IRawMaterial {


}

export interface Product {
    productName: string;
    createdBy: string;
    lastUpdated: string;

}


export interface AddRawMaterialData {
    materialCode: string;
    materialDescription: string;
    materialName: string;
    materialSourceTime: string
}

export interface UpdatRawMaterialData extends AddRawMaterialData {
    id: string;
}

export interface AddProductData {
    productName: string
    rawMaterials: {
        materialId: string;
        quantity: number;
    }[];
}

export interface UpdateProductData extends AddProductData {
    id: string;
}

export interface AddPlantData {
    plantCode: string;
    plantName: string;
    workingHours: string;
    plantManager: string;
    contactNumber: string;
}

export interface UpdatePlantData {
    id: string;
    data: {
        plantCode: string;
        plantName: string;
        workingHours: string;
        plantManager: string;
        contactNumber: string;
    };
}

export interface AddLineData {
    plantId: string;
    lineCapacity: string;
    managerName: string;
}

export interface Unit {
    id: string;
    unitName: string;
    status: boolean;
}

export interface ILine {
    id: string;
    lineName: string;
    lineCapacity: string;
    managerName: string;
    sequence: number;
    status: string;
    capacityUnit: Unit;
}

export interface IPlant {
    id: string;
    plantCode: string;
    plantName: string;
    workingHours: string;
    status: string;
    plantManager: string;
    contactNumber: string;
    lines?: ILine[],
}

export interface IUnit {
    id: string;
    unitName: string;
    status: boolean;
}

export interface IAddParameterData {
    parameterName: string;
}

export interface IAddParameterUnitData {
    parameterId: string;
    unitName: string;
}
export interface IParameter {
    id: string;
    parameterName: string;
    units: IUnit[]
}

export interface UpdateLineData {
    lineId:string;
    plantId:string;
    managerName: string;
    lineCapacity: string;
    capacityUnitId: string;
}
export interface UpdateLineStatusData{
    lineId:string;
    status:string;
}