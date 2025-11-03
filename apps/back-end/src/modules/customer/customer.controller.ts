// src/customers/customers.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create.customer';
// import { UpdateCustomerDto } from './dto/update.customer';
import { CustomerQueryDto } from './dto/customer-query.dto';
import { Customer } from './entity/customer.entity';
import { Public } from 'metadata.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { AiDocumentExtractorService } from 'src/util/extended/AI/document.extract.invoice';
// import { CustomerMetadata } from './entity/customer.entity';
@Public()
@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService,
    private readonly aiService: AiDocumentExtractorService
  ) {}

  @Post()
  async create(@Body() createCustomerDto: Partial<any>) {
    const customer = await this.customersService.create(createCustomerDto);
    return {
      statusCode: HttpStatus.CREATED,
      message: 'Customer created successfully',
      data: customer,
    };
  }


  @Post('/signed_url')
  async getSighnedURL(@Body() path:string){
        return await this.customersService.getSignedUrl(path);
  }


  @Get()
  async findAll(@Query() query: CustomerQueryDto) {
    
    const result = await this.customersService.findAll(query);
    return {
      statusCode: HttpStatus.OK,
      message: 'Customers fetched successfully',
      data: result.data,
      pagination: {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages,
      },
    };
  }

  @Get('with-applications')
  async findWithApplications(@Query() query: CustomerQueryDto) {
    const result = await this.customersService.getCustomersWithApplications(query);
    return {
      statusCode: HttpStatus.OK,
      message: 'Customers with applications fetched successfully',
      data: result.data,
      pagination: {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalPages: result.totalPages,
      },
    };
  }

  @Get('status-counts')
  async getStatusCounts() {
    const counts = await this.customersService.getStatusCounts();
    return {
      statusCode: HttpStatus.OK,
      message: 'Status counts fetched successfully',
      data: counts,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const customer = await this.customersService.findOne(id);
    return {
      statusCode: HttpStatus.OK,
      message: 'Customer fetched successfully',
      data: customer,
    };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateCustomerDto: Partial<Customer>,
  ) {
    const customer = await this.customersService.update(id, updateCustomerDto);
    return {
      statusCode: HttpStatus.OK,
      message: 'Customer updated successfully',
      data: customer,
    };
  }

  @Patch(':id/metadata')
  async updateMetadata(
    @Param('id') id: string,
    @Body() metadata: Partial<Record<string, any>>,
  ) {
    const customer = await this.customersService.updateMetadata(id, metadata);
    return {
      statusCode: HttpStatus.OK,
      message: 'Customer metadata updated successfully',
      data: customer,
    };
  }

  @Post(':id/submit-application')
  async submitApplication(
    @Param('id') id: string,
    @Body() body: { applicationType: string; applicationData?: Partial<Record<string, any>> },
  ) {
    const customer = await this.customersService.submitApplication(
      id,
      body.applicationType,
      body.applicationData,
    );
    return {
      statusCode: HttpStatus.OK,
      message: 'Application submitted successfully',
      data: customer,
    };
  }

  @Patch(':id/application-status')
  async updateApplicationStatus(
    @Param('id') id: string,
    @Body() body: { applicationStatus: string; notes?: string; changedBy?: string },
  ) {
    const customer = await this.customersService.updateApplicationStatus(
      id,
      body.applicationStatus,
      body.notes,
      body.changedBy,
    );
    return {
      statusCode: HttpStatus.OK,
      message: 'Application status updated successfully',
      data: customer,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.customersService.remove(id);
    return {
      statusCode: HttpStatus.OK,
      message: 'Customer deleted successfully',
    };
  }


  @Post('/upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    try {
      const result = await this.customersService.uploadFile(file);
      const extraction=await this.aiService.extractStructuredData(file)
      return {
        success: true,
        data: {
          url: result,
          key: result,
          fileName: file.originalname,
          size: file.size,
          extractedData:extraction
        },
      };
    } catch (error) {
      throw new BadRequestException(`Upload failed: ${error.message}`);
    }
  }
}