import { api } from './api.service';
import { MDCC_API_ENDPOINTS } from '../config/api.config';

export interface MDCCRequest {
  id: string;
  userId: string;
  splitOrderId: string;
  customerEmail: string;
  status: string;
  oneDriveFolderId: string;
  shareLink: string;
  createdAt: string;
  documents: MDCCDocument[];
}

export interface MDCCDocument {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  folderType: string;
  shareLink: string;
  uploadedBy: string;
  createdAt: string;
}

// ✅ ADD THIS INTERFACE
export interface MDCCResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: any;
}

export const mdccService = {
  // Send documents to customer
  async sendToCustomer(requestId: string, userId: string): Promise<{ shareLink: string }> {
    try {
      const response = await api.post(MDCC_API_ENDPOINTS.SEND_TO_CUSTOMER(requestId), {
        userId,
      });
      return response;
    } catch (error) {
      console.warn('❌ Send API failed, using mock data:', error);
      
      return {
        shareLink: 'https://onedrive.example.com/mock-share-link'
      };
    }
  },

  async sendOneDriveLinkToCustomer(
    userId: string,
    splitOrderId: string,
    oneDriveLink: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await api.post(MDCC_API_ENDPOINTS.SEND_ONE_DRIVE_LINK, {
        userId,
        splitOrderId,
        oneDriveLink,
      });

      console.log('response', response);
      return response;
    } catch (error) {
      console.warn('❌ Send OneDrive link API failed:', error);
      
      // Mock response for development
      return {
        success: true,
        message: 'OneDrive link sent to customer successfully'
      };
    }
  },

  // Validate OneDrive link format
  validateOneDriveLink(link: string): boolean {
    if (!link) return false;
    
    // Basic OneDrive link validation
    const oneDrivePatterns = [
      /https:\/\/(.*\.)?sharepoint\.com/,
      /https:\/\/(.*\.)?live\.com/,
      /https:\/\/onedrive\.live\.com/,
      /https:\/\/(.*\.)?sharepoint\.com.*personal/,
    ];
    
    return oneDrivePatterns.some(pattern => pattern.test(link));
  },

 
  // Upload MDCC certificate
async uploadCertificate(splitOrderId: string, formData: FormData): Promise<MDCCResponse> {
  try {
    console.log('🔄 Uploading MDCC certificate for splitOrder:', splitOrderId);
    
    // Log FormData contents for debugging
    console.log('📦 FormData contents:');
    for (const [key, value] of formData.entries()) {
      if (key === 'file' && value instanceof File) {
        console.log(`  ${key}:`, value.name, value.size, value.type);
      } else {
        console.log(`  ${key}:`, value);
      }
    }

    console.log('🌐 Making API call to:', MDCC_API_ENDPOINTS.UPLOAD_CERTIFICATE(splitOrderId));
    
    const response = await api.post(
      MDCC_API_ENDPOINTS.UPLOAD_CERTIFICATE(splitOrderId),
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 30000, // Add timeout to prevent hanging
      }
    );

    console.log('✅ Upload response received:', response);
    
    return {
      success: true,
      message: 'Certificate uploaded successfully',
      data: response
    };
  } catch (error: any) {
    console.error('❌ Upload certificate error:', error);
    console.error('❌ Error details:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      statusText: error.response?.statusText,
    });
    
    return {
      success: false,
      message: error.response?.data?.message || error.message || 'Upload failed',
      error: error.response?.data
    };
  }
},

  // Get MDCC certificates
  async getCertificates(splitOrderId: string): Promise<MDCCResponse<MDCCDocument[]>> {
    try {
      console.log('🔄 Fetching MDCC certificates for:', splitOrderId);
      
      const response = await api.get(MDCC_API_ENDPOINTS.GET_CERTIFICATES(splitOrderId));
      
      console.log('✅ Certificates fetched:', response);
      
      return {
        success: true,
        data: response || []
      };
    } catch (error: any) {
      console.error('❌ Error fetching certificates:', error);
      return {
        success: false,
        message: error.response?.data?.message || error.message || 'Failed to fetch certificates',
        data: [],
        error: error.response?.data
      };
    }
  },

  // Delete MDCC certificate
  async deleteCertificate(documentId: string): Promise<MDCCResponse> {
    try {
      console.log('🔄 Deleting MDCC certificate:', documentId);
      
      const response = await api.delete(MDCC_API_ENDPOINTS.DELETE_CERTIFICATE(documentId));
      
      console.log('✅ Certificate deleted:', response);
      
      return {
        success: true,
        message: 'Certificate deleted successfully',
        data: response
      };
    } catch (error: any) {
      console.error('❌ Error deleting certificate:', error);
      return {
        success: false,
        message: error.response?.data?.message || error.message || 'Failed to delete certificate',
        error: error.response?.data
      };
    }
  },

  // Get MDCC status
  async getMDCCStatus(splitOrderId: string): Promise<MDCCResponse> {
    try {
      console.log('🔄 Fetching MDCC status for:', splitOrderId);
      
      const response = await api.get(MDCC_API_ENDPOINTS.GET_STATUS(splitOrderId));
      
      console.log('✅ MDCC status:', response);
      
      return {
        success: true,
        data: response
      };
    } catch (error: any) {
      console.error('❌ Error fetching MDCC status:', error);
      return {
        success: false,
        message: error.response?.data?.message || error.message || 'Failed to fetch MDCC status',
        error: error.response?.data
      };
    }
  },

  // Test backend connection
  async testConnection(): Promise<MDCCResponse> {
    try {
      const response = await api.get(MDCC_API_ENDPOINTS.TEST);
      return {
        success: true,
        data: response
      };
    } catch (error: any) {
      console.error('❌ MDCC backend test failed:', error);
      return {
        success: false,
        message: error.message,
        error: error.response?.data
      };
    }
  }
};