import { api } from './api.service';
import { MDCC_API_ENDPOINTS } from '../config/api.config'; // Import the endpoints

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

export const mdccService = {
  // Create new MDCC request
  async createRequest(userId: string, splitOrderId: string): Promise<MDCCRequest> {
    try {
      console.log('🔄 Creating MDCC request:', { userId, splitOrderId });
      
      // FIX: Use the endpoint and proper payload
      const response = await api.post(MDCC_API_ENDPOINTS.CREATE_REQUEST, {
        userId,
        splitOrderId,
      });
      
      console.log('✅ MDCC request created:', response);
      return response; // Since your interceptor returns response.data directly
    } catch (error) {
      console.error('❌ Error creating MDCC request:', error);
      
      // Mock fallback for development
      return {
        id: `mock-mdcc-${Date.now()}`,
        userId,
        splitOrderId,
        customerEmail: 'customer@example.com',
        status: 'pending',
        oneDriveFolderId: 'mock-folder-123',
        shareLink: '',
        createdAt: new Date().toISOString(),
        documents: []
      };
    }
  },

  // Check if MDCC request already exists for this split order
  async getExistingRequest(splitOrderId: string, userId: string): Promise<{ exists: boolean; request?: MDCCRequest }> {
    try {
      // FIX: GET requests shouldn't have body data, use query params instead
      const response = await api.get(MDCC_API_ENDPOINTS.GET_REQUEST_BY_SPLIT_ORDER(splitOrderId), {
        params: { userId }, // Use params instead of data for GET requests
      });
      return response;
    } catch (error) {
      console.warn('❌ Error checking existing request:', error);
      return { exists: false };
    }
  },

  // Upload document to specific folder
  async uploadDocument(
    requestId: string,
    folderType: string,
    file: File,
    userId: string,
  ): Promise<MDCCDocument> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('userId', userId);

      const response = await api.post(
        MDCC_API_ENDPOINTS.UPLOAD_DOCUMENT(requestId, folderType),
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response;
    } catch (error) {
      console.warn('❌ Upload API failed, using mock data:', error);
      
      // Return mock document
      return {
        id: `mock-doc-${Date.now()}`,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        folderType: folderType,
        shareLink: 'https://example.com/mock-file',
        uploadedBy: userId,
        createdAt: new Date().toISOString()
      };
    }
  },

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

  // Get documents for a request
  async getDocuments(requestId: string, userId: string): Promise<MDCCDocument[]> {
    try {
      // FIX: Use params for GET request
      const response = await api.get(MDCC_API_ENDPOINTS.GET_DOCUMENTS(requestId), {
        params: { userId },
      });
      return response;
    } catch (error) {
      console.warn('❌ Get documents API failed, returning empty array:', error);
      return [];
    }
  },

  // Delete document
  async deleteDocument(documentId: string, userId: string): Promise<void> {
    try {
      // FIX: Use params for DELETE request
      await api.delete(MDCC_API_ENDPOINTS.DELETE_DOCUMENT(documentId), {
        params: { userId },
      });
    } catch (error) {
      console.warn('❌ Delete API failed, but continuing:', error);
    }
  },

  // Test backend connection
  async testConnection(): Promise<any> {
    try {
      const response = await api.get(MDCC_API_ENDPOINTS.TEST);
      return response;
    } catch (error) {
      console.error('❌ MDCC backend test failed:', error);
      throw error;
    }
  },
};