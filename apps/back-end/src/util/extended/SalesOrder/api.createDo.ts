
import { API_ROUTES } from "../api.constant";
import * as xml2js from 'xml2js';
import { authGetCSRFToken } from "./api.createSo";
export const createDoFromSAP = async (data: any) => {

    const endpoint = API_ROUTES.DO.CREATE_DO
    let username = process.env.SAP_API_USERNAME?.toString();
    let password = process.env.SAP_API_PASSWORD?.toString();
    const { csrfToken, cookies } = await authGetCSRFToken();
    const base64Credentials = btoa(`${username}:${password}`);

    const myHeaders = new Headers();
    myHeaders.append("key", process.env.BASE_KEY || '');
    myHeaders.append("x-csrf-token", csrfToken); // CSRF token fetch request
    myHeaders.append("Content-Type", "application/json");
    myHeaders.append("Authorization", `Basic ${base64Credentials}`);
    myHeaders.append("Cookie", cookies.replace("path=/", ""))

    const options = {
        method: "POST",
        headers: myHeaders,
        body: JSON.stringify(data),
    }

    const response = await fetch(endpoint, options);
    console.log(endpoint, "this is DO endpoint");
    console.log(data, "this is payload");
    console.log(response, "this is response");
    console.log(csrfToken, "this is csrf token");

    const xmlResponse = await response.text();
    const parser = new xml2js.Parser({ explicitArray: false, mergeAttrs: true }); // Optimize parsing
    const result = await parser.parseStringPromise(xmlResponse);
    console.log(result)
    console.log(result.entry.content)
    // Safely extract DeliveryDoc
    const donumber = result?.entry?.content?.['m:properties']?.['d:DeliveryDoc'] || null;
    console.log(donumber)
    return donumber;

}

export const getDoFromSAP = async (soNumber: string) => {

    const endpoint = API_ROUTES.DO.GET_DO(soNumber);
    let username = process.env.SAP_API_USERNAME?.toString();
    let password = process.env.SAP_API_PASSWORD?.toString();
    const { csrfToken, cookies } = await authGetCSRFToken();
    const base64Credentials = btoa(`${username}:${password}`);

    const myHeaders = new Headers();
    myHeaders.append("key", process.env.BASE_KEY || '');
    myHeaders.append("x-csrf-token", csrfToken); // CSRF token fetch request
    myHeaders.append("Content-Type", "application/json");
    // myHeaders.append("Accept", "application/json");
    myHeaders.append("Authorization", `Basic ${base64Credentials}`);
    myHeaders.append("Cookie", cookies.replace("path=/", ""))
    const options = {
        method: "GET",
        headers: myHeaders,
    }

    const response = await fetch(endpoint, options);
    const data = await response.json();
    return data.d.results

}