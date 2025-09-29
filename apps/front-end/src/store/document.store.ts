// src/store/document.store.ts
import { create } from "zustand";
import { toast } from "react-toastify";
import { uploadDocument, getSignedUrl , updateExtractedData as updateExtractedDataService } from "../Service/document.service";

interface DocumentState {
  uploading: boolean;
  extractedData: any | null;
  signedUrl: string | null;
  uploadFile: (file: File, orderSplitId: string, userId: string) => Promise<void>;
  fetchSignedUrl: (path: string) => Promise<void>;
    updateExtractedData: (payload: any) => Promise<any>;
  clearExtractedData: () => void; 
}

export const useDocumentStore = create<DocumentState>((set) => ({
  uploading: false,
  extractedData: null,
  signedUrl: null,

uploadFile: async (file, orderSplitId, userId) => {
  set({ uploading: true });
  toast.info("Document uploaded successfully, extraction in progress…");

  try {
    const response = await uploadDocument({ file, orderSplitId, userId });
    console.log("extraction response", response);
    const { extractionErrors, extractionResults } = response || {};

    if (extractionErrors?.length) {
      toast.error(`Extraction failed: ${extractionErrors.join(", ")}`);
      set({ extractedData: null });
    } else if (extractionResults && extractionResults.success) {
      toast.success("Extraction successful!");

      // Map backend fields into frontend-friendly shape
      const extractedData = {
        paymentType: extractionResults.doc_type,
        lcNumber: extractionResults.mandatory?.lc_number?.value || "",
        amount: extractionResults.mandatory?.balance_amount?.value || "",
        currency: extractionResults.mandatory?.balance_amount?.currency || "",
        dateOfIssue: extractionResults.mandatory?.date_of_issue?.value || "",
        latestShipmentDate:
          extractionResults.mandatory?.latest_shipment_date?.value || "",
        sellerBeneficiary:
          extractionResults.mandatory?.seller_beneficiary?.value || "",
        applicantCustomer:
          extractionResults.mandatory?.applicant_customer?.value || "",
        issuingBank:
          extractionResults.generic?.issuing_bank_name?.value || "",
        advisingBank:
          extractionResults.generic?.advising_bank_name?.value || "",
      };

      set({ extractedData });
    } else {
      toast.warning("No extraction results found.");
      set({ extractedData: null });
    }
  } catch (err: any) {
    console.error("Upload/Extraction error:", err.response?.data || err.message);
    toast.error("Upload succeeded, but extraction failed.");
    set({ extractedData: null });
  } finally {
    set({ uploading: false });
  }
},


  fetchSignedUrl: async (path: string) => {
    try {
      const url = await getSignedUrl(path);
      set({ signedUrl: url });
    } catch (err) {
      toast.error("Failed to fetch signed document URL");
      set({ signedUrl: null });
    }
  },
   updateExtractedData: async (payload: any) => {
    const updated = await updateExtractedDataService(payload);
    set({ extractedData: updated }); // keep store in sync
    return updated;
  },

   clearExtractedData: () => {
    set({ extractedData: null });
  }
}));
