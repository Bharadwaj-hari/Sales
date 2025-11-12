import { HttpException, HttpStatus } from '@nestjs/common';

// =============================
// DEFAULT VALUES
// =============================
const DEFAULT_VALUES = {
  businessPartnerCategory: '2',
  language: 'EN',
  country: 'IN',
  businessPartnerRoles: ['FLCU00', 'FLCU01', 'TR0818', 'TR0705', 'UKM000'],

  companyCode: 'IN01',
  reconciliationAccount: '10190000',
  paymentTerms: 'Z001',

  salesOrganization: 'IN01',
  distributionChannel: 'DT',
  division: 'CD',
  currency: 'INR',
  customerPricingProcedure: '1',
  deliveryPriority: '02',
  incotermsClassification: 'CIF',
  customerPaymentTerms: 'Z001',
  shippingCondition: '01',
  priceListType: '01',
  supplyingPlant: '1001',
  customerGroup: '01',
  customerAccountAssignmentGroup: '01',

  soldToGrouping: 'ZSPT',
  shipToGrouping: 'ZSHT',

  transportZones: {
    '33': 'ZIN0000061', // Chennai
    '29': 'ZIN0000062', // Bangalore
    '07': 'ZIN0000063', // Delhi
    '27': 'ZIN0000064', // Mumbai
  },
  defaultTransportZone: 'ZIN0000061',
};

// =============================
// MAIN DTO
// =============================
export async function CreateUserDto(data: any): Promise<any> {
  try {
    const details = data.details || data;
    const addresses = details.addresses || [];

    if (addresses.length === 0)
      throw new Error('At least one address is required');

    console.log('Starting BP creation: Ship-to → Sold-to → Link');

    // Step 1: Create Ship-to Parties
    const shipToResults = await createMultipleShipToParties(details, addresses);

    // Step 2: Create Sold-to Party
    const primaryAddress = addresses.find((a) => a.isPrimary) || addresses[0];
    const soldToResult = await createSoldToParty(details, primaryAddress);

    // Step 3: Link Partners
    const linkingResults = await linkPartnersToSoldToParty(
      soldToResult,
      shipToResults,
      details,
    );
    console.log('linkingResults', {
      status: 'success',
      message: 'All BPs created and linked',
      soldToParty: soldToResult.response?.d?.BusinessPartner,
      shipToParties: shipToResults.map((data) => data.d?.BusinessPartner),
      linkingResults,
      timestamp: new Date().toISOString(),
    });
    return {
      status: 'success',
      message: 'All BPs created and linked',
      soldToParty: soldToResult.response,
      shipToParties: shipToResults,
      linkingResults,
      timestamp: new Date().toISOString(),
    };
  } catch (error: any) {
    console.error('CreateUserDto Error:', error);
    throw new HttpException(
      {
        status: 'error',
        message: 'Failed to create business partners',
        error: error.message,
        timestamp: new Date().toISOString(),
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

// =============================
// TAX CLASSIFICATIONS
// =============================
function getTaxClassifications(taxSettings: any = {}): any[] {
  const { hasTDS = false, hasTCS = false } = taxSettings;

  const classifications: any = {
    JOIG: hasTCS ? '1' : '0',
    JOCG: hasTCS ? '1' : '0',
    JOUG: hasTCS ? '1' : '0',
    JOSG: hasTCS ? '1' : '0',
    JTC1: hasTCS ? '1' : '0',
    JTC2: hasTCS ? '1' : '0',
  };

  const categories = [
    {
      CustomerTaxCategory: 'JOIG',
      CustomerTaxClassification: classifications.JOIG,
    },
    {
      CustomerTaxCategory: 'JOCG',
      CustomerTaxClassification: classifications.JOCG,
    },
    {
      CustomerTaxCategory: 'JOUG',
      CustomerTaxClassification: classifications.JOUG,
    },
    {
      CustomerTaxCategory: 'JOSG',
      CustomerTaxClassification: classifications.JOSG,
    },
  ];

  if (hasTDS) {
    categories.push(
      { CustomerTaxCategory: 'JTC1', CustomerTaxClassification: '2' },
      { CustomerTaxCategory: 'JTC2', CustomerTaxClassification: '2' },
    );
  } else if (hasTCS) {
    categories.push(
      { CustomerTaxCategory: 'JTC1', CustomerTaxClassification: '0' },
      { CustomerTaxCategory: 'JTC2', CustomerTaxClassification: '0' },
    );
  }

  return categories;
}

// =============================
// GST LOGIC
// =============================
function getGSTNumber(gstNo: string = ''): string {
  return gstNo && gstNo.length === 15 ? gstNo : 'UNREGISTERED';
}

// =============================
// TRANSPORT ZONE
// =============================
function getTransportZone(region: string = ''): string {
  return (
    DEFAULT_VALUES.transportZones[region] || DEFAULT_VALUES.defaultTransportZone
  );
}

// =============================
// CREATE MULTIPLE SHIP-TO
// =============================
async function createMultipleShipToParties(
  details: any,
  addresses: any[],
): Promise<any[]> {
  const promises = addresses.map(async (addr, idx) => {
    try {
      const payload = prepareShipToPayload(details, addr, idx);
      const result = await createBusinessPartner(payload);
      return {
        index: idx,
        type: addr.type,
        businessPartner: result.response,
        bp: result.bp,
        customer: result.customer,
        success: true,
      };
    } catch (error: any) {
      return {
        index: idx,
        type: addr.type,
        error: error.message,
        success: false,
      };
    }
  });
  return Promise.all(promises);
}

// =============================
// CREATE SOLD-TO
// =============================
async function createSoldToParty(
  details: any,
  primaryAddress: any,
): Promise<any> {
  const payload = prepareSoldToPayload(details, primaryAddress);
  const result = await createBusinessPartner(payload);
  return result; // { response, bp, customer }
}
function convertToAspNetDate(dateString) {
  // Parse the input date (assumes UTC midnight if no time is specified)
  const date = new Date(dateString);

  // Get the timestamp in milliseconds
  const timestamp = date.getTime();

  // Return the formatted string
  return `\/Date(${timestamp})\/`;
}
export async function createCustomerPan({
  customer,
  panNo,
  creditSegment,
  creditLimit,
  currency,
  limitValidDate,
  limitRule,
}: {
  customer: string;
  panNo: string;
  creditSegment: string;
  creditLimit: string;
  currency: string;
  limitValidDate: string; // Example: "/Date(1830192000000)/"
  limitRule: string;
}) {
  const url = `${process.env.SAP_API}/sap/opu/odata/sap/ZODATA_PAN_BUSP_SRV/CustomerPanSet`;

  // Encode SAP Basic Auth
  const auth = Buffer.from(
    `${process.env.SAP_API_USERNAME}:${process.env.SAP_API_PASSWORD}`,
  ).toString('base64');

  const { csrfToken, cookies } = await authGetCSRFToken();

  const payload = {
    d: {
      Customer: customer,
      PanNo: panNo,
      CreditSegment: creditSegment,
      CreditLimit: creditLimit,
      Currency: currency,
      LimitValidDate: convertToAspNetDate(limitValidDate),
      LimitRule: limitRule,
    },
  };

  const headers = {
    Authorization: `Basic ${auth}`,
    'x-csrf-token': csrfToken,
    'Content-Type': 'application/json',
    Cookie: cookies.replace(/path=\/,?/g, '').trim(),
    Accept: 'application/json',
  };

  console.log('Posting Customer PAN payload to SAP...');
  console.log(JSON.stringify(payload, null, 2));

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('SAP Error:', errorText);
    throw new Error(
      `SAP API failed: ${response.status} ${response.statusText}`,
    );
  }

  const data = await response.json();
  console.log('SAP Response:', JSON.stringify(data, null, 2));
  return data;
}

// =============================
// LINK PARTNERS
// =============================
async function linkPartnersToSoldToParty(
  soldToResult: any,
  shipToResults: any[],
  details: any,
): Promise<any[]> {
  const soldToCustomer = soldToResult.customer;
  const salesOrg =
    details.salesOrganization || DEFAULT_VALUES.salesOrganization;
  const distChannel =
    details.distributionChannel || DEFAULT_VALUES.distributionChannel;
  const division = details.division || DEFAULT_VALUES.division;

  const results: any[] = [];

  // Helper to check if partner function already exists
  const exists = async (
    partnerFunction: string,
    bpCustomerNumber: string,
  ): Promise<boolean> => {
    const url =
      `${process.env.SAP_API}/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_CustomerSalesArea` +
      `(Customer='${soldToCustomer}',SalesOrganization='${salesOrg}',` +
      `DistributionChannel='${distChannel}',Division='${division}')/to_PartnerFunction` +
      `?$filter=PartnerFunction eq '${partnerFunction}' and BPCustomerNumber eq '${bpCustomerNumber}'`;

    const { csrfToken, cookies } = await authGetCSRFToken();
    const auth = Buffer.from(
      `${process.env.SAP_API_USERNAME}:${process.env.SAP_API_PASSWORD}`,
    ).toString('base64');

    const headers = {
      Authorization: `Basic ${auth}`,
      'x-csrf-token': csrfToken,
      Cookie: cookies.replace(/path=\/,?/g, '').trim(),
      Accept: 'application/json',
    };

    const response = await fetch(url, { method: 'GET', headers });
    if (!response.ok) return false; // Assume doesn't exist on error

    const data = await response.json();
    const count = data.d?.results?.length || 0;
    return count > 0;
  };

  // ---- 1. SHIP-TO (SH): Comma-separated, check if any exist ----
  const successfulShipTos = shipToResults
    .filter((r) => r.success)
    .map((r) => r.customer);

  if (successfulShipTos.length > 0) {
    const successfulShipTos = shipToResults
      .filter((r) => r.success)
      .map((r) => r.customer);

    for (const shipToCustomer of successfulShipTos) {
      const shExists = await exists('SH', shipToCustomer);

      if (!shExists) {
        const shPayload = {
          Customer: soldToCustomer,
          SalesOrganization: salesOrg,
          DistributionChannel: distChannel,
          Division: division,
          PartnerFunction: 'SH',
          BPCustomerNumber: shipToCustomer,
          PartnerCounter: '3',
          DefaultPartner: false,
        };

        console.log(`Creating SH for ${shipToCustomer}...`);
        try {
          const shResult = await createPartnerFunction(shPayload);
          results.push({
            type: 'SH',
            customer: shipToCustomer,
            result: shResult,
          });
        } catch (error: any) {
          if (error.message.includes('multiple times')) {
            console.log(`SH for ${shipToCustomer} already exists - skipping`);
            results.push({
              type: 'SH',
              customer: shipToCustomer,
              skipped: true,
            });
          } else {
            throw error;
          }
        }
      } else {
        console.log(`SH for ${shipToCustomer} already exists - skipping`);
        results.push({ type: 'SH', customer: shipToCustomer, skipped: true });
      }
    }
  }

  // ---- 2. BILL-TO (BP): Single, check existence ----
  const bpExists = await exists('BP', soldToCustomer);
  if (!bpExists) {
    const bpPayload = {
      Customer: soldToCustomer,
      SalesOrganization: salesOrg,
      DistributionChannel: distChannel,
      Division: division,
      PartnerFunction: 'BP',
      BPCustomerNumber: soldToCustomer,
      PartnerCounter: '1',
      DefaultPartner: true,
    };

    console.log('Creating BP...');
    try {
      const bpResult = await createPartnerFunction(bpPayload);
      results.push({ type: 'BP', result: bpResult?.d?.BusinessPartner });
    } catch (error: any) {
      if (error.message.includes('multiple times')) {
        console.log('BP already exists - skipping');
        results.push({ type: 'BP', skipped: true });
      } else {
        throw error;
      }
    }
  } else {
    console.log('BP already exists - skipping');
    results.push({ type: 'BP', skipped: true });
  }

  // ---- 3. PAYER (PY): Single, check existence ----
  const pyExists = await exists('PY', soldToCustomer);
  if (!pyExists) {
    const pyPayload = {
      Customer: soldToCustomer,
      SalesOrganization: salesOrg,
      DistributionChannel: distChannel,
      Division: division,
      PartnerFunction: 'PY',
      BPCustomerNumber: soldToCustomer,
      PartnerCounter: '1',
      DefaultPartner: true,
    };

    console.log('Creating PY...');
    try {
      const pyResult = await createPartnerFunction(pyPayload);
      results.push({ type: 'PY', result: pyResult });
    } catch (error: any) {
      if (error.message.includes('multiple times')) {
        console.log('PY already exists - skipping');
        results.push({ type: 'PY', skipped: true });
      } else {
        throw error;
      }
    }
  } else {
    console.log('PY already exists - skipping');
    results.push({ type: 'PY', skipped: true });
  }

  let panNumber = details.metadata?.localInformation.panNo;
  await createCustomerPan({
    customer: soldToCustomer,
    panNo: panNumber,
    creditSegment: details.metadata?.creditSegment,
    creditLimit: '0.01',
    currency: details.metadata?.currency,
    limitValidDate: details.metadata?.localInformation.validDate,
    limitRule: details.metadata?.rule,
  });

  return results;
}

// =============================
// PREPARE SHIP-TO PAYLOAD
// =============================
function prepareShipToPayload(details: any, address: any, index: number): any {
  const taxCategories = getTaxClassifications(
    address.taxSettings || details.taxSettings,
  );
  const transportZone = getTransportZone(details?.gstNo.slice(0, 2));

  return {
    customerName: `${details.customerName} - ${address.type} ${index + 1}`,
    searchTerm:
      `${(details.customerName || '').substring(0, 10)}_${address.type}_${index + 1}`.toUpperCase(),
    region: address.region || '',
    postalCode: address.postalCode || address.pinCode || '',
    city: address.city || '',
    street: address.streetName || address.address || '',
    houseNumber: '1',
    poBox: address.poBox || address.postalCode || address.pinCode || '',
    contactNo: details.contactNo || '',
    email: details.email || '',
    gstNo: getGSTNumber(address.gstNumber || details.gstno?.[index]),

    // Bank
    bankCountryKey: details.bankCountryKey,
    bankNumber: details.bankNumber,
    bankAccount: details.bankAccount,
    bankAccountName: details.bankAccountName,

    transportZone,

    // Defaults
    businessPartnerCategory: DEFAULT_VALUES.businessPartnerCategory,
    language: DEFAULT_VALUES.language,
    country: DEFAULT_VALUES.country,
    businessPartnerRoles: DEFAULT_VALUES.businessPartnerRoles,
    companyCode: details.companyCode || DEFAULT_VALUES.companyCode,
    reconciliationAccount: DEFAULT_VALUES.reconciliationAccount,
    paymentTerms: DEFAULT_VALUES.paymentTerms,
    salesOrganization:
      details.salesOrganization || DEFAULT_VALUES.salesOrganization,
    distributionChannel: DEFAULT_VALUES.distributionChannel,
    division: DEFAULT_VALUES.division,
    currency: DEFAULT_VALUES.currency,
    customerPricingProcedure: DEFAULT_VALUES.customerPricingProcedure,
    deliveryPriority: DEFAULT_VALUES.deliveryPriority,
    incotermsClassification: DEFAULT_VALUES.incotermsClassification,
    customerPaymentTerms: DEFAULT_VALUES.customerPaymentTerms,
    shippingCondition: DEFAULT_VALUES.shippingCondition,
    salesGroup: details.salesGroup || 'A01',
    salesOffice: details.salesOffice || 'I001',
    priceListType: DEFAULT_VALUES.priceListType,
    supplyingPlant: details.supplyingPlant || DEFAULT_VALUES.supplyingPlant,
    customerGroup: DEFAULT_VALUES.customerGroup,
    customerAccountAssignmentGroup:
      DEFAULT_VALUES.customerAccountAssignmentGroup,
    taxCategories,

    BusinessPartnerGrouping: DEFAULT_VALUES.shipToGrouping,
    CustomerAccountGroup: DEFAULT_VALUES.shipToGrouping,
  };
}

// =============================
// PREPARE SOLD-TO PAYLOAD
// =============================
function prepareSoldToPayload(details: any, primaryAddress: any): any {
  const taxCategories = getTaxClassifications(details.taxSettings);
  const transportZone = getTransportZone(primaryAddress.gstNo.slice(0, 2));

  return {
    customerName: details.customerName || 'VIki',
    searchTerm: details.searchTerm || '11',
    region: primaryAddress.region || '33',
    postalCode: primaryAddress.postalCode || primaryAddress.pinCode || '600031',
    city: primaryAddress.city || 'Chennai',
    street:
      primaryAddress.streetName ||
      primaryAddress.address ||
      '6 Dhanammal Street',
    houseNumber: '1',
    poBox:
      primaryAddress.poBox ||
      primaryAddress.postalCode ||
      primaryAddress.pinCode ||
      '600031',
    contactNo: details.contactNo || '98989992134',
    email: details.email || 'darshan@yopmail.com',
    gstNo: getGSTNumber(primaryAddress.gstNumber || details.gstno?.[0]),

    // Bank: EMPTY for sold-to
    bankResults: [],

    transportZone,

    // Defaults
    businessPartnerCategory: DEFAULT_VALUES.businessPartnerCategory,
    language: DEFAULT_VALUES.language,
    country: DEFAULT_VALUES.country,
    businessPartnerRoles: DEFAULT_VALUES.businessPartnerRoles,
    companyCode: DEFAULT_VALUES.companyCode,
    reconciliationAccount: DEFAULT_VALUES.reconciliationAccount,
    paymentTerms: DEFAULT_VALUES.paymentTerms,
    salesOrganization: DEFAULT_VALUES.salesOrganization,
    distributionChannel: DEFAULT_VALUES.distributionChannel,
    division: DEFAULT_VALUES.division,
    currency: DEFAULT_VALUES.currency,
    customerPricingProcedure: DEFAULT_VALUES.customerPricingProcedure,
    deliveryPriority: DEFAULT_VALUES.deliveryPriority,
    incotermsClassification: DEFAULT_VALUES.incotermsClassification,
    customerPaymentTerms: DEFAULT_VALUES.customerPaymentTerms,
    shippingCondition: DEFAULT_VALUES.shippingCondition,
    salesGroup: details.salesGroup || 'A02',
    salesOffice: details.salesOffice || 'I001',
    priceListType: DEFAULT_VALUES.priceListType,
    supplyingPlant: DEFAULT_VALUES.supplyingPlant,
    customerGroup: DEFAULT_VALUES.customerGroup,
    customerAccountAssignmentGroup:
      DEFAULT_VALUES.customerAccountAssignmentGroup,
    taxCategories,

    BusinessPartnerGrouping: DEFAULT_VALUES.soldToGrouping,
    CustomerAccountGroup: DEFAULT_VALUES.soldToGrouping,
  };
}

// =============================
// CREATE BUSINESS PARTNER (REUSABLE)
// =============================
// =============================
// CREATE BUSINESS PARTNER (REUSABLE) - EXTRACTS BP & CUSTOMER
// =============================
async function createBusinessPartner(
  payload: any,
): Promise<{ response: any; bp: string; customer: string }> {
  const { csrfToken, cookies } = await authGetCSRFToken();
  const auth = Buffer.from(
    `${process.env.SAP_API_USERNAME}:${process.env.SAP_API_PASSWORD}`,
  ).toString('base64');

  const headers = {
    Authorization: `Basic ${auth}`,
    'x-csrf-token': csrfToken,
    'Content-Type': 'application/json',
    Cookie: cookies.replace(/path=\/,?/g, '').trim(),
    Accept: 'application/json',
  };

  const bankResults =
    payload.bankResults ||
    (payload.bankNumber && payload.bankAccount && payload.bankAccountName
      ? [
          {
            BankCountryKey: 'IN',
            BankNumber: payload.bankNumber,
            BankAccount: payload.bankAccount,
            BankAccountName: payload.bankAccountName,
          },
        ]
      : []);

  const body = {
    BusinessPartnerCategory: payload.businessPartnerCategory,
    BusinessPartnerGrouping: payload.BusinessPartnerGrouping,
    OrganizationBPName1: payload.customerName.trim().replace(/\s+/g, ''),
    SearchTerm1: payload.searchTerm.trim().replace(/\s+/g, ''),
    Language: payload.language,

    to_BusinessPartnerAddress: {
      results: [
        {
          Country: payload.country,
          Region: payload.region,
          PostalCode: payload.postalCode,
          CityName: payload.city,
          StreetName: payload.street,
          HouseNumber: payload.houseNumber,
          Language: payload.language,
          POBox: payload.postalCode || payload.poBox,
          TransportZone:
            payload.transportationZone ||
            payload.transportZone ||
            DEFAULT_VALUES.defaultTransportZone,
          to_PhoneNumber: {
            results: payload.contactNo
              ? [{ PhoneNumber: payload.contactNo, IsDefaultPhoneNumber: true }]
              : [],
          },
          to_EmailAddress: {
            results: payload.email
              ? [{ EmailAddress: payload.email, IsDefaultEmailAddress: true }]
              : [],
          },
        },
      ],
    },

    to_BusinessPartnerRole: {
      results: payload.businessPartnerRoles.map((r) => ({
        BusinessPartnerRole: r,
      })),
    },

    to_BusinessPartnerBank: { results: bankResults },

    to_BusinessPartnerTax: {
      results:
        payload.gstNo !== 'UNREGISTERED'
          ? [{ BPTaxType: 'IN3', BPTaxNumber: payload.gstNo }]
          : [],
    },

    to_Customer: {
      CustomerAccountGroup: payload.CustomerAccountGroup,
      to_CustomerCompany: {
        results: [
          {
            CompanyCode: payload.companyCode,
            ReconciliationAccount: payload.reconciliationAccount,
            PaymentTerms: payload.paymentTerms,
          },
        ],
      },
      to_CustomerSalesArea: {
        results: [
          {
            SalesOrganization: payload.salesOrganization,
            DistributionChannel: payload.distributionChannel,
            Division: payload.division,
            Currency: payload.currency,
            CustomerPricingProcedure: payload.customerPricingProcedure,
            DeliveryPriority: payload.deliveryPriority,
            IncotermsClassification: payload.incotermsClassification,
            CustomerPaymentTerms: payload.customerPaymentTerms,
            ShippingCondition: payload.shippingCondition,
            SalesGroup: payload.salesGroup,
            SalesOffice: payload.salesOffice,
            PriceListType: payload.priceListType,
            SupplyingPlant: payload.supplyingPlant,
            CustomerGroup: payload.customerGroup,
            CustomerAccountAssignmentGroup:
              payload.customerAccountAssignmentGroup,
            to_SalesAreaTax: {
              results: payload.taxCategories.map((t) => ({
                DepartureCountry: payload.country,
                CustomerTaxCategory: t.CustomerTaxCategory,
                CustomerTaxClassification: t.CustomerTaxClassification,
              })),
            },
          },
        ],
      },
    },
  };

  const url = `${process.env.SAP_API}/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner`;
  console.log(
    `Creating ${payload.BusinessPartnerGrouping}:`,
    payload.customerName,
  );

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`SAP creation failed: ${err}`);
  }

  const rawResult = await response.json();
  const result = rawResult.d; // <-- SAP wraps in 'd'

  // Extract BusinessPartner and Customer
  const businessPartnerId = result.BusinessPartner;
  const customerNumber = result.to_Customer?.results?.[0]?.Customer;

  if (!businessPartnerId) {
    console.log(
      'Failed to extract BusinessPartner or Customer from SAP response',
      rawResult,
    );
    throw new Error(
      'Failed to extract BusinessPartner or Customer from SAP response',
    );
  }

  console.log('Created BP:', businessPartnerId, '| Customer:', customerNumber);

  return {
    response: result,
    bp: businessPartnerId,
    customer: customerNumber || businessPartnerId,
  };
}

// =============================
// CREATE PARTNER FUNCTION
// =============================
async function createPartnerFunction(payload: any): Promise<any> {
  const { csrfToken, cookies } = await authGetCSRFToken();
  const auth = Buffer.from(
    `${process.env.SAP_API_USERNAME}:${process.env.SAP_API_PASSWORD}`,
  ).toString('base64');

  const headers = {
    Authorization: `Basic ${auth}`,
    'x-csrf-token': csrfToken,
    'Content-Type': 'application/json',
    Cookie: cookies.replace(/path=\/,?/g, '').trim(),
    Accept: 'application/json',
  };

  const url =
    `${process.env.SAP_API}/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_CustomerSalesArea` +
    `(Customer='${payload.Customer}',SalesOrganization='${payload.SalesOrganization}',` +
    `DistributionChannel='${payload.DistributionChannel}',Division='${payload.Division}')/to_PartnerFunction`;

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Partner link failed: ${err}`);
  }

  return await response.json();
}

// =============================
// GET CSRF TOKEN
// =============================
export async function authGetCSRFToken(): Promise<{
  csrfToken: string;
  etag: string;
  cookies: string;
}> {
  let username = process.env.SAP_API_USERNAME?.toString();
  let password = process.env.SAP_API_PASSWORD?.toString();

  const base64Credentials = btoa(`${username}:${password}`);

  const myHeaders = new Headers();
  myHeaders.append('key', process.env.BASE_KEY || '');
  myHeaders.append('x-csrf-token', 'fetch'); // CSRF token fetch request
  myHeaders.append('Content-Type', 'application/json');
  myHeaders.append('Authorization', `Basic ${base64Credentials}`);
  //myHeaders.append("Cookie", "MYSAPSSO2=AjQxMDMBABhWAFMATAAuAFMARAAgACAAIAAgACAAIAACAAY0ADAAMAADABBTADQAUQAgACAAIAAgACAABAAYMgAwADIANQAwADIAMQA3ADEAMgAzADMABQAEAAAACAYAAlgACQACRQD%2fAWwwggFoBgkqhkiG9w0BBwKgggFZMIIBVQIBATELMAkGBSsOAwIaBQAwCwYJKoZIhvcNAQcBMYIBNDCCATACAQEwgYUweTELMAkGA1UEBhMCREUxHDAaBgNVBAoTE1NBUCBUcnVzdCBDb21tdW5pdHkxEzARBgNVBAsTClNBUCBXZWIgQVMxFDASBgNVBAsTC0kwMDIwOTc4ODQ4MSEwHwYDVQQDExhkY3FhczRhcHBsMDEudnNsaGFuYS5jb20CCAogJAYVFhIBMAkGBSsOAwIaBQCgXTAYBgkqhkiG9w0BCQMxCwYJKoZIhvcNAQcBMBwGCSqGSIb3DQEJBTEPFw0yNTAyMTcxMjMzNTZaMCMGCSqGSIb3DQEJBDEWBBSjyyK6i7%2f0SFjsPDVVmm8GeLdEtjAJBgcqhkjOOAQDBC4wLAIUam%21BRyXNiB4crkkwFwceBlBJZXICFEM3WQRpQ5s4qMG6v7Ot1SqPPchD; SAP_SESSIONID_S4Q_400=xHMIET49PVya_obQhe8zsHRuf13tKxHvqlVz894VJgI%3d; sap-usercontext=sap-client=400");
  const requestOptions: any = {
    method: 'GET',
    headers: myHeaders,
    redirect: 'follow',
  };

  try {
    let url =
      process.env.SAP_API +
      '/sap/opu/odata/sap/API_BUSINESS_PARTNER/A_BusinessPartner?$top=1';
    console.log(url);
    const response = await fetch(url, requestOptions);

    if (!response.ok) {
      console.log(response);
      throw new Error('Failed to fetch CSRF token');
    }

    const csrfToken = response.headers.get('x-csrf-token');
    const etag = response.headers.get('etag');
    if (!csrfToken) {
      throw new Error('CSRF token not found in the response headers');
    }

    const cookies = response.headers.get('set-cookie');
    let cleaned = '';
    // Check if cookies exist
    if (cookies) {
      // Split the cookies by commas (to handle multiple cookies in the Set-Cookie header)
      const cookieList = cookies.split(',');

      // List all cookies without the path attribute
      cookieList.forEach((cookie) => {
        // Extract the name=value part, ignoring the attributes like path, domain, etc.
        const cookieNameValue = cookie.split(';')[0];
        cleaned = cleaned + cookieNameValue + ';';
        // Log the cookie name and value
      });
    } else {
      console.log('No cookies found in response.');
    }
    // const setCookieHeader = response.headers.get('set-cookie');

    return { csrfToken, cookies: cleaned, etag };
  } catch (error) {
    console.error('Error fetching CSRF token:', error);
    throw error;
  }
}
