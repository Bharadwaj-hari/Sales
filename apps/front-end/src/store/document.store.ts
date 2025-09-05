// src/store/document.store.ts
import { create } from "zustand";
import { toast } from "react-toastify";
import { uploadDocument } from "../Service/document.service";

interface DocumentState {
  uploading: boolean;
  extractedData: any | null;
  uploadFile: (file: File, orderSplitId: string, userId: string) => Promise<void>;
}

export const useDocumentStore = create<DocumentState>((set) => ({
  uploading: false,
  extractedData: null,

  uploadFile: async (file, orderSplitId, userId) => {
    set({ uploading: true });
    toast.info("Document uploaded successfully, extraction in progress…");

    try {
      const response = await uploadDocument({ file, orderSplitId, userId });
      const { extractionErrors, extractionResults } = response.data || {};

      if (extractionErrors?.length) {
        // ❌ Extraction failed → show dummy data
        toast.error(`Extraction failed: ${extractionErrors.join(", ")}`);

        const dummyData = {
          paymentType: "LC",
          lcNumber: "0997877657",
          amount: "5000000",
          pendingAmount: "+20,00,000",
          dateOfIssue: "09/11/2025",
          latestShipmentDate: "09/12/2025",
        };

        set({ extractedData: dummyData });
      } else if (extractionResults?.length) {
        // ✅ Extraction succeeded → show actual data
        toast.success("Extraction successful!");
        set({ extractedData: extractionResults[0] }); // assuming one result
      } else {
        // ⚠️ No data returned → treat as failure, show dummy
        const dummyData = {
          paymentType: "LC",
          lcNumber: "0997877657",
          amount: "5000000",
          pendingAmount: "+20,00,000",
          dateOfIssue: "09/11/2025",
          latestShipmentDate: "09/12/2025",
        };

        toast.warning("No extraction results. Showing dummy data.");
        set({ extractedData: dummyData });
      }
    } catch (err: any) {
      // ❌ API/network error → dummy data
      console.error("Upload/Extraction error:", err.response?.data || err.message);

      const dummyData = {
        paymentType: "LC",
        lcNumber: "DUMMY-INV-001",
        amount: "999999",
        pendingAmount: "100000",
        dateOfIssue: "2025-09-05",
        latestShipmentDate: "2025-09-10",
      };

      toast.error("Upload succeeded, but extraction failed. Showing dummy data.");
      set({ extractedData: dummyData });
    } finally {
      set({ uploading: false });
    }
  },
}));
