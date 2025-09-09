// create-approval-dto.ts
import { IsString, IsOptional, IsUUID, IsIn ,IsNotEmpty,IsObject} from 'class-validator';

export class CreateApprovalDto {
  @IsOptional()
  @IsString()
  orderSplitId?: string;

  @IsOptional()
  @IsString()
  opportunityId?: string;

  @IsNotEmpty()
  @IsString()
  requestType: string;

  @IsNotEmpty()
  @IsString()
  requestedBy: string;

  @IsOptional()
  @IsIn(['Pending', 'Approved', 'Rejected'])
  status?: string;

    @IsString()
  @IsNotEmpty()
  customer: string;

  @IsString()
  @IsNotEmpty()
  orderAmount: string;

  @IsNotEmpty()
  @IsString()
  orderId: string; 

  
  @IsOptional()
  @IsObject()
  details?: any;
}
