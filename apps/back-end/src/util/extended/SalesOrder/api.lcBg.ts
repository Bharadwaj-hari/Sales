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

    const url = process.env.SAP_API+`/sap/opu/odata/sap/ZODATA_SO_UPDATE_LC_SRV/so_update_lcSet(Sales_order='${salesOrder}')`;

    const response = await fetch(url, {
      method: 'PUT',
      headers: headers,
      body: JSON.stringify(requestData),
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    // Strict JSON check - will throw if response is not JSON
    const responseData = await response.json();
    console.log(responseData);
    return responseData;

  } catch (error) {
    console.error('Error updating sales order LC:', error);
    throw error;
  }
}