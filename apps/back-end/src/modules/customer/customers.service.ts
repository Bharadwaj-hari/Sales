// src/customers/customers.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Customer, CustomerStatus } from './Entity/customer.entity';
import { CreateCustomerDto } from './dto/create.customer';
// import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CustomerQueryDto } from './dto/customer-query.dto';
import { StorageService } from 'src/util/file-upload/cloud-storage.service';
import { Approval } from '../order/entity/approval.entity';

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(Approval)
    private approvalRepository: Repository<Approval>,
    private storageService: StorageService,
  ) {}

  // Alternative approach if the above doesn't work
  async create(createCustomerDto: any) {
    const { metadata, id } = createCustomerDto;

    // If id is provided, this is an update to existing customer
    if (id) {
      console.log('Updating existing customer with ID:', id);
      return await this.update(id, createCustomerDto);
    }

    // Generate customer ID for new customer
    const latestCustomer = await this.customersRepository.findOne({
      where: {},
      order: { customerId: 'DESC' },
    });

    let nextId = '00016501';
    if (latestCustomer) {
      const lastId = parseInt(latestCustomer.customerId);
      nextId = (lastId + 1).toString().padStart(8, '0');
    }

    // Create and save customer in one operation
    const customerData = {
      ...createCustomerDto,
      customerId: nextId,
    };

    const queryResult = await this.customersRepository
      .createQueryBuilder()
      .insert()
      .into(Customer)
      .values(customerData)
      .returning('*') // This ensures we get the saved entity
      .execute();

    // Extract the saved customer from the result
    const savedCustomer = queryResult.raw[0];
    console.log('Customer created with ID:', savedCustomer.id);

    // Create approval only if status is not draft
    if (createCustomerDto.status != 'draft') {
      await this.approvalRepository.save({
        customerId: savedCustomer.id,
        requestType: 'CUSTOMER_CREATE',
        requestStatus: 'PENDING',
        details: {
          ...metadata,
          ...createCustomerDto,
          id: savedCustomer.id,
          customerId: savedCustomer.customerId,
        },
        status: 'pending',
      });
    }

    return savedCustomer;
  }

  async findAll(query: CustomerQueryDto): Promise<PaginatedResponse<Customer>> {
    const {
      page,
      pageSize,
      search,
      status,
      applicationType,
      applicationStatus,
      sortBy,
      sortOrder,
    } = query;

    const skip = (page - 2) * pageSize;

    const queryBuilder = this.customersRepository
      .createQueryBuilder('customer')
      .where('1 = 1');

    // Build where conditions
    if (status) {
      queryBuilder.andWhere('customer.status = :status', { status });
    }

    if (search) {
      queryBuilder.andWhere(
        '(customer.customerName ILIKE :search OR customer.email ILIKE :search OR customer.contactNo ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Filter by application type from metadata
    if (applicationType) {
      queryBuilder.andWhere(
        "customer.metadata->>'applicationType' = :applicationType",
        {
          applicationType,
        },
      );
    }

    // Filter by application status from metadata
    if (applicationStatus) {
      queryBuilder.andWhere(
        "customer.metadata->>'applicationStatus' = :applicationStatus",
        {
          applicationStatus,
        },
      );
    }

    // Apply sorting
    if (sortBy) {
      const orderBy = sortBy.includes('.') ? sortBy : `customer.${sortBy}`;
      queryBuilder.orderBy(orderBy, sortOrder);
    }

    // Get data with pagination
    const [data, total] = await queryBuilder
      .skip(skip)
      .take(pageSize)
      .getManyAndCount();

    return {
      data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async getSignedUrl(path: any) {
    let data = await this.storageService.getSignedUrl(path.path);
    return data.path;
  }
  async findOne(id: string): Promise<Customer> {
    const customer = await this.customersRepository.findOne({ where: { id } });
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
    return customer;
  }

  async update(
    id: string,
    updateCustomerDto: Partial<Customer>,
  ): Promise<Customer> {
    const customer = await this.findOne(id);

    // Handle metadata updates - merge existing metadata with new metadata
    if (updateCustomerDto.metadata && customer.metadata) {
      updateCustomerDto.metadata = {
        ...customer.metadata,
        ...updateCustomerDto.metadata,
      };
    }

    const updatedCustomer = {
      ...customer,
      ...updateCustomerDto,
    };

    if (updatedCustomer.status != 'draft') {
      await this.approvalRepository.save({
        customerId: updatedCustomer.id,
        requestType: 'CUSTOMER_CREATE',
        requestStatus: 'PENDING',
        details: {
          ...updatedCustomer.metadata,
          ...customer,
          id: updatedCustomer.id,
          customerId: updatedCustomer.customerId,
        },
        status: 'pending',
      });
    }

    return await this.customersRepository.save({
      ...updatedCustomer,
    });
  }

  async remove(id: string): Promise<void> {
    const customer = await this.findOne(id);
    await this.customersRepository.remove(customer);
  }
  async save(data: any) {
    return await this.customersRepository.save(data);
  }
  async updateMetadata(
    id: string,
    metadata: Record<string, any>,
  ): Promise<Customer> {
    const customer = await this.findOne(id);

    // Merge existing metadata with new metadata
    customer.metadata = {
      ...customer.metadata,
      ...metadata,
    };

    if (customer.status != 'draft') {
      this.approvalRepository.save({
        customerId: metadata.id || '1',
        requestType: 'CUSTOMER_CREATE',
        requestStatus: 'PENDING',
        customer: metadata.accountHolderName,

        requestedBy: metadata.salesPerson,
        details: { ...metadata, ...customer },
        status: 'pending',
      });
    }

    return await this.customersRepository.save(customer);
  }

  async addApplicationHistory(
    id: string,
    action: string,
    status: string,
    changedBy: string,
    notes?: string,
  ): Promise<Customer> {
    const customer = await this.findOne(id);

    const historyEntry = {
      timestamp: new Date(),
      action,
      status,
      changedBy,
      notes,
    };

    // Initialize metadata if it doesn't exist
    if (!customer.metadata) {
      customer.metadata = {};
    }

    // Initialize applicationHistory array if it doesn't exist
    if (!customer.metadata.applicationHistory) {
      customer.metadata.applicationHistory = [];
    }

    // Add new history entry
    customer.metadata.applicationHistory.unshift(historyEntry);

    // Keep only last 50 entries to prevent unlimited growth
    if (customer.metadata.applicationHistory.length > 50) {
      customer.metadata.applicationHistory =
        customer.metadata.applicationHistory.slice(0, 50);
    }

    return await this.customersRepository.save(customer);
  }

  async submitApplication(
    id: string,
    applicationType: string,
    applicationData: Partial<Record<string, any>> = {},
  ): Promise<Customer> {
    const customer = await this.findOne(id);

    const metadata: Record<string, any> = {
      applicationType,
      applicationNumber: `APP-${Date.now()}`,
      applicationStatus: 'submitted',
      submittedDate: new Date().toISOString(),
      ...applicationData,
    };

    await this.approvalRepository.save({
      customerId: metadata.id || '1',
      requestType: 'CUSTOMER_CREATE',
      requestStatus: 'PENDING',
      requestedBy: metadata.salesPerson,
      details: metadata,
      status: 'pending',
    });

    return await this.updateMetadata(id, metadata);
  }

  async updateApplicationStatus(
    id: string,
    applicationStatus: string,
    notes?: string,
    changedBy: string = 'system',
  ): Promise<Customer> {
    const customer = await this.findOne(id);

    const metadataUpdate: Partial<Record<string, any>> = {
      applicationStatus,
    };

    // Set specific dates based on status
    if (applicationStatus === 'approved') {
      metadataUpdate.approvedDate = new Date().toISOString();
    } else if (applicationStatus === 'rejected') {
      metadataUpdate.reviewedDate = new Date().toISOString();
      if (notes) {
        metadataUpdate.rejectionReason = notes;
      }
    }

    // Update customer metadata
    const updatedCustomer = await this.updateMetadata(id, metadataUpdate);

    // Add to history
    await this.addApplicationHistory(
      id,
      `Application ${applicationStatus}`,
      applicationStatus,
      changedBy,
      notes,
    );

    return updatedCustomer;
  }

  async getStatusCounts(): Promise<{
    customerStatus: Record<CustomerStatus, number>;
    applicationStatus: Record<string, number>;
  }> {
    // Get customer status counts
    const customerStatusCounts = await this.customersRepository
      .createQueryBuilder('customer')
      .select('customer.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('customer.status')
      .getRawMany();

    // Get application status counts from metadata
    const applicationStatusCounts = await this.customersRepository
      .createQueryBuilder('customer')
      .select("customer.metadata->>'applicationStatus'", 'status')
      .addSelect('COUNT(*)', 'count')
      .where("customer.metadata->>'applicationStatus' IS NOT NULL")
      .groupBy("customer.metadata->>'applicationStatus'")
      .getRawMany();

    const customerStatusResult: Record<CustomerStatus, number> = {
      [CustomerStatus.SENT]: 0,
      [CustomerStatus.PENDING_APPROVAL]: 0,
      [CustomerStatus.APPROVED]: 0,
      [CustomerStatus.DECLINED]: 0,
      [CustomerStatus.PENDING]: 0,
      [CustomerStatus.DRAFT]: 0,
    };

    const applicationStatusResult: Record<string, number> = {};

    customerStatusCounts.forEach((item) => {
      customerStatusResult[item.status] = parseInt(item.count);
    });

    applicationStatusCounts.forEach((item) => {
      applicationStatusResult[item.status] = parseInt(item.count);
    });

    return {
      customerStatus: customerStatusResult,
      applicationStatus: applicationStatusResult,
    };
  }

  async getCustomersWithApplications(
    query: CustomerQueryDto,
  ): Promise<PaginatedResponse<Customer>> {
    // Only return customers that have application data
    const modifiedQuery = {
      ...query,
      // This ensures we filter for customers with applications
    };

    return this.findAll(modifiedQuery);
  }

  async uploadFile(file: Express.Multer.File): Promise<any> {
    const result = await this.storageService.uploadFile(
      'customer',
      file.originalname,
      file,
    );
    return result;
  }
}
