import { IsNotEmpty, IsString } from "class-validator";
import { CreateRawMaterialDto } from "./createRawMaterial.dto";

export class UpdateRawMaterialDto extends CreateRawMaterialDto {

  @IsString()
  @IsNotEmpty()
  id: string;
}
