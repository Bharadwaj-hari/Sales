import { IsString, IsBoolean, IsNumber, IsArray } from 'class-validator';

export class CreateActionDto {
    @IsString()
    actionUrl: string;

    @IsArray()
    action: string[];

    @IsBoolean()
    roleIsActive: boolean;

    @IsNumber()
    modulePageId?: number;
}
