import { IsOptional, IsString } from 'class-validator';

export class UploadDocumentDto {
  @IsOptional()
  @IsString()
  orderSplitId?: string;   

  @IsOptional()
  @IsString()
  opportunityId?: string;  

  @IsString()
  userId: string;          
}
