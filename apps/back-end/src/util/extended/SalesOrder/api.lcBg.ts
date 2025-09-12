import { authGetCSRFToken } from "./api.createSo";

export async function updateSalesOrderLCStrictJSON(
  salesOrder: string,
  lcData: {
    Lc_Number: string;
    Lc_Amount: string;
    Lc_currency: string;
    Lc_expiry: string;
  }
): Promise<any> {
  try {
    const { csrfToken, cookies } = await authGetCSRFToken();
    
    const username = process.env.SAP_API_USERNAME?.toString();
    const password = process.env.SAP_API_PASSWORD?.toString();
    
    if (!username || !password) {
      throw new Error('SAP API credentials not found');
    }

    const base64Credentials = btoa(`${username}:${password}`);

    const headers = new Headers({
      'Authorization': `Basic ${base64Credentials}`,
      'x-csrf-token': csrfToken,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Cookie': cookies,
      'X-Requested-With': 'XMLHttpRequest'
    });

    const requestData = {
      d: lcData
    };

    console.log('requestData',requestData)

    const url = process.env.SAP_API+`/sap/opu/odata/sap/ZODATA_SO_UPDATE_LC_SRV/so_update_lcSet(Sales_order='${salesOrder}')`;

    console.log('url',url);
   const response = await fetch(url, {
  method: 'PUT',
  headers: headers,
  body: JSON.stringify(requestData),
  credentials: 'include'
});

if (!response.ok) {
  const text = await response.text(); // capture raw SAP error if available
  throw new Error(`HTTP error! status: ${response.status}, body: ${text}`);
}

let responseData: any = null;

// Some SAP updates return 204 No Content (empty body)
if (response.status !== 204) {
  const text = await response.text();
  console.log('text',text);
  if (text) {
    try {
      responseData = JSON.parse(text);
    } catch (e) {
      console.warn("Non-JSON response from SAP:", text);
      responseData = text;
    }
  }
}

console.log("SAP response:", responseData);
return responseData;


  } catch (error) {
    console.error('Error updating sales order LC:', error);
    throw error;
  }
}