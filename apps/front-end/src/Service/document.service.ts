// src/Service/document.service.ts
import { api } from "./api.service";

export interface UploadDocumentPayload {
  file: File;
  orderSplitId: string;
  userId: string;
}

export const uploadDocument = async ({ file, orderSplitId, userId }: UploadDocumentPayload) => {
  const formData = new FormData();
  formData.append("files", file);
  formData.append("orderSplitId", orderSplitId);
  formData.append("userId", userId);

  return api.post("/documents/upload", formData);
};

/**
 * Fetch a signed download URL for a given path
 */
export async function getSignedUrl(path: string): Promise<string> {
  try {
    const response = await api.post<{ success: boolean; url: string }>(
      "/documents/get_url",
      { path }
    );

    if (response.path) {
      return response.path; // backend should return the signed URL here
    } else {
      throw new Error("Failed to fetch signed URL");
    }
  } catch (error) {
    console.error("Error fetching signed URL:", error);
    throw error;
  }
}

export const updateExtractedData = async (payload: any) => {
  try {
    const { data } = await api.put(`/documents/extracted-data`, payload);
    return data;
  } catch (error) {
    console.error("Error updating extracted data:", error);
    throw error;
  }
};
