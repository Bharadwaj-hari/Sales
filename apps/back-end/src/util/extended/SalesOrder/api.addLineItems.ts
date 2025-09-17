import { authGetCSRFToken } from "./api.createSo";
import { getSoDetails } from "./api.getSo";
import { API_ROUTES } from '../api.constant';

export async function addLineItemsSoNumber({
  soNumber,
  material,
  requestedQuantity,
  shipFrom,
}: {
  soNumber: string;
  material: string;
  requestedQuantity: string | number;
  shipFrom: string;

}) {
  console.log("SAP API URL:", process.env.SAP_API);
   //const products: any = await fetch(API_ROUTES.GET_MATERIAL_PRICE_INFO.GET_PRICE).then(res => res.json());

  // ✅ Log the products fetched from API
  console.log("=== Products fetched from GET_PRICE API ===");
 // console.log(JSON.stringify(products, null, 2));


  const url = process.env.SAP_API + "/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrderItem";

  // Fetch products
 
  const { csrfToken, cookies } = await authGetCSRFToken();
  const soDetails = (await getSoDetails(soNumber))?.d;

 // const priceInfo = products?.find((p) => p.materialCode === material);

  // ✅ Log which product is selected for the current material
 // console.log("Selected price info for material", material, ":", priceInfo);

  const reqBody = {
    SalesOrder: soNumber,
    Material: material,
    RequestedQuantity: String(requestedQuantity),
    RequestedQuantityUnit: "EA",
    ProductionPlant: shipFrom,
  //  to_PricingElement: [
    //  { ConditionType: "ZEWP", ConditionRateValue: priceInfo?.baseRate || "0", ConditionQuantity: "1", ConditionQuantityUnit: "W" },
      //{ ConditionType: "ZMDR", ConditionRateValue: priceInfo?.discountRate || "0", ConditionQuantity: "1", ConditionQuantityUnit: "W" },
    //],
  };

  // ✅ Log payload and URL
  console.log("=== SAP addLineItemsSoNumber ===");
  console.log("URL:", url);
  console.log("Request payload:", JSON.stringify(reqBody, null, 2));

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
  });

  try {
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(reqBody),
      credentials: "include",
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("SAP addLineItem error:", text);
      return null;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;

  } catch (err) {
    console.error("Error sending update to SAP:", err);
    throw err;
  }
}
