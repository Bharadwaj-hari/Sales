import { authGetCSRFToken } from "./api.createSo";

export async function updateSoDetailsR2R3(soNumber: string,status:string) {

    // blank for r2 in X and R3 will be blank
    let url = process.env.SAP_API + `/sap/opu/odata/sap/ZODATA_SO_RELEASE_SRV/SO_RELEASESet(Sales_order='${soNumber}',Status='${status}')`;
     console.log("url",url)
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
        method: 'PUT',
        body: JSON.stringify({}),
        headers
    })


    
    if (response.ok) {
        return {success:true,data:"so updated"}
    }
    else {
        let data=await response.json()
        console.log("there is error to get so", data)


        return null;
    }
}