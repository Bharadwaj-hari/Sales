import { authGetCSRFToken2, makeSapRequest, makeSapRequest2 } from "./api.editSo";


 export async function pathRequest(url: string, method: string, payload: any,salesNumber:string): Promise<any>
  {
    const { csrfToken, cookies,etag } = await authGetCSRFToken2(salesNumber);
    const username = process.env.SAP_API_USERNAME;
    const password = process.env.SAP_API_PASSWORD;

    if (!username || !password) {
      throw new Error('SAP credentials not configured');
    }

    const base64Credentials = Buffer.from(`${username}:${password}`).toString('base64');
    const headers = {
      'Authorization': `Basic ${base64Credentials}`,
      'x-csrf-token': csrfToken,
      'If-Match':etag,
      'Content-Type': 'application/json',
      'Cookie': cookies.replace("path=/", ""),
      'Accept': 'application/json'
    };
    let response=null;

    if(method=="GET"){
      response=await fetch(url, {
      method,
      headers,
      redirect: 'follow'
    });
    }else{
     response=await fetch(url, {
      method,
      headers,
      body: JSON.stringify(payload),
      redirect: 'follow'
    });
  }


    
    if (!response.ok) {
      console.log(url,payload,response);
      console.log(await response.json());
      
    }
    
    return {success:true};
  }

export async function editProductionPlant(payload: any) {
    const SAP_BASE_URL=process.env.SAP_API;
    let body={
       "ProductionPlant": payload.ProductionPlant,
     }
    const url = `${SAP_BASE_URL}/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrderItem(SalesOrder='${payload.SalesOrder}',SalesOrderItem='${payload.SalesOrderItem}')`;
    const result = await pathRequest(url, 'PATCH', body,payload.SalesOrder);
    return {success:true}
}


export async function editShipToParty(payload: any) {
    const SAP_BASE_URL=process.env.SAP_API;
    let body={
      "Customer": `${payload.Customer}`
     }
    const url = `${SAP_BASE_URL}/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrderHeaderPartner(SalesOrder='${payload.SalesOrder}',PartnerFunction='SH')`;
    const result = await pathRequest(url, 'PATCH', body,payload.SalesOrder);
    return {success:true}
}


export async function IncotermsClassification(payload: any) {
    try{
    const SAP_BASE_URL=process.env.SAP_API;
    let body={
      "IncotermsClassification": payload.IncotermsClassification
     }
     
    const url = `${SAP_BASE_URL}/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder(SalesOrder='${payload.SalesOrder}')`;
    const result = await pathRequest(url, 'PATCH', body,payload.SalesOrder);
    console.log(result)
    return {success:true}
    }catch(ex){
        return {success:false,ex}
    }
}