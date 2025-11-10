// services/customerService.ts
import { api } from 'Service/api.service';
import { Customer, CustomerStatus, CustomerQuery, ApiResponse, StatusCounts, CreateCustomerWithFiles } from '../types/customer';
import { fileUploadService, UploadResponse } from './file-upload.service';

class CustomerService {

  private baseUrl = '/customers';

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
    }
    return response.json();
  }

  private buildQueryString(params: Record<string, any>): string {
    const searchParams = new URLSearchParams();
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, value.toString());
      }
    });
    
    return searchParams.toString();
  }

  async getCustomers(query: CustomerQuery): Promise<{
    data: Customer[];
    pagination: ApiResponse<Customer[]>['pagination'];
  }> {
    const queryParams = this.buildQueryString({
      page: query.page + 1, // Convert to 1-based for backend
      pageSize: query.pageSize,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      search: query.search,
      status: query.status,
      applicationType: query.applicationType,
      applicationStatus: query.applicationStatus,
    });

    const response  = await api.get(`${this.baseUrl}?${queryParams}`);
    const result: ApiResponse<Customer[]> = response as any;
    
    return {
      data: result.data,
      pagination: result.pagination!,
    };
  }

  async getCustomerById(id: string) {
    const response = await api.get(`${this.baseUrl}/${id}`);
    const result: ApiResponse<Customer> = response as any;
    console.log('customer',result);
    return result;
  }

  async createCustomer(customerData:any): Promise<Customer> {
    const response = await api.post(this.baseUrl, 
     customerData,
    );

    // const result: ApiResponse<Customer> = await this.handleResponse(response);
    return response as any;
  }

  async updateCustomer(id: string, customerData: Partial<Customer>): Promise<Customer> {
    const response = await fetch(`${this.baseUrl}/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(customerData),
    });

    const result: ApiResponse<Customer> = await this.handleResponse(response);
    return result.data;
  }

  async deleteCustomer(id: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/${id}`, {
      method: 'DELETE',
    });

    await this.handleResponse(response);
  }

  async getStatusCounts(): Promise<StatusCounts> {
    const response = await fetch(`${this.baseUrl}/status-counts`);
    const result: ApiResponse<StatusCounts> = await this.handleResponse(response);
    return result.data;
  }

  async updateCustomerMetadata(id: string, metadata: any): Promise<Customer> {
    const response = await fetch(`${this.baseUrl}/${id}/metadata`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metadata),
    });

    const result: ApiResponse<Customer> = await this.handleResponse(response);
    return result.data;
  }

  async submitApplication(id: string, applicationType: string, applicationData?: any): Promise<Customer> {
    const response = await fetch(`${this.baseUrl}/${id}/submit-application`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ applicationType, applicationData }),
    });

    const result: ApiResponse<Customer> = await this.handleResponse(response);
    return result.data;
  }

  async updateApplicationStatus(
    id: string, 
    applicationStatus: string, 
    notes?: string, 
    changedBy?: string
  ): Promise<Customer> {
    const response = await fetch(`${this.baseUrl}/${id}/application-status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ applicationStatus, notes, changedBy }),
    });

    const result: ApiResponse<Customer> = await this.handleResponse(response);
    return result.data;
  }

  async createCustomerWithFiles(customerData: CreateCustomerWithFiles): Promise<Customer> {
    const { files, ...customerDataWithoutFiles } = customerData;
    
    // Upload files and get URLs
    const fileUploads: Record<string, UploadResponse[]> = {};

    if (files) {
      for (const [key, fileList] of Object.entries(files)) {
        if (fileList && fileList.length > 0) {
          try {
            fileUploads[key] = await fileUploadService.uploadMultipleFiles(fileList);
          } catch (error) {
            console.error(`Failed to upload ${key}:`, error);
            throw new Error(`Failed to upload ${key}: ${error.message}`);
          }
        }
      }
    }

    // Merge file URLs into metadata
    const finalMetadata = {
      ...customerDataWithoutFiles.metadata,
      fileUrls: fileUploads,
    };

    return this.createCustomer({
      ...customerDataWithoutFiles,
      metadata: finalMetadata,
    });


  }


  async getSignedURL(path: string): Promise<string> {
    const response = await api.post(`${this.baseUrl}/signed_url`, { path });
    return response as any;
  }

  


}

// Singleton instance
export const customerService = new CustomerService();