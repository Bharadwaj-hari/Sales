import { IsString } from "class-validator";
import { LineStatus } from "src/config/enum/plant.status.enum";

export class UpdateLineStatusDto{

    @IsString()
    lineId:string;

    @IsString()
    status:LineStatus
}