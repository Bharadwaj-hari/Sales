import * as xml2js from 'xml2js';
import { API_ROUTES } from '../api.constant';
import { EditQuotationHeaderDto, EditQuotationItemDto, EditQuotationPartnerDto } from '../../../modules/order/dto/edit.so.dto';
import { HttpException, HttpStatus } from '@nestjs/common';


export async function authGetCSRFToken(): Promise<{ csrfToken: string, etag:string,cookies: string }> {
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
    let url=process.env.SAP_API+"/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder"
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

 export async function createSaleSOrder(  payload: any): Promise<any>
  {
    const { csrfToken, cookies,etag } = await authGetCSRFToken();
    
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
     //let products:any=await fetch(API_ROUTES.GET_MATERIAL_PRICE_INFO.GET_PRICE,{method:"GET"});
    //console.log(products)
    let products=null;
   
    let items=payload.to_Item.map((v)=>{

          let product=products?.find((v2)=>v2.Material==v.Material)[0];
          return {
            "Material": product?.Material ||"200400995400" ,
            "RequestedQuantity": v.RequestedQuantity||"2",
            "RequestedQuantityUnit": "EA",
            "ProductionPlant": '1015',
            "to_PricingElement": [
                {
                    "ConditionType": product?.Condition_Type ||"ZEWP",
                    "ConditionRateValue":product?.Amount     || "14.00",  //Fixed
                    "ConditionQuantity": "1",
                    "ConditionQuantityUnit": "W"
                },
                {
                    "ConditionType": "ZMDR",
                    "ConditionRateValue": v.Amount, //Flexible
                    "ConditionQuantity": "1",
                    "ConditionQuantityUnit": "W"
                }
            ]
        }  
    })
    
    let body={
    "SalesOrderType": "ZTES",
    "SalesOrganization": "IN01",
    "DistributionChannel": "DI",
    "OrganizationDivision": "CD",
    "SalesGroup": "A01",
    "SalesOffice": "I001",
    "SoldToParty": payload.SoldToParty,
    //"PurchaseOrderByShipToParty": payload.PurchaseOrderByShipToParty,
    "SDDocumentReason": "A01",
    "PurchaseOrderByCustomer": "TEST",
    "CustomerPurchaseOrderDate": `${payload.CustomerPurchaseOrderDate}T00:00:00`,
    "TransactionCurrency": "INR",
    "PricingDate":`${payload.CustomerPurchaseOrderDate}T00:00:00`,
    "RequestedDeliveryDate": `${payload.RequestedDeliveryDate}T00:00:00`,
    "ShippingCondition": "01",
    "CompleteDeliveryIsDefined": false,
    "IncotermsClassification": `${payload.IncotermsClassification}`,
    "CustomerPaymentTerms":`Z001`,
    "PriceListType": "01",
    "to_Item": [
         ...items
    ],
    "to_Partner": [
        {
            "PartnerFunction": "VE",
            "Customer": "4000076"
        },
         {
            "PartnerFunction": "SH",
            "Customer": payload.PurchaseOrderByShipToParty
        }
    ]

    }



   let url=process.env.SAP_API+API_ROUTES.SALES_ORDER.GET

    console.log("this.is sap so req body",body);
    const response = await fetch(url, {
      method:"POST",
      headers,
      body: JSON.stringify(body),
      redirect: 'follow'
    });
    console.log("Order CREATE API ----------------",response)
    if (!response.ok) {
      let responseD=await response.json();
      console.log(responseD);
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
    let responseD=await response.json();
    
    return {response:responseD};
  }

  
