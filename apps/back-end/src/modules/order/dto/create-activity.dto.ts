import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateActivityDto {
  @IsNotEmpty()
  @IsString()
  activityUserId: string;   // user id from auth store

  @IsNotEmpty()
  @IsString()
  activityName: string;     // e.g. "Upload Document", "Approved Order"

  @IsOptional()
  @IsString()
  comment?: string;

  @IsNotEmpty()
  @IsString()
  relationId: string;       // orderId OR subOrderId
}
