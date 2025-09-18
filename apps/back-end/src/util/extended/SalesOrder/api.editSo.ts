import * as xml2js from 'xml2js';
import { API_ROUTES } from '../api.constant';
import { EditQuotationHeaderDto, EditQuotationItemDto, EditQuotationPartnerDto } from '../../../modules/order/dto/edit.so.dto';
import { HttpException, HttpStatus } from '@nestjs/common';
import { authGetCSRFToken } from './api.createSo';




const SAP_BASE_URL = process.env.SAP_API ;

 async function makeSapRequest(url: string, method: string, payload: any,quationNumber:string): Promise<any>
  {
    const { csrfToken, cookies,etag } = await authGetCSRFToken();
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


    console.log("Order Edit API ----------------",response)
    if (!response.ok) {
      console.log(await response.json());
      throw new HttpException(
        {
          status: 'error',
          message: 'SAP API request failed',
          sapStatus: response.status,
          timestamp: new Date().toISOString()
        },
        HttpStatus.BAD_GATEWAY
      );
    }

    return {success:true,response:response.status};
  }


 export async function SapLineItemEdit(payload: any) {
  console.log('payload', payload);
  const url = process.env.SAP_API + 
    `/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrderItem(SalesOrder='${payload.SalesOrder}',SalesOrderItem='${payload.SalesOrderItem}')/to_PricingElement`; 
  let data= await makeSapRequest(url, 'GET', payload, payload.SalesOrder);
  
  console.log(data,"this is to get line item details"); 
  // call directly
}


  export async function editItemQuantitySAP(dto: EditQuotationItemDto) {
    console.log(dto)
    const url = `${SAP_BASE_URL}/A_SalesOrderItem(SalesOrder='${dto.SalesQuotation}',SalesQuotationItem='${dto.SalesQuotationItem}')`;
    const payload = { 
        RequestedQuantity: dto.RequestedQuantity,
        Material:(dto.Material as any) };
    console.log("passed data to edit ",dto)
    try {
      const result = await makeSapRequest(url, 'PATCH', payload,dto.SalesQuotation);
      return {
        status: 'success',
        data: result,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      throw new HttpException(
        {
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString()
        },
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  

  export async function editHeader(dto: EditQuotationHeaderDto)  {
    const url = `${SAP_BASE_URL}/A_SalesQuotation('${dto.SalesQuotation}')`;
    const payload = { ...dto };
    delete payload.SalesQuotation; // Remove the identifier from payload

    try {
      const result = await makeSapRequest(url, 'PATCH', payload,dto.SalesQuotation);
      return {
        status: 'success',
        data: result,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      throw new HttpException(
        {
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString()
        },
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  export async function editShipToPartySAP(dto: EditQuotationPartnerDto)  {
    const url = `${SAP_BASE_URL}/A_SalesQuotationPartner(SalesQuotation='${dto.SalesQuotation}',PartnerFunction='SH')`;
    const payload = { Customer: dto.Customer };

    try {
      const result = await makeSapRequest(url, 'PATCH', payload,dto.SalesQuotation);
      return {
        status: 'success',
        data: result,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      throw new HttpException(
        {
          status: 'error',
          message: error.message,
          timestamp: new Date().toISOString()
        },
        error.status || HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }
