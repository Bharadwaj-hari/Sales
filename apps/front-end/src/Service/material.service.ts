import { SALES_API } from "../config/api.config";
import { api } from "./api.service";

 interface BomDetail {
  alternative_bom: string;
  bom_description: string;
  bom_number: string;
  bom_usage: string;
  component_description: string;
  component_item_no: string;
  component_material: string;
  component_qty: string;
  component_uom: string;
  item_category: string;
  material_description: string;
  material_no: string;
  plant: string;
  valid_from: string; // could be Date if parsed
  valid_to: string;   // could be Date if parsed
}
export const getBomDetails = async (materialno: string) => {
  return await api.get(SALES_API.GET_BOM_DETAILS +materialno);
};

