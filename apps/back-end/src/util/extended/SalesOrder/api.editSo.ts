import { API_ROUTES } from "../api.constant";
import { authGetCSRFToken } from "../api.csrftoken";
import * as xml2js from 'xml2js';

export const editSoFromSap = async (data: any) => {
    
    const endpoint = API_ROUTES.SALES_ORDER.EDIT;
    let username = process.env.SAP_API_USERNAME?.toString();
    let password = process.env.SAP_API_PASSWORD?.toString();
    const base64Credentials = btoa(`${username}:${password}`);
    const { csrfToken, cookies } = await authGetCSRFToken();
    const headers = new Headers();
    headers.append("key", process.env.BASE_KEY);
    headers.append("x-csrf-token", `${csrfToken}`);
    headers.append("Cookie", cookies.replace("path=/", ""))

    headers.append("Content-Type", "application/json");
    headers.append("Authorization", `Basic ${base64Credentials}`);
    const options = {
        method: "POST",
        headers: headers,
        body: JSON.stringify(data),
    }
    const response = await fetch(endpoint, options);
    const xmlResponse = await response.text();
    console.log(xmlResponse, "this is XML response");

    const parser = new xml2js.Parser({ explicitArray: false, ignoreAttrs: true });
    const result = await parser.parseStringPromise(xmlResponse);
    console.log(result, "this is result");

    const salesOrderData = result?.entry?.content?.["m:properties"];
    if (!salesOrderData) {
        throw new Error("Sales order data not found in response.");
    }

    const salesOrderNumber = salesOrderData["d:SalesOrder"];
    return salesOrderNumber
}