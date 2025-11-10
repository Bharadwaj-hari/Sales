
interface CustomerData {
  Account_group: string;
  Address: string;
  CUS_CODE: string;
  City: string;
  Country: string;
  Customer_2: string;
  Name: string;
  Payment_Terms: string;
  Postal_Code: string;
  SalesGroup: string;
  SalesOffice: string;
  Sold_to_party: string;
  Street: string;
  Telephone: string;
  customer_1_email_address: string;
  rn: number;
}
interface CustomerAddress {
  value: string;
  label: string;
  fullAddress: string;
  street: string;
  city: string;
  country: string;
  postalCode: string;
  telephone: string;
  email: string;
  salesGroup?: string;
  salesOffice?: string;
}

interface EnhancedTransformedData {
  salesOffices: Array<{ value: string; label: string }>;
  salesGroups: Array<{ value: string; label: string }>;
  soldToParties: CustomerAddress[];
  billToParties: CustomerAddress[];
  shipToParties: CustomerAddress[];
  paymentTerms: Array<{ value: string; label: string }>;
}

export function transformCustomerDataEnhanced(customerData: CustomerData[]) {
  const result = {
    salesOffices: [],
    salesGroups: [],
    soldToParties: [],
    billToParties: [],
    shipToParties: [],
    paymentTerms: []
  };



  const seenSalesOffices = new Set<string>();
  const seenSalesGroups = new Set<string>();
  const seenPaymentTerms = new Set<string>();

  customerData.forEach((customer) => {
    // Sales Offices
    if (customer.SalesOffice && !seenSalesOffices.has(customer.SalesOffice)) {
      result.salesOffices.push({
        value: customer.SalesOffice,
        label: `${customer.SalesOffice} - ${customer.Name}`
      });
      seenSalesOffices.add(customer.SalesOffice);
    }

    // Sales Groups
    if (customer.SalesGroup && !seenSalesGroups.has(customer.SalesGroup)) {
      result.salesGroups.push({
        value: customer.SalesGroup,
        label: `${customer.SalesGroup} - ${customer.Name}`
      });
      seenSalesGroups.add(customer.SalesGroup);
    }

    // Payment Terms
    if (customer.Payment_Terms && !seenPaymentTerms.has(customer.Payment_Terms)) {
      result.paymentTerms.push({
        value: customer.Payment_Terms,
        label: `${customer.Payment_Terms} - ${customer.Name}`
      });
      seenPaymentTerms.add(customer.Payment_Terms);
    }

    // Create customer address object
    const customerAddress: CustomerAddress = {
      value: customer.Sold_to_party.slice(3, customer.Sold_to_party.length),
      label: `${customer.Sold_to_party} - ${customer.Name}`,
      fullAddress: `${customer.Street}, ${customer.City}, ${customer.Country} - ${customer.Postal_Code}`,
      street: customer.Street,
      city: customer.City,
      country: customer.Country,
      postalCode: customer.Postal_Code,
      telephone: customer.Telephone,
      email: customer.customer_1_email_address,
      salesGroup: customer.SalesGroup,
      salesOffice: customer.SalesOffice
    };

    // Categorize by CUS_CODE
    switch (customer.CUS_CODE) {
      case 'Payee':
        result.soldToParties.push(customerAddress);
        break;
      case 'Ship To Party':
        result.shipToParties.push(customerAddress);
        break;
      case 'Bill To Party':
        result.billToParties.push(customerAddress);
        break;
    }
  });

  return result;
}

// Add these functions to your existing util.ts file

// Function to extract addresses for proforma invoice
export function extractCustomerAddresses(customerData: any[]) {
  let soldToParty = null;
  let shipToParty = null;
  let billToParty = null;

  customerData.forEach(customer => {
    const addressData = {
      name: customer.Name || customer.Customer2_Name,
      street: customer.Street || customer.Customer2_Street,
      city: customer.City || customer.Customer2_City,
      postalCode: customer.Postal_Code || customer.Customer2_Postal_Code,
      region: customer.Customer2_Region,
      country: customer.Country || customer.Customer2_Country,
      telephone: customer.Telephone || customer.Customer2_Telephone,
      pan: customer.PAN,
      gstn: customer.GST_NO,
      email: customer.customer_1_email_address
    };

    switch (customer.CUS_CODE) {
      case 'Bill To Party':
        soldToParty = addressData;
        break;
      case 'Ship To Party':
        shipToParty = addressData;
        break;
      case 'Payee':
        billToParty = addressData;
        break;
    }
  });

  // Fallback logic: if Bill To Party not found, use other types
  return {
    soldToParty: soldToParty || billToParty || shipToParty,
    shipToParty: shipToParty || soldToParty || billToParty
  };
}

// Function to format address for display
export function formatAddressForInvoice(address: any): string {
  if (!address) return '';
  
  const parts = [
    address.street,
    address.city,
    address.region,
    address.postalCode,
    address.country
  ].filter(part => part && part.trim() !== '');
  
  return parts.join(', ');
}