import { IsNotEmpty, IsString } from "class-validator";
import { CreateProductDto } from "./createProduct.dto";


export class UpdateProductDto extends CreateProductDto {
  @IsString()
  @IsNotEmpty()
  id: string;
}
