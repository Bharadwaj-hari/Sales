import { HttpException, HttpStatus } from '@nestjs/common';

export async function createBusinessPartner(payload: any): Promise<any> {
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
    "BusinessPartnerCategory": "2",
    "BusinessPartnerGrouping": "ZSPT",
    "OrganizationBPName1": payload.customerName,
    "SearchTerm1": payload.searchTerm || payload.customerName,
    "Language": "EN",
    "to_BusinessPartnerAddress": {
      "results": [
        {
          "Country": "IN",
          "Region": payload.region,
          "PostalCode": payload.postalCode,
          "CityName": payload.city,
          "StreetName": payload.street,
          "HouseNumber": payload.houseNumber,
          "Language": "EN",
          "POBox": payload.poBox,
          "to_PhoneNumber": {
            "results": [
              {
                "PhoneNumber": payload.contactNo,
                "IsDefaultPhoneNumber": true
              }
            ]
          },
          "to_EmailAddress": {
            "results": [
              {
                "EmailAddress": payload.email,
                "IsDefaultEmailAddress": true
              }
            ]
          }
        }
      ]
    },
    "to_BusinessPartnerRole": {
      "results": [
        { "BusinessPartnerRole": "FLCU00" },
        { "BusinessPartnerRole": "FLCU01" },
        { "BusinessPartnerRole": "TR0818" },
        { "BusinessPartnerRole": "TR0705" },
        { "BusinessPartnerRole": "UKM000" }
      ]
    },
    "to_BusinessPartnerBank": {
      "results": [
        {
          "BankCountryKey": payload.bankCountryKey,
          "BankNumber": payload.bankNumber,
          "BankAccount": payload.bankAccount,
          "BankAccountName": payload.bankAccountName
        }
      ]
    },
    "to_BusinessPartnerTax": {
      "results": [
        {
          "BPTaxType": "IN3",
          "BPTaxNumber": payload.gstNo
        }
      ]
    },
    "to_Customer": {
      "CustomerAccountGroup": "ZSPT",
      "to_CustomerCompany": {
        "results": [
          {
            "CompanyCode": payload.companyCode,
            "ReconciliationAccount": payload.reconciliationAccount,
            "PaymentTerms": payload.paymentTerms
          }
        ]
      },
      "to_CustomerSalesArea": {
        "results": [
          {
            "SalesOrganization": payload.salesOrganization,
            "DistributionChannel": payload.distributionChannel,
            "Division": payload.division,
            "Currency": payload.currency,
            "CustomerPricingProcedure": payload.customerPricingProcedure,
            "DeliveryPriority": payload.deliveryPriority,
            "IncotermsClassification": payload.incotermsClassification,
            "CustomerPaymentTerms": payload.customerPaymentTerms,
            "ShippingCondition": payload.shippingCondition,
            "SalesGroup": payload.salesGroup,
            "SalesOffice": payload.salesOffice,
            "PriceListType": payload.priceListType,
            "SupplyingPlant": payload.supplyingPlant,
            "CustomerGroup": payload.customerGroup,
            "CustomerAccountAssignmentGroup": payload.customerAccountAssignmentGroup,
            "to_SalesAreaTax": {
              "results": payload.taxCategories.map(tax => ({
                "DepartureCountry": "IN",
                "CustomerTaxCategory": tax.category,
                "CustomerTaxClassification": tax.classification
              }))
            }
          }
        ]
      }
    }
  };

  const url = process.env.SAP_API + '/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner';

  console.log("SAP Business Partner Request Body:", JSON.stringify(body, null, 2));
  
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    redirect: 'follow'
  });

  console.log("Business Partner CREATE API Response Status:", response.status);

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
        message: 'SAP Business Partner creation failed',
        sapStatus: response.status,
        sapError: errorData,
        timestamp: new Date().toISOString()
      },
      HttpStatus.BAD_GATEWAY
    );
  }

  let responseData = await response.json();
  console.log("Business Partner Created Successfully:", responseData);
  
  return { response: responseData };
}

// CSRF Token function (similar to your existing one)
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