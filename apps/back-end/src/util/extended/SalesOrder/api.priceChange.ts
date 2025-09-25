import { authGetCSRFToken } from "./api.createSo";

export async function fetchPricingElements({
  soNumber,
  salesOrderItem,
}: {
  soNumber: string;
  salesOrderItem: string;
}) {
  const url =
    process.env.SAP_API +
    `/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrderItem(SalesOrder='${soNumber}',SalesOrderItem='${salesOrderItem}')/to_PricingElement`;

  const { csrfToken, cookies } = await authGetCSRFToken();
  const username = process.env.SAP_API_USERNAME;
  const password = process.env.SAP_API_PASSWORD;

  if (!username || !password) throw new Error("SAP credentials not configured");

  const headers = new Headers({
    Authorization: `Basic ${btoa(`${username}:${password}`)}`,
    "x-csrf-token": csrfToken,
    Accept: "application/atom+xml",
    Cookie: cookies,
    "X-Requested-With": "XMLHttpRequest",
  });

  const response = await fetch(url, { method: "GET", headers });
  const text = await response.text();

  if (!response.ok) throw new Error(`[SAP] Error fetching pricing elements: ${text}`);

  //console.log("[SAP] Pricing Elements Raw XML:", text);

  // extract PricingProcedureStep + PricingProcedureCounter for ZMDR (or any condition type you need)
  const matches = text.match(
    /<d:PricingProcedureStep>(.*?)<\/d:PricingProcedureStep>[\s\S]*?<d:PricingProcedureCounter>(.*?)<\/d:PricingProcedureCounter>[\s\S]*?<d:ConditionType>(.*?)<\/d:ConditionType>/g
  );

  if (!matches) throw new Error("No pricing elements found");

  const elements = matches.map((m) => {
    const step = m.match(/<d:PricingProcedureStep>(.*?)<\/d:PricingProcedureStep>/)?.[1];
    const counter = m.match(/<d:PricingProcedureCounter>(.*?)<\/d:PricingProcedureCounter>/)?.[1];
    const type = m.match(/<d:ConditionType>(.*?)<\/d:ConditionType>/)?.[1];
    return { step, counter, type };
  });

  //console.log("[SAP] Parsed Pricing Elements:", elements);
  return elements;
}


export async function updatePriceElement({
  soNumber,
  salesOrderItem,
  step,
  counter,
  newRate,
  newQuantity,
}: {
  soNumber: string;
  salesOrderItem: string;
  step: string;
  counter: string;
  newRate: string;
  newQuantity: string;
}) {
  const url =
    process.env.SAP_API +
    `/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrderItemPrElement(SalesOrder='${soNumber}',SalesOrderItem='${salesOrderItem}',PricingProcedureStep='${step}',PricingProcedureCounter='${counter}')`;

  const { csrfToken, cookies } = await authGetCSRFToken();
  const username = process.env.SAP_API_USERNAME;
  const password = process.env.SAP_API_PASSWORD;

  if (!username || !password) throw new Error("SAP credentials not configured");

  const headers = new Headers({
    Authorization: `Basic ${btoa(`${username}:${password}`)}`,
    "x-csrf-token": csrfToken,
    "Content-Type": "application/json",
    Accept: "application/json",
    Cookie: cookies,
    "X-Requested-With": "XMLHttpRequest",
    "If-Match": "*", // required for PATCH
  });

  const reqBody = {
    ConditionRateValue: newRate,
    ConditionCurrency: "INR",
    ConditionQuantity: newQuantity,
    ConditionQuantityUnit: "W",
  };

  console.log("[SAP] PATCH Body:", reqBody);

  const response = await fetch(url, {
    method: "PATCH",
    headers,
    body: JSON.stringify(reqBody),
  });

  const text = await response.text();

  console.log("[SAP] Price update response:", response.status, response.statusText, text);

  if (!response.ok) throw new Error(`[SAP] Error updating price: ${text}`);

  return {
    success: true,
    status: response.status,
    message: response.status === 204 ? "Price updated successfully" : "Update response received",
    raw: text,
  };
}
