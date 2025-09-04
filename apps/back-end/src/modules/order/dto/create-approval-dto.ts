import { IsString, IsOptional, IsUUID, IsIn ,IsNotEmpty} from 'class-validator';

export class CreateApprovalDto {
@IsNotEmpty()
  @IsString()
  requestType: string;

  @IsNotEmpty()
  @IsString()
  requestedBy: string;

  @IsOptional()
  @IsIn(['Pending', 'Approved', 'Rejected'])
  status?: string;

  @IsOptional()
  @IsUUID()
  salesOrder?: string | null;
}
