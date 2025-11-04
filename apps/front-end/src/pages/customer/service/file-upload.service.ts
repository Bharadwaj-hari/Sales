import { API_BASE_URL } from "../../../config/url.config";
import { api } from "Service/api.service";

// services/file-upload.service.ts
export interface UploadResponse {
  url: string;
  key: string;
  fileName: string;
  size: number;
}

class FileUploadService {
  private baseUrl = '/customers/upload'; // Your backend upload endpoint

  async uploadFile(file: File): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch(API_BASE_URL + this.baseUrl, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }

    return response.json();
  }

  async uploadMultipleFiles(files: FileList): Promise<UploadResponse[]> {
    const uploadPromises = Array.from(files).map(file => this.uploadFile(file));
    return Promise.all(uploadPromises);
  }

  validateFile(file: File, allowedTypes: string[] = ['application/pdf'], maxSize: number = 10 * 1024 * 1024): boolean {
    if (!allowedTypes.includes(file.type)) {
      throw new Error(`File type not allowed. Only ${allowedTypes.join(', ')} are allowed.`);
    }

    if (file.size > maxSize) {
      throw new Error(`File size too large. Maximum size is ${maxSize / 1024 / 1024}MB.`);
    }

    return true;
  }
}

export const fileUploadService = new FileUploadService();