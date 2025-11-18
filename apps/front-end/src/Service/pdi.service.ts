// src/services/pdi.service.ts
import { api } from "./api.service";

export interface PDIStatus {
  PDIRequested: boolean;
  PDIRequestedAt: string | null;
  PDIRequestedBy: string | null;
  orderNumber?: string;
}

export interface PDIRequestResponse {
  success: boolean;
  message: string;
  data: {
    id: string;
    soNumber: string;
    PDIRequested: boolean;
    PDIRequestedAt: string;
    PDIRequestedBy: string;
  };
}

export interface PDIStatusResponse {
  success: boolean;
  data: PDIStatus;
}

export interface PDICanRequestResponse {
  success: boolean;
  data: {
    canRequest: boolean;
  };
}

export const pdiService = {
  async requestPDI(orderSplitId: string, requestedBy: string): Promise<PDIRequestResponse> {
    const response = await api.post<PDIRequestResponse>(
      `/pdi/request/${orderSplitId}`,
      { requestedBy }
    );
    return response;
  },

  async getPDIStatus(orderSplitId: string): Promise<PDIStatus> {
    const response = await api.get<PDIStatusResponse>(
      `/pdi/status/${orderSplitId}`
    );
    return response;
  },

  async canRequestPDI(orderSplitId: string): Promise<boolean> {
    const response = await api.get<PDICanRequestResponse>(
      `/pdi/can-request/${orderSplitId}`
    );
    return response;
  },
};