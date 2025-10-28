import { HttpException, HttpStatus } from '@nestjs/common';

export async function createShiptoParty(payload: any): Promise<any> {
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

  // Extract details from the payload
  const details = payload.details || {};
  const addresses = details.addresses || [];
  const primaryAddress = addresses.find(addr => addr.isPrimary) || addresses[0] || {};

  // Map tax categories from the address
  const taxCategories = primaryAddress.taxDetails?.taxCategories || [];

  // Prepare address results array for multiple addresses
  const addressResults = addresses.map(address => ({
    "Country": address.country === "India" ? "IN" : address.country,
    "Region": address.region || "",
    "PostalCode": address.postalCode || address.pinCode,
    "CityName": address.city,
    "StreetName": address.streetName || address.address,
    "HouseNumber": address.houseNumber || "",
    "Language": details.language || "EN",
    "POBox": address.poBox || "",
    "to_PhoneNumber": {
      "results": [
        {
          "PhoneNumber": details.contactNo,
          "IsDefaultPhoneNumber": true
        }
      ]
    },
    "to_EmailAddress": {
      "results": [
        {
          "EmailAddress": details.email,
          "IsDefaultEmailAddress": true
        }
      ]
    }
  }));

  const body = {
    "BusinessPartnerCategory": details.businessPartnerCategory || "2",
    "BusinessPartnerGrouping": details.businessPartnerGrouping || "ZSHT",
    "OrganizationBPName1": details.customerName,
    "SearchTerm1": details.searchTerm || details.customerName,
    "Language": details.language || "EN",
    "to_BusinessPartnerAddress": {
      "results": addressResults
    },
    "to_BusinessPartnerRole": {
      "results": (details.businessPartnerRoles || []).map(role => ({
        "BusinessPartnerRole": role
      }))
    },
    "to_BusinessPartnerBank": {
      "results": [
        {
          "BankCountryKey": details.bankCountryKey,
          "BankNumber": details.bankNumber,
          "BankAccount": details.bankAccount,
          "BankAccountName": details.bankAccountName
        }
      ]
    },
    "to_BusinessPartnerTax": {
      "results": (details.gstno || []).map(gst => ({
        "BPTaxType": "IN3",
        "BPTaxNumber": gst
      }))
    },
    "to_Customer": {
      "CustomerAccountGroup": "ZSPT",
      "to_CustomerCompany": {
        "results": [
          {
            "CompanyCode": details.companyCode || "YOUR_DEFAULT_COMPANY_CODE", // You might need to add this to your payload
            "ReconciliationAccount": details.reconciliationAccount,
            "PaymentTerms": details.paymentTerms
          }
        ]
      },
      "to_CustomerSalesArea": {
        "results": [
          {
            "SalesOrganization": details.salesOrganization || "YOUR_DEFAULT_SALES_ORG", // You might need to add this to your payload
            "DistributionChannel": details.distributionChannel || "YOUR_DEFAULT_DIST_CHANNEL", // You might need to add this to your payload
            "Division": details.division || "YOUR_DEFAULT_DIVISION", // You might need to add this to your payload
            "Currency": details.currency || "INR", // You might need to add this to your payload
            "CustomerPricingProcedure": details.customerPricingProcedure || "YOUR_DEFAULT_PRICING_PROC", // You might need to add this to your payload
            "DeliveryPriority": details.deliveryPriority || "YOUR_DEFAULT_PRIORITY", // You might need to add this to your payload
            "IncotermsClassification": details.incotermsClassification || "YOUR_DEFAULT_INCOTERMS", // You might need to add this to your payload
            "CustomerPaymentTerms": details.customerPaymentTerms || details.paymentTerms,
            "ShippingCondition": details.shippingCondition || "YOUR_DEFAULT_SHIPPING_COND", // You might need to add this to your payload
            "SalesGroup": details.salesGroup || "YOUR_DEFAULT_SALES_GROUP", // You might need to add this to your payload
            "SalesOffice": details.salesOffice || "YOUR_DEFAULT_SALES_OFFICE", // You might need to add this to your payload
            "PriceListType": details.priceListType || "YOUR_DEFAULT_PRICE_LIST", // You might need to add this to your payload
            "SupplyingPlant": details.supplyingPlant || "YOUR_DEFAULT_PLANT", // You might need to add this to your payload
            "CustomerGroup": details.customerGroup || "YOUR_DEFAULT_CUSTOMER_GROUP", // You might need to add this to your payload
            "CustomerAccountAssignmentGroup": details.customerAccountAssignmentGroup || "YOUR_DEFAULT_ASSIGNMENT_GROUP", // You might need to add this to your payload
            "to_SalesAreaTax": {
              "results": taxCategories.map(tax => ({
                "DepartureCountry": "IN",
                "CustomerTaxCategory": tax.CustomerTaxCategory,
                "CustomerTaxClassification": tax.CustomerTaxClassification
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

// CSRF Token function (keep this as is)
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

// Helper function to call the API with your specific payload structure
export async function createShiptoPartyFromRequest(requestData: any): Promise<any> {
  try {
    // Extract the details from the request data
    const payload = requestData.details || requestData;
    
    // Call the main function with the payload
    const result = await createShiptoParty(payload);
    
    return result;
  } catch (error) {
    console.error('Error creating shipto party:', error);
    throw error;
  }
}