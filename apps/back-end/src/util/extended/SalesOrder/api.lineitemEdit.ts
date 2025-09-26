import { authGetCSRFToken } from "./api.createSo";

export async function EditLineItems(payload: { SalesOrder: string; SalesOrderItem: string; RequestedQuantity: string }) {
  const SAP_BASE_URL = process.env.SAP_API;
  const url = `${SAP_BASE_URL}/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrderItem(SalesOrder='${payload.SalesOrder}',SalesOrderItem='${payload.SalesOrderItem}')`;

  console.log('payload coming to update quantity',payload);
  // Get CSRF token and cookies
  const { csrfToken, cookies } = await authGetCSRFToken();

  const username = process.env.SAP_API_USERNAME;
  const password = process.env.SAP_API_PASSWORD;
  if (!username || !password) throw new Error('SAP credentials not configured');

  const base64Credentials = Buffer.from(`${username}:${password}`).toString('base64');

  const headers = {
    'Authorization': `Basic ${base64Credentials}`,
    'x-csrf-token': csrfToken,
    'Content-Type': 'application/json',
    'Cookie': cookies.replace("path=/", ""),
    'Accept': 'application/json',
  };

  // SAP expects PATCH for line item quantity update
  const response = await fetch(url, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ RequestedQuantity: payload.RequestedQuantity })
  });

    const rawText = await response.text(); // always read response
  let parsed: any = rawText;
  console.log('parsed',parsed);

  if (!response.ok) {
    const text = await response.text(); // read raw response
    try {
      const data = JSON.parse(text);
      throw new Error(JSON.stringify(data));
    } catch {
      throw new Error(`SAP returned non-JSON response: ${text}`);
    }
  }

  return { success: true };
}
