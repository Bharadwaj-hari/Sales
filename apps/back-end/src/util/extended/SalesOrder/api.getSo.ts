import { authGetCSRFToken } from "./api.createSo";

export async function getSoDetails(soNumber: string) {
    let url = process.env.SAP_API + "/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder" + "('" + soNumber + "')"+"?$expand=to_Item";

    const { csrfToken, cookies, etag } = await authGetCSRFToken();

    const username = process.env.SAP_API_USERNAME;
    const password = process.env.SAP_API_PASSWORD;

    if (!username || !password) {
        throw new Error('SAP credentials not configured');
    }

    const base64Credentials = Buffer.from(`${username}:${password}`).toString('base64');
    const headers = {
        'Authorization': `Basic ${base64Credentials}`,
        'x-csrf-token': csrfToken,
        'Content-Type': 'application/json',
        'Cookie': cookies.replace("path=/", ""),
        'Accept': 'application/json'
    };


    let response = await fetch(url, {
        method: 'GET'
        , headers
    })

    if (response.ok && response.status == 200) {
        return response.json();
    }
    else {
        console.log("there is error to get so", response.json())
        return null;
    }
}