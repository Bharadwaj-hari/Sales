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
      throw new Error("SAP API credentials not found");
    }

    const base64Credentials = Buffer.from(`${username}:${password}`).toString("base64");

    const headers = new Headers({
      Authorization: `Basic ${base64Credentials}`,
      "x-csrf-token": csrfToken,
      "Content-Type": "application/json",
      Accept: "application/json",
      Cookie: cookies,
      "X-Requested-With": "XMLHttpRequest",
    });

    const requestData = { d: lcData };
    console.log("requestData", requestData);

    const url =
      process.env.SAP_API +
      `/sap/opu/odata/sap/ZODATA_SO_UPDATE_LC_SRV/so_update_lcSet(Sales_order='${salesOrder}')`;

    console.log("url", url);

    const response = await fetch(url, {
      method: "PUT",
      headers,
      body: JSON.stringify(requestData),
      credentials: "include",
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`HTTP error! status: ${response.status}, body: ${text}`);
    }

    // ✅ handle no content / empty body
    if (response.status === 204) {
      console.log("SAP responded with 204 No Content – update successful.");
      return { success: true };
    }

    const text = await response.text();
    if (!text) {
      console.log("SAP responded with empty body – treating as success.");
      return { success: true };
    }

    let responseData: any;
    try {
      responseData = JSON.parse(text);
    } catch (e) {
      console.warn("Non-JSON response from SAP:", text);
      responseData = text;
    }

    console.log("SAP response:", responseData);
    return responseData;
  } catch (error) {
    console.error("Error updating sales order LC:", error);
    throw error;
  }
}
