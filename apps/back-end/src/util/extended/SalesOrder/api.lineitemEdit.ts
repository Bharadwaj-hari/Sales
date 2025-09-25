import { makeSapRequest } from "./api.editSo";


export async function EditLineItems(payload: any) {
    const SAP_BASE_URL=process.env.SAP_API;
    const url = `${SAP_BASE_URL}/A_SalesOrderItem(SalesOrder='${payload.SalesOrder}',SalesOrderItem='${payload.SalesOrderItem}')`;
    const result = await makeSapRequest(url, 'PATCH', payload,payload.SalesOrder);
    return result;
}