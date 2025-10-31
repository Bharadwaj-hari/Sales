import axios from "axios";
import { API_ROUTES } from "../api.constant";
import { transformCustomerDataEnhanced } from "./util";

let data={"data":[{"Account_group":"ZSPT","Address":"0000049043","Annual_sales":"0","CST_NO":"","CUS_CODE":"Bill To Party","City":"SREE GANGA NAGAR","Company_Code":"IN01","Country":"IN","Created_by":"SASWATI.S","Created_on":"20190314","Customer2_Address":"0000049043","Customer2_City":"SREE GANGA NAGAR","Customer2_Country":"IN","Customer2_Name":"NDJ SOLAR POWER PRIVATE L","Customer2_Postal_Code":"335001","Customer2_Region":"08","Customer2_Street":"New Dhan Mandi Road, Near Syndicate","Customer2_Telephone":"9849515109","Customer_2":"0001003738","Customer_Key":"NDJ SOLAR POWER PRIVATE L (0001003738)","DistributionChannel":"DI","Fax_Number":"","GST_NO":"08AAFCN7991P1ZF","Int_location_no_2":"00000","LST_NO":"","Language_Key":"E","Name":"NDJ SOLAR POWER PRIVATE L","OrganizationDivision":"CD","PAN":"AAFCN7991P","Payment_Terms":"Z001","Postal_Code":"335001","Region":"08","SalesGroup":"A01","SalesOffice":"I001","Sales_year":"0000","Search_term":"NDJ SOLAR","Sold_to_party":"0001003738","Street":"New Dhan Mandi Road, Near Syndicate","Tax_Key":"0","Tax_Type":"TCS","Tax_Type_Code":"JTC2","Telephone":"9849515109","Transportation_Zone":"ZIN0000023","customer_1_email_address":"info@ndjsolar.com","customer_2_email_address":"info@ndjsolar.com","rn":1},{"Account_group":"ZSPT","Address":"0000049043","Annual_sales":"0","CST_NO":"","CUS_CODE":"Ship To Party","City":"SREE GANGA NAGAR","Company_Code":"IN01","Country":"IN","Created_by":"SASWATI.S","Created_on":"20190314","Customer2_Address":"0000049043","Customer2_City":"SREE GANGA NAGAR","Customer2_Country":"IN","Customer2_Name":"NDJ SOLAR POWER PRIVATE L","Customer2_Postal_Code":"335001","Customer2_Region":"08","Customer2_Street":"New Dhan Mandi Road, Near Syndicate","Customer2_Telephone":"9849515109","Customer_2":"0001003738","Customer_Key":"NDJ SOLAR POWER PRIVATE L (0001003738)","DistributionChannel":"DI","Fax_Number":"","GST_NO":"08AAFCN7991P1ZF","Int_location_no_2":"00000","LST_NO":"","Language_Key":"E","Name":"NDJ SOLAR POWER PRIVATE L","OrganizationDivision":"CD","PAN":"AAFCN7991P","Payment_Terms":"Z001","Postal_Code":"335001","Region":"08","SalesGroup":"A01","SalesOffice":"I001","Sales_year":"0000","Search_term":"NDJ SOLAR","Sold_to_party":"0001003738","Street":"New Dhan Mandi Road, Near Syndicate","Tax_Key":"0","Tax_Type":"TCS","Tax_Type_Code":"JTC2","Telephone":"9849515109","Transportation_Zone":"ZIN0000023","customer_1_email_address":"info@ndjsolar.com","customer_2_email_address":"info@ndjsolar.com","rn":1},{"Account_group":"ZSPT","Address":"0000049043","Annual_sales":"0","CST_NO":"","CUS_CODE":"Payee","City":"SREE GANGA NAGAR","Company_Code":"IN01","Country":"IN","Created_by":"SASWATI.S","Created_on":"20190314","Customer2_Address":"0000049043","Customer2_City":"SREE GANGA NAGAR","Customer2_Country":"IN","Customer2_Name":"NDJ SOLAR POWER PRIVATE L","Customer2_Postal_Code":"335001","Customer2_Region":"08","Customer2_Street":"New Dhan Mandi Road, Near Syndicate","Customer2_Telephone":"9849515109","Customer_2":"0001003738","Customer_Key":"NDJ SOLAR POWER PRIVATE L (0001003738)","DistributionChannel":"DI","Fax_Number":"","GST_NO":"08AAFCN7991P1ZF","Int_location_no_2":"00000","LST_NO":"","Language_Key":"E","Name":"NDJ SOLAR POWER PRIVATE L","OrganizationDivision":"CD","PAN":"AAFCN7991P","Payment_Terms":"Z001","Postal_Code":"335001","Region":"08","SalesGroup":"A01","SalesOffice":"I001","Sales_year":"0000","Search_term":"NDJ SOLAR","Sold_to_party":"0001003738","Street":"New Dhan Mandi Road, Near Syndicate","Tax_Key":"0","Tax_Type":"TCS","Tax_Type_Code":"JTC2","Telephone":"9849515109","Transportation_Zone":"ZIN0000023","customer_1_email_address":"info@ndjsolar.com","customer_2_email_address":"info@ndjsolar.com","rn":1}]}

/*export async function getCustomerData(soldToParty: string) {

   const url = API_ROUTES.GET_USER_INFO.GET+`?Soldtoparty=${encodeURIComponent(soldToParty)}`;
 
  try {
    const response = await axios.get(url);
    console.log(response)
    let tr= transformCustomerDataEnhanced(data.data);
    return response;
  } catch (error) {
    console.error("Error fetching Customer data:", error.message);
    throw error;
  }
}*/

export async function getCustomerData(soldToParty: string) {
  // Ensure soldToParty is 10 digits (left-pad with zeros)
  const formattedSoldToParty = soldToParty.toString().padStart(10, "0");

  const url =
    API_ROUTES.GET_USER_INFO.GET +
    `?Soldtoparty=${encodeURIComponent(formattedSoldToParty)}`;

  try {
    const response = await axios.get(url);
    console.log("Customer API response:", response.data);

    // Assuming transformCustomerDataEnhanced expects the inner data
    const transformed = transformCustomerDataEnhanced(response.data?.data);
    return transformed;
  } catch (error: any) {
    console.error("Error fetching Customer data:", error.message);
    throw error;
  }
}



export async function getPaymentTerm(paymentTerm: string) {
  const url = API_ROUTES.GET_PAYMENT_TERM.GET + `?Payterm=${encodeURIComponent(paymentTerm)}`;

  try {
    const response = await axios.get(url);
    console.log('Raw payment term response:', response.data);

    // ✅ Fix: return only the actual data array or object
    return response.data?.data ?? response.data;
  } catch (error: any) {
    console.error('Error fetching payment term:', error.message);
    throw error;
  }
}


