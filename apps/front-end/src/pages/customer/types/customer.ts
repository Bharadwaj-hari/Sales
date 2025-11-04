// types/customer.ts

export enum CustomerStatus {
  SENT = 'sent',
  PENDING_APPROVAL = 'pending_approval',
  APPROVED = 'approved',
  DECLINED = 'declined',
  PENDING = 'pending'
}

export interface CustomerMetadata {
  // Application related fields
//   applicationType?: string;
//   applicationNumber?: string;
//   applicationStatus?: string;
//   submittedDate?: string;
//   reviewedDate?: string;
//   approvedDate?: string;
//   rejectionReason?: string;
  
//   // Additional dynamic fields
//   businessType?: string;
//   industry?: string;
//   annualRevenue?: number;
//   employeeCount?: number;
//   website?: string;
  
//   // Custom fields that can change over time
//   customFields?: Record<string, any>;
  
//   // Audit trail for application changes
//   applicationHistory?: Array<{
//     timestamp: string;
//     action: string;
//     status: string;
//     changedBy: string;
//     notes?: string;
//   }>;
}

export interface Customer {
  id: string;
  customerId: string;
  customerName: string;
  email: string;
  contactNo: string;
  status: CustomerStatus;
  metadata?: CustomerMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerQuery {
  page: number;
  pageSize: number;
  search?: string;
  status?: CustomerStatus;
  applicationType?: string;
  applicationStatus?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

export interface ApiResponse<T> {
  statusCode: number;
  message: string;
  data: T;
  pagination?: PaginatedResponse<T>['pagination'];
}

export interface StatusCounts {
  customerStatus: Record<CustomerStatus, number>;
  applicationStatus: Record<string, number>;
}

export interface CreateCustomerRequest {
  customerName: string;
  email: string;
  contactNo: string;
  status?: CustomerStatus;
  metadata?: CustomerMetadata;
}

export interface UpdateCustomerRequest {
  customerName?: string;
  email?: string;
  contactNo?: string;
  status?: CustomerStatus;
  metadata?: CustomerMetadata;
}

export interface SubmitApplicationRequest {
  applicationType: string;
  applicationData?: Partial<CustomerMetadata>;
}

export interface UpdateApplicationStatusRequest {
  applicationStatus: string;
  notes?: string;
  changedBy?: string;
}

// For form handling
export interface CustomerFormData {
  customerName: string;
  email: string;
  contactNo: string;
  status: CustomerStatus;
  metadata?: {
    businessType?: string;
    industry?: string;
    annualRevenue?: number;
    employeeCount?: number;
    website?: string;
  };
}

// For table column configuration
export interface TableColumn {
  id: keyof Customer | string;
  label: string;
  align?: 'left' | 'center' | 'right';
  width?: string;
  sortable?: boolean;
  format?: (value: any, row: Customer) => string | React.ReactNode;
}

// For filter state
export interface CustomerFilters {
  search: string;
  status: CustomerStatus | '';
  applicationType: string;
  applicationStatus: string;
}

// For API error handling
export interface ApiError {
  statusCode: number;
  message: string;
  error?: string;
  details?: any;
}

// For customer statistics
export interface CustomerStats {
  total: number;
  byStatus: Record<CustomerStatus, number>;
  byApplicationStatus: Record<string, number>;
  recentCustomers: Customer[];
}

export interface CreateCustomerWithFiles {
  customerName: string;
  email: string;
  contactNo: string;
  status: string;
  metadata: Record<string, any>;
  files?: {
    addressFiles?: FileList;
    billing_gstCertificate?: FileList;
    billing_intransitCertificate?: FileList;
    shipping_gstCertificate?: FileList;
    shipping_intransitCertificate?: FileList;
    bankFiles?: FileList;
  };
}


export interface Address {
  id: string;
  type: 'billing' | 'shipping' | 'general';
  address: string;
  city: string;
  district: string;
  country: string;
  pinCode: string;
  isPrimary?: boolean;
}

export interface CustomerData {
  id: string;
  customerId: string;
  customerName: string;
  email: string;
  contactNo: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  metadata: {
    addresses?: Address[];
    contactPerson?: string;
    mobileNo?: string;
    panNo?: string;
    cin?: string;
    iecNo?: string;
    gstNo?: string;
    bankName?: string;
    accountNo?: string;
    branch?: string;
    ifscCode?: string;
    micrCode?: string;
    accountHolderName?: string;
    [key: string]: any;
  };
  createdAt: string;
  updatedAt: string;
}


export interface ExtractedFileData {
  gstin?: string;
  address?: string;
  city?: string;
  district?: string;
  country?: string;
  pinCode?: string;
}

export interface FileUploadResponse {
  url: string;
  key: string;
  fileName: string;
  size: number;
  extractedData?: ExtractedFileData;
}


// types/customer.ts
export interface ExtractedFileData {
  gstin?: string; // Existing field
  customerName?: string;
  email?: string;
  contactNo?: string;
  addresses?: Address[];
  searchTerm1?: string;
  companyCode?: string;
  reconciliationAccount?: string;
  paymentTerms?: string;
  salesOrganization?: string;
  distributionChannel?: string;
  division?: string;
  currency?: string;
  // Add other metadata fields as needed
  [key: string]: any; // For flexibility with other metadata fields
}