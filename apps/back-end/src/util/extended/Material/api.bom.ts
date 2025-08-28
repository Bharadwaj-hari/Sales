import axios from "axios";
import { API_ROUTES } from "../api.constant";

export async function getBomData(materialno:string) {
  const url = API_ROUTES.GET_BOM_DATA.GET + `?materialno=${encodeURIComponent(materialno)}`;

  try {
    const response = await axios.get(url);
    return response.data;  // Axios auto-parses JSON
  } catch (error) {
    console.error("Error fetching BOM data:", error.message);
    throw error;
  }
}