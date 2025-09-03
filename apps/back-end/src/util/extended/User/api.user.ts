import axios from "axios";
import { API_ROUTES } from "../api.constant";


export async function getCustomerData(soldToParty: string) {

  const url = API_ROUTES.GET_USER_INFO.GET+`?Soldtoparty=${encodeURIComponent(soldToParty)}`;
 
  try {
    const response = await axios.get(url);
    console.log(response)
    return response.data;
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


