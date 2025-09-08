import { IsNotEmpty, IsString } from 'class-validator';

export class UploadDocumentDto {
  @IsNotEmpty()
  @IsString()
  orderSplitId: string;   // string UUID

  @IsNotEmpty()
  @IsString()
  userId: string;         // string UUID or alphanumeric
}
