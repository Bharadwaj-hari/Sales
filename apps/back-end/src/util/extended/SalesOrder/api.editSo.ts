import * as xml2js from 'xml2js';
import { API_ROUTES } from '../api.constant';
import { EditQuotationHeaderDto, EditQuotationItemDto, EditQuotationPartnerDto } from '../../../modules/order/dto/edit.so.dto';
import { HttpException, HttpStatus } from '@nestjs/common';


export async function authGetCSRFToken(quationNumber): Promise<{ csrfToken: string, etag:string,cookies: string }> {
  let username = process.env.SAP_API_USERNAME?.toString();
  let password = process.env.SAP_API_PASSWORD?.toString();

  const base64Credentials = btoa(`${username}:${password}`);

  const myHeaders = new Headers();
  myHeaders.append("key", process.env.BASE_KEY || '');
  myHeaders.append("x-csrf-token", 'fetch'); // CSRF token fetch request
  myHeaders.append("Content-Type", "application/json");
  myHeaders.append("Authorization", `Basic ${base64Credentials}`);
  //myHeaders.append("Cookie", "MYSAPSSO2=AjQxMDMBABhWAFMATAAuAFMARAAgACAAIAAgACAAIAACAAY0ADAAMAADABBTADQAUQAgACAAIAAgACAABAAYMgAwADIANQAwADIAMQA3ADEAMgAzADMABQAEAAAACAYAAlgACQACRQD%2fAWwwggFoBgkqhkiG9w0BBwKgggFZMIIBVQIBATELMAkGBSsOAwIaBQAwCwYJKoZIhvcNAQcBMYIBNDCCATACAQEwgYUweTELMAkGA1UEBhMCREUxHDAaBgNVBAoTE1NBUCBUcnVzdCBDb21tdW5pdHkxEzARBgNVBAsTClNBUCBXZWIgQVMxFDASBgNVBAsTC0kwMDIwOTc4ODQ4MSEwHwYDVQQDExhkY3FhczRhcHBsMDEudnNsaGFuYS5jb20CCAogJAYVFhIBMAkGBSsOAwIaBQCgXTAYBgkqhkiG9w0BCQMxCwYJKoZIhvcNAQcBMBwGCSqGSIb3DQEJBTEPFw0yNTAyMTcxMjMzNTZaMCMGCSqGSIb3DQEJBDEWBBSjyyK6i7%2f0SFjsPDVVmm8GeLdEtjAJBgcqhkjOOAQDBC4wLAIUam%21BRyXNiB4crkkwFwceBlBJZXICFEM3WQRpQ5s4qMG6v7Ot1SqPPchD; SAP_SESSIONID_S4Q_400=xHMIET49PVya_obQhe8zsHRuf13tKxHvqlVz894VJgI%3d; sap-usercontext=sap-client=400");
  const requestOptions: any = {
    method: "GET",
    headers: myHeaders,
    redirect: "follow",
  };

  try {
    let url=process.env.QUOTATION_API_SAP+"/A_SalesQuotation"+"('"+quationNumber+"')"
    console.log(url)
    const response = await fetch(url, requestOptions);

    if (!response.ok) {
      console.log(response)
      throw new Error('Failed to fetch CSRF token');
    }

    const csrfToken = response.headers.get('x-csrf-token');
    const etag = response.headers.get('etag');
    if (!csrfToken) {
      throw new Error('CSRF token not found in the response headers');
    }


    const cookies = response.headers.get('set-cookie');
    let cleaned = ""
    // Check if cookies exist
    if (cookies) {
      // Split the cookies by commas (to handle multiple cookies in the Set-Cookie header)
      const cookieList = cookies.split(',');

      // List all cookies without the path attribute
      cookieList.forEach(cookie => {
        // Extract the name=value part, ignoring the attributes like path, domain, etc.
        const cookieNameValue = cookie.split(';')[0];
        cleaned = cleaned + cookieNameValue + ";"
        // Log the cookie name and value
      });
    } else {
      console.log('No cookies found in response.');
    }
    // const setCookieHeader = response.headers.get('set-cookie');


    return { csrfToken, cookies: cleaned,etag };
  } catch (error) {
    console.error('Error fetching CSRF token:', error);
    throw error;
  }
}

const SAP_BASE_URL = process.env.SAP_API ;

 async function makeSapRequest(url: string, method: string, payload: any,quationNumber:string): Promise<any>
  {
    const { csrfToken, cookies,etag } = await authGetCSRFToken(quationNumber);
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

    const response = await fetch(url, {
      method,
      headers,
      body: JSON.stringify(payload),
      redirect: 'follow'
    });
    console.log("Order Edit API ----------------",response)
    if (!response.ok) {
        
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


  export function SapLineItemEdit(payload:any){
            let url=SAP_BASE_URL+"sap/opu/odata/sap/API_SALES_ORDER_SRV/API_SALES_ORDER_SRV"; 
            return this.makeSapRequest(url,'POST',payload);
  }

  export async function editItemQuantitySAP(dto: EditQuotationItemDto) {
    console.log(dto)
    const url = `${SAP_BASE_URL}/A_SalesQuotationItem(SalesQuotation='${dto.SalesQuotation}',SalesQuotationItem='${dto.SalesQuotationItem}')`;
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
