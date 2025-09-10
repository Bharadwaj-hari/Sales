import axios from "axios";
import { API_ROUTES } from "../api.constant";
import { transformCustomerDataEnhanced } from "./util";

let data={
  "data": [
    {
      "Account_group": "ZSPT",
      "Address": "0000067032",
      "Annual_sales": "0",
      "CST_NO": "",
      "CUS_CODE": "Payee",
      "City": "ABU DHABI",
      "Company_Code": "IN01",
      "Country": "AE",
      "Created_by": "SASWATI.S",
      "Created_on": "20191226",
      "Customer2_Address": "0000067032",
      "Customer2_City": "ABU DHABI",
      "Customer2_Country": "AE",
      "Customer2_Name": "ABU DHABI NATIONAL EXHIBI",
      "Customer2_Postal_Code": "5546",
      "Customer2_Region": "",
      "Customer2_Street": "Khaleej Al Arabi Street, Hall 9, Or",
      "Customer2_Telephone": "0097124090444",
      "Customer_2": "0001005523",
      "Customer_Key": "ABU DHABI NATIONAL EXHIBI (0001005523)",
      "DistributionChannel": "EX",
      "Fax_Number": "",
      "GST_NO": "",
      "Int_location_no_2": "00000",
      "LST_NO": "",
      "Language_Key": "E",
      "Name": "ABU DHABI NATIONAL EXHIBI",
      "OrganizationDivision": "CD",
      "PAN": "",
      "Payment_Terms": "Z001",
      "Postal_Code": "5546",
      "Region": "",
      "SalesGroup": "A11",
      "SalesOffice": "I006",
      "Sales_year": "0000",
      "Search_term": "ABU DHABI",
      "Sold_to_party": "0001005523",
      "Street": "Khaleej Al Arabi Street, Hall 9, Or",
      "Tax_Key": "0",
      "Tax_Type": "TCS",
      "Tax_Type_Code": "JTC2",
      "Telephone": "0097124090444",
      "Transportation_Zone": "0000000001",
      "customer_1_email_address": "rajveer.singh@reedexpo.ae",
      "customer_2_email_address": "rajveer.singh@reedexpo.ae",
      "rn": 1
    },
    {
      "Account_group": "ZSPT",
      "Address": "0000067032",
      "Annual_sales": "0",
      "CST_NO": "",
      "CUS_CODE": "Ship To Party",
      "City": "ABU DHABI",
      "Company_Code": "IN01",
      "Country": "AE",
      "Created_by": "SASWATI.S",
      "Created_on": "20191226",
      "Customer2_Address": "0000067032",
      "Customer2_City": "ABU DHABI",
      "Customer2_Country": "AE",
      "Customer2_Name": "ABU DHABI NATIONAL EXHIBI",
      "Customer2_Postal_Code": "5546",
      "Customer2_Region": "",
      "Customer2_Street": "Khaleej Al Arabi Street, Hall 9, Or",
      "Customer2_Telephone": "0097124090444",
      "Customer_2": "0001005523",
      "Customer_Key": "ABU DHABI NATIONAL EXHIBI (0001005523)",
      "DistributionChannel": "EX",
      "Fax_Number": "",
      "GST_NO": "",
      "Int_location_no_2": "00000",
      "LST_NO": "",
      "Language_Key": "E",
      "Name": "ABU DHABI NATIONAL EXHIBI",
      "OrganizationDivision": "CD",
      "PAN": "",
      "Payment_Terms": "Z001",
      "Postal_Code": "5546",
      "Region": "",
      "SalesGroup": "A11",
      "SalesOffice": "I006",
      "Sales_year": "0000",
      "Search_term": "ABU DHABI",
      "Sold_to_party": "0001005523",
      "Street": "Khaleej Al Arabi Street, Hall 9, Or",
      "Tax_Key": "0",
      "Tax_Type": "TCS",
      "Tax_Type_Code": "JTC2",
      "Telephone": "0097124090444",
      "Transportation_Zone": "0000000001",
      "customer_1_email_address": "rajveer.singh@reedexpo.ae",
      "customer_2_email_address": "rajveer.singh@reedexpo.ae",
      "rn": 1
    },
    {
      "Account_group": "ZSPT",
      "Address": "0000067032",
      "Annual_sales": "0",
      "CST_NO": "",
      "CUS_CODE": "Bill To Party",
      "City": "ABU DHABI",
      "Company_Code": "IN01",
      "Country": "AE",
      "Created_by": "SASWATI.S",
      "Created_on": "20191226",
      "Customer2_Address": "0000067032",
      "Customer2_City": "ABU DHABI",
      "Customer2_Country": "AE",
      "Customer2_Name": "ABU DHABI NATIONAL EXHIBI",
      "Customer2_Postal_Code": "5546",
      "Customer2_Region": "",
      "Customer2_Street": "Khaleej Al Arabi Street, Hall 9, Or",
      "Customer2_Telephone": "0097124090444",
      "Customer_2": "0001005523",
      "Customer_Key": "ABU DHABI NATIONAL EXHIBI (0001005523)",
      "DistributionChannel": "EX",
      "Fax_Number": "",
      "GST_NO": "",
      "Int_location_no_2": "00000",
      "LST_NO": "",
      "Language_Key": "E",
      "Name": "ABU DHABI NATIONAL EXHIBI",
      "OrganizationDivision": "CD",
      "PAN": "",
      "Payment_Terms": "Z001",
      "Postal_Code": "5546",
      "Region": "",
      "SalesGroup": "A11",
      "SalesOffice": "I006",
      "Sales_year": "0000",
      "Search_term": "ABU DHABI",
      "Sold_to_party": "0001005523",
      "Street": "Khaleej Al Arabi Street, Hall 9, Or",
      "Tax_Key": "0",
      "Tax_Type": "TCS",
      "Tax_Type_Code": "JTC2",
      "Telephone": "0097124090444",
      "Transportation_Zone": "0000000001",
      "customer_1_email_address": "rajveer.singh@reedexpo.ae",
      "customer_2_email_address": "rajveer.singh@reedexpo.ae",
      "rn": 1
    }
  ]
}  

export async function getCustomerData(soldToParty: string) {

  // const url = API_ROUTES.GET_USER_INFO.GET+`?Soldtoparty=${encodeURIComponent(soldToParty)}`;
 
  try {
    //const response = await axios.get(url);
    //console.log(response)
    let tr= transformCustomerDataEnhanced(data.data);
    return tr;
  } catch (error) {
    console.error("Error fetching Customer data:", error.message);
    throw error;
  }
}



export async function getPaymentTerm(paymentTerm: string) {

  const url = API_ROUTES.GET_PAYMENT_TERM.GET+`?Payterm=${encodeURIComponent(paymentTerm)}`;
 
  try {
    const response = await axios.get(url);
    return response.data;
  } catch (error) {
    console.error("Error fetching Customer data:", error.message);
    throw error;
  }
}


