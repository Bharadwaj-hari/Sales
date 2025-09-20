interface PricingElement {
  ConditionType: string;
  PricingProcedureStep: string;
  PricingProcedureCounter: string;
  ConditionRateValue: string;
  ConditionCurrency: string;
  ConditionQuantity: string;
  ConditionQuantityUnit: string;
  SalesOrder: string;
  SalesOrderItem: string;
}

interface ApiResponse {
  d: {
    results: PricingElement[];
  };
}

interface RequestBody {
  ConditionRateValue: string;
  ConditionCurrency: string;
  ConditionQuantity: string;
  ConditionQuantityUnit: string;
}

interface PricingResult {
  url: string;
  requestBody: RequestBody;
  pricingStep: string;
  pricingCounter: string;
}

// Function to form the URL dynamically
function formPricingElementUrl(
  salesOrder: string,
  salesOrderItem: string,
  pricingProcedureStep: string,
  pricingProcedureCounter: string
): string {
  const baseUrl = '/sap/opu/odata/sap/API_SALES_ORDER_SRV';
  return `${baseUrl}/A_SalesOrderItemPrElement(SalesOrder='${salesOrder}',SalesOrderItem='${salesOrderItem}',PricingProcedureStep='${pricingProcedureStep}',PricingProcedureCounter='${pricingProcedureCounter}')`;
}

// Main function to extract ZMDR data and form URL dynamically
export function extractZmdrPricingData(response: ApiResponse): PricingResult | null {
  try {
    // Find the ZMDR condition type
    const zmdrElement = response.d.results.find(
      item => item.ConditionType === "ZMDR"
    );

    if (!zmdrElement) {
      console.warn('ZMDR condition type not found in the response');
      return null;
    }

    // Extract dynamic values from the ZMDR element
    const { 
      SalesOrder, 
      SalesOrderItem, 
      PricingProcedureStep, 
      PricingProcedureCounter,
      ConditionRateValue,
      ConditionCurrency,
      ConditionQuantity,
      ConditionQuantityUnit
    } = zmdrElement;

    // Form the URL with dynamic values
    const url = formPricingElementUrl(
      SalesOrder,
      SalesOrderItem,
      PricingProcedureStep,
      PricingProcedureCounter
    );

    // Create the request body
    const requestBody: RequestBody = {
      ConditionRateValue,
      ConditionCurrency,
      ConditionQuantity,
      ConditionQuantityUnit
    };

    return {
      url,
      requestBody,
      pricingStep: PricingProcedureStep,
      pricingCounter: PricingProcedureCounter
    };
  } catch (error) {
    console.error('Error extracting ZMDR pricing data:', error);
    return null;
  }
}

// Alternative function if you want to find by specific criteria
export function extractZmdrPricingDataByCriteria(response: ApiResponse): PricingResult | null {
  try {
    // Find all ZMDR conditions
    const zmdrElements = response.d.results.filter(
      item => item.ConditionType === "ZMDR"
    );

    if (zmdrElements.length === 0) {
      console.warn('No ZMDR condition types found in the response');
      return null;
    }

    // You can add additional filtering logic here if needed
    // For example, take the first one or apply specific business rules
    const zmdrElement = zmdrElements[0];

    const { 
      SalesOrder, 
      SalesOrderItem, 
      PricingProcedureStep, 
      PricingProcedureCounter,
      ConditionRateValue,
      ConditionCurrency,
      ConditionQuantity,
      ConditionQuantityUnit
    } = zmdrElement;

    const url = formPricingElementUrl(
      SalesOrder,
      SalesOrderItem,
      PricingProcedureStep,
      PricingProcedureCounter
    );

    const requestBody: RequestBody = {
      ConditionRateValue,
      ConditionCurrency,
      ConditionQuantity,
      ConditionQuantityUnit
    };

    return {
      url,
      requestBody,
      pricingStep: PricingProcedureStep,
      pricingCounter: PricingProcedureCounter
    };
  } catch (error) {
    console.error('Error extracting ZMDR pricing data:', error);
    return null;
  }
}

// Usage example:
// const apiResponse = {
//   d: {
//     results: [
//       {
//         ConditionType: "ZMDR",
//         PricingProcedureStep: "37",
//         PricingProcedureCounter: "1",
//         ConditionRateValue: "14.500000000",
//         ConditionCurrency: "INR",
//         ConditionQuantity: "1",
//         ConditionQuantityUnit: "W",
//         SalesOrder: "10014990",
//         SalesOrderItem: "10"
//       },
//       // ... other pricing elements
//     ]
//   }
// };

// const result = extractZmdrPricingData(apiResponse);

// if (result) {
//   console.log('Dynamic URL:', result.url);
//   // Output: http://dcqas4appl01.vslhana.com:8001/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrderItemPrElement(SalesOrder='10014990',SalesOrderItem='10',PricingProcedureStep='37',PricingProcedureCounter='1')
  
//   console.log('Request Body:', result.requestBody);
//   // Output: { ConditionRateValue: "14.500000000", ConditionCurrency: "INR", ConditionQuantity: "1", ConditionQuantityUnit: "W" }
  
//   console.log('Pricing Step:', result.pricingStep); // Output: "37"
//   console.log('Pricing Counter:', result.pricingCounter); // Output: "1"
// }