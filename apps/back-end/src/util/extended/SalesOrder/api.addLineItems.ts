import { authGetCSRFToken } from "./api.createSo";
import { getSoDetails } from "./api.getSo";

export async function addLineItemsSoNumber(soNumber: string) {
    let url = process.env.SAP_API + "/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder";

    const { csrfToken, cookies, etag } = await authGetCSRFToken();
    const soDetails = (await getSoDetails(soNumber))?.d;
    console.log(soDetails);
    const reqBody = {

        "SalesOrder": soNumber,
        "SalesOrderItem": "000020",
        "Material": "202040703950",
        "RequestedQuantity": "50",
        "RequestedQuantityUnit": "EA",
        "ProductionPlant": "1001",
        "to_PricingElement": [
            {
                "ConditionType": "ZEWP",
                "ConditionRateValue": "14.00",
                "ConditionQuantity": "1",
                "ConditionQuantityUnit": "W"
            },
            {
                "ConditionType": "ZMDR",
                "ConditionRateValue": "14.50",
                "ConditionQuantity": "1",
                "ConditionQuantityUnit": "W"
            }
        ]
    }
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
        method: 'POST',
        body: JSON.stringify(reqBody)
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