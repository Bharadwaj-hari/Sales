import { HttpException, HttpStatus } from '@nestjs/common';

export async function CreateUserDto(data: any): Promise<any> {
  try {
    const details = data.details || data;
    const addresses = details.addresses || [];
    
    // Step 1: Create multiple ship-to parties using Promise.all
    console.log('Creating ship-to parties...');
    const shipToPartyResults = await createMultipleShipToParties(details, addresses);
    
    // Step 2: Create sold-to party
    console.log('Creating sold-to party...');
    const soldToPartyResult = await createSoldToParty(details, addresses);
    
    // Step 3: Link ship-to parties and bill-to party to sold-to party
    console.log('Linking partners...');
    const linkingResults = await linkPartnersToSoldToParty(
      soldToPartyResult,
      shipToPartyResults,
      details
    );
    
    return {
      status: 'success',
      message: 'All business partners created and linked successfully',
      soldToParty: soldToPartyResult,
      shipToParties: shipToPartyResults,
      linkingResults: linkingResults,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('Error in CreateUserDto:', error);
    throw new HttpException(
      {
        status: 'error',
        message: 'Failed to create business partners',
        error: error.message,
        timestamp: new Date().toISOString()
      },
      HttpStatus.INTERNAL_SERVER_ERROR
    );
  }
}

// Create multiple ship-to parties
async function createMultipleShipToParties(details: any, addresses: any[]): Promise<any[]> {
  const shipToCreationPromises = addresses.map(async (address, index) => {
    try {
      const shipToPayload = prepareShipToPayload(details, address, index);
      const result = await createShipToParty(shipToPayload);
      return {
        addressIndex: index,
        addressType: address.type,
        businessPartner: result.response,
        success: true
      };
    } catch (error) {
      return {
        addressIndex: index,
        addressType: address.type,
        error: error.message,
        success: false
      };
    }
  });

  return await Promise.all(shipToCreationPromises);
}

// Create sold-to party
async function createSoldToParty(details: any, addresses: any[]): Promise<any> {
  const primaryAddress = addresses.find(addr => addr.isPrimary) || addresses[0];
  const soldToPayload = prepareSoldToPayload(details, primaryAddress);
  
  return await createBusinessPartner(soldToPayload);
}

// Link all partners to sold-to party
async function linkPartnersToSoldToParty(
  soldToPartyResult: any,
  shipToPartyResults: any[],
  details: any
): Promise<any[]> {
  const soldToCustomerNumber = soldToPartyResult.response.Customer;
  const salesOrganization = details.salesOrganization || 'YOUR_DEFAULT_SALES_ORG';
  const distributionChannel = details.distributionChannel || 'YOUR_DEFAULT_DIST_CHANNEL';
  const division = details.division || 'YOUR_DEFAULT_DIVISION';

  const linkingPromises = [];

  // Link successful ship-to parties
  const successfulShipToParties = shipToPartyResults.filter(result => result.success);
  for (const shipToResult of successfulShipToParties) {
    const shipToCustomerNumber = shipToResult.businessPartner.Customer;
    
    // Link ship-to to sold-to (SP - Ship-to Party)
    const shipToLinkPayload = {
      Customer: soldToCustomerNumber,
      SalesOrganization: salesOrganization,
      DistributionChannel: distributionChannel,
      Division: division,
      PartnerFunction: 'SP', // Ship-to Party
      BPCustomerNumber: shipToCustomerNumber,
      PartnerCounter: '1',
      DefaultPartner: true
    };
    
    linkingPromises.push(createPartnerFunction(shipToLinkPayload));
  }

  // Link bill-to party (if different from sold-to)
  // For now, we'll link the sold-to party as bill-to party as well
  // You can modify this if you have separate bill-to party creation
  const billToLinkPayload = {
    Customer: soldToCustomerNumber,
    SalesOrganization: salesOrganization,
    DistributionChannel: distributionChannel,
    Division: division,
    PartnerFunction: 'BP', // Bill-to Party
    BPCustomerNumber: soldToCustomerNumber, // Same as sold-to for now
    PartnerCounter: '1',
    DefaultPartner: true
  };
  
  linkingPromises.push(createPartnerFunction(billToLinkPayload));

  // Link payer (usually same as sold-to)
  const payerLinkPayload = {
    Customer: soldToCustomerNumber,
    SalesOrganization: salesOrganization,
    DistributionChannel: distributionChannel,
    Division: division,
    PartnerFunction: 'PY', // Payer
    BPCustomerNumber: soldToCustomerNumber,
    PartnerCounter: '1',
    DefaultPartner: true
  };
  
  linkingPromises.push(createPartnerFunction(payerLinkPayload));

  return await Promise.all(linkingPromises);
}

// Prepare payload for ship-to party
function prepareShipToPayload(details: any, address: any, index: number): any {
  const taxCategories = address.taxDetails?.taxCategories || [];
  
  return {
    customerName: `${details.customerName} - ${address.type} ${index + 1}`,
    searchTerm: `${details.customerName.substring(0, 10)}_${address.type}_${index + 1}`,
    region: address.region || '',
    postalCode: address.postalCode || address.pinCode,
    city: address.city,
    street: address.streetName || address.address,
    houseNumber: address.houseNumber || '',
    poBox: address.poBox || '',
    contactNo: details.contactNo,
    email: details.email,
    bankCountryKey: details.bankCountryKey,
    bankNumber: details.bankNumber,
    bankAccount: details.bankAccount,
    bankAccountName: details.bankAccountName,
    gstNo: address.gstNumber || details.gstno?.[0],
    companyCode: details.companyCode || 'YOUR_DEFAULT_COMPANY_CODE',
    reconciliationAccount: details.reconciliationAccount,
    paymentTerms: details.paymentTerms,
    salesOrganization: details.salesOrganization || 'YOUR_DEFAULT_SALES_ORG',
    distributionChannel: details.distributionChannel || 'YOUR_DEFAULT_DIST_CHANNEL',
    division: details.division || 'YOUR_DEFAULT_DIVISION',
    currency: details.currency || 'INR',
    customerPricingProcedure: details.customerPricingProcedure || 'YOUR_DEFAULT_PRICING_PROC',
    deliveryPriority: details.deliveryPriority || 'YOUR_DEFAULT_PRIORITY',
    incotermsClassification: details.incotermsClassification || 'YOUR_DEFAULT_INCOTERMS',
    customerPaymentTerms: details.customerPaymentTerms || details.paymentTerms,
    shippingCondition: details.shippingCondition || 'YOUR_DEFAULT_SHIPPING_COND',
    salesGroup: details.salesGroup || 'YOUR_DEFAULT_SALES_GROUP',
    salesOffice: details.salesOffice || 'YOUR_DEFAULT_SALES_OFFICE',
    priceListType: details.priceListType || 'YOUR_DEFAULT_PRICE_LIST',
    supplyingPlant: details.supplyingPlant || 'YOUR_DEFAULT_PLANT',
    customerGroup: details.customerGroup || 'YOUR_DEFAULT_CUSTOMER_GROUP',
    customerAccountAssignmentGroup: details.customerAccountAssignmentGroup || 'YOUR_DEFAULT_ASSIGNMENT_GROUP',
    taxCategories: taxCategories,
    // Ship-to specific settings
    BusinessPartnerGrouping: 'ZSHT', // Ship-to party grouping
    CustomerAccountGroup: 'ZSHT' // Ship-to customer account group
  };
}

// Prepare payload for sold-to party
function prepareSoldToPayload(details: any, primaryAddress: any): any {
  const taxCategories = primaryAddress.taxDetails?.taxCategories || [];
  
  return {
    customerName: details.customerName,
    searchTerm: details.searchTerm || details.customerName,
    region: primaryAddress.region || '',
    postalCode: primaryAddress.postalCode || primaryAddress.pinCode,
    city: primaryAddress.city,
    street: primaryAddress.streetName || primaryAddress.address,
    houseNumber: primaryAddress.houseNumber || '',
    poBox: primaryAddress.poBox || '',
    contactNo: details.contactNo,
    email: details.email,
    bankCountryKey: details.bankCountryKey,
    bankNumber: details.bankNumber,
    bankAccount: details.bankAccount,
    bankAccountName: details.bankAccountName,
    gstNo: primaryAddress.gstNumber || details.gstno?.[0],
    companyCode: details.companyCode || 'YOUR_DEFAULT_COMPANY_CODE',
    reconciliationAccount: details.reconciliationAccount,
    paymentTerms: details.paymentTerms,
    salesOrganization: details.salesOrganization || 'YOUR_DEFAULT_SALES_ORG',
    distributionChannel: details.distributionChannel || 'YOUR_DEFAULT_DIST_CHANNEL',
    division: details.division || 'YOUR_DEFAULT_DIVISION',
    currency: details.currency || 'INR',
    customerPricingProcedure: details.customerPricingProcedure || 'YOUR_DEFAULT_PRICING_PROC',
    deliveryPriority: details.deliveryPriority || 'YOUR_DEFAULT_PRIORITY',
    incotermsClassification: details.incotermsClassification || 'YOUR_DEFAULT_INCOTERMS',
    customerPaymentTerms: details.customerPaymentTerms || details.paymentTerms,
    shippingCondition: details.shippingCondition || 'YOUR_DEFAULT_SHIPPING_COND',
    salesGroup: details.salesGroup || 'YOUR_DEFAULT_SALES_GROUP',
    salesOffice: details.salesOffice || 'YOUR_DEFAULT_SALES_OFFICE',
    priceListType: details.priceListType || 'YOUR_DEFAULT_PRICE_LIST',
    supplyingPlant: details.supplyingPlant || 'YOUR_DEFAULT_PLANT',
    customerGroup: details.customerGroup || 'YOUR_DEFAULT_CUSTOMER_GROUP',
    customerAccountAssignmentGroup: details.customerAccountAssignmentGroup || 'YOUR_DEFAULT_ASSIGNMENT_GROUP',
    taxCategories: taxCategories,
    // Sold-to specific settings
    BusinessPartnerGrouping: 'ZSPT', // Sold-to party grouping
    CustomerAccountGroup: 'ZSPT' // Sold-to customer account group
  };
}

// Your existing functions (keep them as they are)
async function createShipToParty(payload: any): Promise<any> {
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
    "BusinessPartnerGrouping": payload.BusinessPartnerGrouping || "ZSHT",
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
      "results": (payload.businessPartnerRoles || []).map(role => ({
        "BusinessPartnerRole": role
      }))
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
      "CustomerAccountGroup": payload.CustomerAccountGroup || "ZSHT",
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
                "CustomerTaxCategory": tax.CustomerTaxCategory || tax.category,
                "CustomerTaxClassification": tax.CustomerTaxClassification || tax.classification
              }))
            }
          }
        ]
      }
    }
  };

  const url = process.env.SAP_API + '/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner';

  console.log("SAP Ship-to Party Request Body:", JSON.stringify(body, null, 2));
  
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    redirect: 'follow'
  });

  console.log("Ship-to Party CREATE API Response Status:", response.status);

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
        message: 'SAP Ship-to Party creation failed',
        sapStatus: response.status,
        sapError: errorData,
        timestamp: new Date().toISOString()
      },
      HttpStatus.BAD_GATEWAY
    );
  }

  let responseData = await response.json();
  console.log("Ship-to Party Created Successfully:", responseData);
  
  return { response: responseData };
}

// Your existing createBusinessPartner function (for sold-to party)
async function createBusinessPartner(payload: any): Promise<any> {
  // This is your existing createBusinessPartner function
  // Use it for creating sold-to party
  return await createShipToParty(payload); // Reusing the same function with different grouping
}

// Your existing createPartnerFunction function
async function createPartnerFunction(payload: any): Promise<any> {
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

// CSRF Token function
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