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
  shipFrom: string; // ProductionPlant
}) {
  let url = process.env.SAP_API +"/sap/opu/odata/sap/API_SALES_ORDER_SRV/A_SalesOrder";
  console.log(url)

  // Get product pricing info from your internal API
  let products: any = await fetch(API_ROUTES.GET_MATERIAL_PRICE_INFO.GET_PRICE, {
    method: "GET",
  }).then((res) => res.json());

  console.log("products", products);

  const { csrfToken, cookies, etag } = await authGetCSRFToken();
  const soDetails = (await getSoDetails(soNumber))?.d;
  console.log("soDetails", soDetails);

  // Example: extract pricing from products (adjust logic as per your data)
  const priceInfo = products?.find((p) => p.materialCode === material);

  const reqBody = {
    SalesOrder: soNumber,
    Material: material,
    RequestedQuantity: String(requestedQuantity),
    RequestedQuantityUnit: "EA",
    ProductionPlant: shipFrom,
    to_PricingElement: [
      {
        ConditionType: "ZEWP",
        ConditionRateValue: priceInfo?.baseRate || "0",
        ConditionQuantity: "1",
        ConditionQuantityUnit: "W",
      },
      {
        ConditionType: "ZMDR",
        ConditionRateValue: priceInfo?.discountRate || "0",
        ConditionQuantity: "1",
        ConditionQuantityUnit: "W",
      },
    ],
  };

  console.log("reqBody sending to SAP:", reqBody);

  const username = process.env.SAP_API_USERNAME;
  const password = process.env.SAP_API_PASSWORD;

  if (!username || !password) {
    throw new Error("SAP credentials not configured");
  }

  const base64Credentials = Buffer.from(
    `${username}:${password}`
  ).toString("base64");

  const headers = {
    Authorization: `Basic ${base64Credentials}`,
    "x-csrf-token": csrfToken,
    "Content-Type": "application/json",
    Cookie: cookies.replace("path=/", ""),
    Accept: "application/json",
  };

  let response = await fetch(url, {
    method: "POST",
    body: JSON.stringify(reqBody),
    headers,
  });

  if (response.ok && response.status == 200) {
    return await response.json();
  } else {
    let data = await response.json();
    console.error("SAP addLineItem error", data);
    return null;
  }
}
