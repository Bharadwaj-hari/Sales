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
