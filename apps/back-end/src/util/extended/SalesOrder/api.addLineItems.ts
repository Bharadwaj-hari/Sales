import { authGetCSRFToken } from "./api.createSo";
import { getSoDetails } from "./api.getSo";
import { API_ROUTES } from '../api.constant';

export async function addLineItemsSoNumber({
  soNumber,
  salesOrderItem, 
  material,
  requestedQuantity,
  shipFrom,
  pricingElements, // new
}: {
  soNumber: string;
  salesOrderItem: string; 
  material: string;
  requestedQuantity: string | number;
  shipFrom: string;
  pricingElements?: any[]; // optional
}) {
  const url = process.env.SAP_API + "/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrderItem";

  const { csrfToken, cookies } = await authGetCSRFToken();

  const reqBody: any = {
    SalesOrder: soNumber,
    SalesOrderItem:salesOrderItem,
    Material: material,
    RequestedQuantity: String(requestedQuantity),
    RequestedQuantityUnit: "EA",
    ProductionPlant: "1001",
    to_PricingElement: pricingElements || [
      { ConditionType: "ZEWP", ConditionRateValue: "14.00", ConditionQuantity: "1", ConditionQuantityUnit: "W" },
      { ConditionType: "ZMDR", ConditionRateValue: "14.50", ConditionQuantity: "1", ConditionQuantityUnit: "W" },
    ],
  };
  const username = process.env.SAP_API_USERNAME;
  const password = process.env.SAP_API_PASSWORD;
  if (!username || !password) throw new Error("SAP credentials not configured");
  console.log('req body',reqBody);

  const headers = new Headers({
    Authorization: `Basic ${btoa(`${username}:${password}`)}`,
    "x-csrf-token": csrfToken,
    "Content-Type": "application/json",
    Accept: "application/json",
    Cookie: cookies,
    "X-Requested-With": "XMLHttpRequest",
  });

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(reqBody),
    credentials: "include",
  });

  const text = await response.text();
  if (!response.ok) throw new Error(`SAP error: ${text}`);

   try {
    const data = text ? JSON.parse(text) : null;
    console.log('[SAP] Parsed response:', data);
    return { success: true, data };
  } catch (err) {
    console.warn('[SAP] Response is not valid JSON, returning raw text');
    return { success: true, data: text };
  }
}
