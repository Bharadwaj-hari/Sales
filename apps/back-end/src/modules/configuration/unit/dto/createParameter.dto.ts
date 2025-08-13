import { IsString } from "class-validator";





export class CreateParameterDto {
  @IsString()
  parameterName: string;
}

