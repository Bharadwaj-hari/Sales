import { HttpException, HttpStatus } from '@nestjs/common';

export async function createPartnerFunction(payload: any): Promise<any> {
  const { csrfToken, cookies } = await authGetCSRFToken();
  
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

  const body = {
    "Customer": payload.Customer,
    "SalesOrganization": payload.SalesOrganization,
    "DistributionChannel": payload.DistributionChannel,
    "Division": payload.Division,
    "PartnerFunction": payload.PartnerFunction,
    "BPCustomerNumber": payload.BPCustomerNumber,
    "PartnerCounter": payload.PartnerCounter || "1",
    "DefaultPartner": payload.DefaultPartner || false
  };

  const url = process.env.SAP_API + 
    `/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_CustomerSalesArea` +
    `(Customer='${payload.Customer}',SalesOrganization='${payload.SalesOrganization}',` +
    `DistributionChannel='${payload.DistributionChannel}',Division='${payload.Division}')` +
    `/to_PartnerFunction`;

  console.log("SAP Partner Function Request Body:", JSON.stringify(body, null, 2));
  
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    redirect: 'follow'
  });

  console.log("Partner Function CREATE API Response Status:", response.status);

  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
      console.log("SAP Error Response:", errorData);
    } catch (e) {
      errorData = await response.text();
    }

    throw new HttpException(
      {
        status: 'error',
        message: 'SAP Partner Function creation failed',
        sapStatus: response.status,
        sapError: errorData,
        timestamp: new Date().toISOString()
      },
      HttpStatus.BAD_GATEWAY
    );
  }

  let responseData = await response.json();
  console.log("Partner Function Created Successfully:", responseData);
  
  return { response: responseData };
}



// CSRF Token function (same as before)
async function authGetCSRFToken(): Promise<{ csrfToken: string; cookies: string; etag?: string }> {
  const username = process.env.SAP_API_USERNAME;
  const password = process.env.SAP_API_PASSWORD;

  if (!username || !password) {
    throw new Error('SAP credentials not configured');
  }

  const base64Credentials = Buffer.from(`${username}:${password}`).toString('base64');
  
  const url = process.env.SAP_API + '/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner';
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Basic ${base64Credentials}`,
      'x-csrf-token': 'fetch'
    }
  });

  if (!response.ok) {
    throw new HttpException(
      {
        status: 'error',
        message: 'Failed to get CSRF token from SAP',
        sapStatus: response.status,
        timestamp: new Date().toISOString()
      },
      HttpStatus.BAD_GATEWAY
    );
  }

  const csrfToken = response.headers.get('x-csrf-token');
  const cookies = response.headers.get('set-cookie') || '';

  if (!csrfToken) {
    throw new Error('CSRF token not received from SAP');
  }

  return { csrfToken, cookies };
}