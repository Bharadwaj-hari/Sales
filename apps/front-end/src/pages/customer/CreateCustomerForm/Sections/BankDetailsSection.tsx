import React, { useRef, useState } from "react";
import {
     Banknote,
     Upload,
     Mail,
     Phone,
     Printer,
     FileText,
     Eye,
     Trash2,
     Loader2,
} from "lucide-react";
import SectionHeader from "../Shared/SectionHeader";
import { InputField } from "../../helper/components";
import { customerService } from "../../service/customer.service";
import PDFViewerSidebar from "../../../../components/common/pdfFileView/pdfView";
import { fileUploadService } from "../../service/file-upload.service";

// =============================================
// 1. REUSABLE FileUploadField (with upload, preview, remove)
// =============================================
interface FileUploadFieldProps {
     label: string;
     fieldName: string;
     existingFiles?: string[]; // S3 URLs from DB
     uploadedFilesMap: Record<string, { name: string; url?: string }[]>;
     onUpload: (files: FileList, fieldName: string) => Promise<void>;
     onRemoveExisting?: (fieldName: string, index: number) => void;
     onRemoveTemp?: (fieldName: string, index: number) => void;
     disabled?: boolean;
}

const FileUploadField: React.FC<FileUploadFieldProps> = ({
     label,
     fieldName,
     existingFiles = [],
     uploadedFilesMap,
     onUpload,
     onRemoveExisting,
     onRemoveTemp,
     disabled = false,
}) => {
     const [isDragging, setIsDragging] = useState(false);
     const [pdfViewer, setPdfViewer] = useState<{ isOpen: boolean; url: string; fileName: string }>(
          {
               isOpen: false,
               url: "",
               fileName: "",
          },
     );
     const [loadingPdf, setLoadingPdf] = useState<string | null>(null);
     const inputRef = useRef<HTMLInputElement>(null);

     const uploadedForField = uploadedFilesMap[fieldName] || [];

     const clickInput = () => {
          if (disabled) return;
          inputRef.current?.click();
     };

     const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
          if (disabled || !e.target.files?.length) return;
          onUpload(e.target.files, fieldName);
          e.currentTarget.value = "";
     };

     const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
          if (disabled) return;
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files?.length) {
               onUpload(e.dataTransfer.files, fieldName);
          }
     };

     const openPdfViewer = async (filePath: string, fileName: string) => {
          try {
               setLoadingPdf(filePath);
               const signedUrl = await customerService.getSignedURL(filePath);
               setPdfViewer({ isOpen: true, url: signedUrl, fileName: fileName || "Document" });
          } catch (e) {
               alert("Failed to load PDF");
          } finally {
               setLoadingPdf(null);
          }
     };

     const closePdfViewer = () => {
          setPdfViewer({ isOpen: false, url: "", fileName: "" });
     };

     const extractFileName = (url: string) =>
          url.split("/").pop()?.split("_").pop()?.split("?")[0] || "document.pdf";

     return (
          <div className="space-y-3">
               <label className="block text-sm font-medium text-gray-700">{label}</label>

               {/* Upload Area */}
               <div
                    className={`border-2 border-dashed rounded-lg p-4 transition-colors ${
                         isDragging ? "border-blue-400 bg-blue-50" : "border-gray-300"
                    } ${disabled ? "bg-gray-100 cursor-not-allowed" : "cursor-pointer hover:border-blue-400"}`}
                    onClick={clickInput}
                    onDragOver={(e) => {
                         if (disabled) return;
                         e.preventDefault();
                         setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={onDrop}
                    role={disabled ? undefined : "button"}
               >
                    <div className="flex flex-col items-center justify-center text-center">
                         <Upload
                              className={`w-8 h-8 mb-2 ${disabled ? "text-gray-300" : "text-gray-400"}`}
                         />
                         <p className={`text-sm ${disabled ? "text-gray-400" : "text-gray-600"}`}>
                              {disabled ? "Upload disabled" : "Click or drag to upload"}
                         </p>
                         <p className="text-xs text-gray-500">PDF only (Max 20MB)</p>
                         <input
                              ref={inputRef}
                              type="file"
                              accept=".pdf"
                              onChange={onInputChange}
                              className="hidden"
                              disabled={disabled}
                         />
                    </div>
               </div>

               {/* Existing Files */}
               {existingFiles.length > 0 && (
                    <div className="space-y-2">
                         <p className="text-sm font-medium text-gray-700">Existing Files:</p>
                         {existingFiles.map((url, idx) => {
                              const fileName = extractFileName(url);
                              return (
                                   <div
                                        key={`existing-${idx}`}
                                        className="flex items-center gap-2 p-2 bg-green-50 rounded-md"
                                   >
                                        <FileText className="w-4 h-4 text-green-600" />
                                        <span className="flex-1 text-sm text-green-700 break-words">
                                             {fileName}
                                        </span>
                                        {!disabled && onRemoveExisting && (
                                             <button
                                                  type="button"
                                                  onClick={() => onRemoveExisting(fieldName, idx)}
                                                  className="text-red-500 hover:text-red-700"
                                             >
                                                  <Trash2 className="w-4 h-4" />
                                             </button>
                                        )}
                                        <button
                                             type="button"
                                             onClick={() => openPdfViewer(url, fileName)}
                                             disabled={loadingPdf === url}
                                             className="text-blue-500 hover:text-blue-700 flex items-center gap-1 text-xs"
                                        >
                                             <Eye className="w-3 h-3" />
                                             {loadingPdf === url ? "Loading…" : "View"}
                                        </button>
                                   </div>
                              );
                         })}
                    </div>
               )}

               {/* Newly Uploaded */}
               {/*{uploadedForField.length > 0 && (
                    <div className="space-y-2">
                         <p className="text-sm font-medium text-gray-700">Newly Uploaded:</p>
                         {uploadedForField.map((file, idx) => (
                              <div
                                   key={`new-${idx}`}
                                   className="flex items-center gap-2 p-2 bg-blue-50 rounded-md"
                              >
                                   <FileText className="w-4 h-4 text-blue-600" />
                                   <span className="flex-1 text-sm text-blue-700 break-words">
                                        {file.name}
                                   </span>
                                   {file.url && (
                                        <button
                                             type="button"
                                             onClick={() => openPdfViewer(file.url!, file.name)}
                                             className="text-blue-500 hover:text-blue-700 flex items-center gap-1 text-xs"
                                        >
                                             <Eye className="w-3 h-3" /> View
                                        </button>
                                   )}
                                   {!disabled && onRemoveTemp && (
                                        <button
                                             type="button"
                                             onClick={() => onRemoveTemp(fieldName, idx)}
                                             className="text-red-500 hover:text-red-700"
                                        >
                                             <Trash2 className="w-4 h-4" />
                                        </button>
                                   )}
                              </div>
                         ))}
                    </div>
               )}*/}

               {/* PDF Viewer */}
               {pdfViewer.isOpen && (
                    <PDFViewerSidebar
                         fileUrl={pdfViewer.url}
                         onClose={closePdfViewer}
                         //fileName={pdfViewer.fileName}
                    />
               )}
          </div>
     );
};

// =============================================
// 2. Communication Option
// =============================================
interface CommOptionProps {
     icon: React.ReactNode;
     label: string;
     checked: boolean;
     onChange: () => void;
     disabled?: boolean;
}
const CommOption: React.FC<CommOptionProps> = ({ icon, label, checked, onChange, disabled }) => {
     return (
          <label
               className={`flex items-center space-x-3 p-3 rounded-lg border cursor-pointer transition ${
                    checked
                         ? "border-blue-500 bg-blue-50 text-blue-700"
                         : "border-gray-300 bg-white hover:bg-gray-50"
               } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
          >
               <input
                    type="radio"
                    name="preferredCommunication"
                    checked={checked}
                    onChange={onChange}
                    disabled={disabled}
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500"
               />
               <span className="flex items-center space-x-2">
                    {icon}
                    <span className="text-sm font-medium">{label}</span>
               </span>
          </label>
     );
};

// =============================================
// 3. Main BankDetailsSection
// =============================================
interface Props {
     isEditable: boolean;
     metadata: Record<string, any>;
     setMetadata: (key: string, value: any) => void;
     validationErrors: Record<string, string>;
     clearValidationError: (field: string) => void;
     hasSubmitted: boolean;
}

const BankDetailsSection: React.FC<Props> = ({
     isEditable,
     metadata,
     setMetadata,
     validationErrors,
     clearValidationError,
}) => {
     const [uploadedFilesMap, setUploadedFilesMap] = useState<
          Record<string, { name: string; url?: string }[]>
     >({});

     const bankFields = [
          { key: "accountHolderName", label: "Account Holder Name" },
          { key: "bankName", label: "Bank Name" },
          { key: "branchName", label: "Branch Name" },
          { key: "ifscCode", label: "IFSC Code" },
          { key: "accountNumber", label: "Account Number" },
     ];

     const communicationOptions = [
          { key: "Email", icon: <Mail className="w-4 h-4" />, label: "Email" },
          { key: "Fax", icon: <Printer className="w-4 h-4" />, label: "Fax" },
          { key: "Phone", icon: <Phone className="w-4 h-4" />, label: "Phone" },
     ];

     // =============================================
     // Upload Handler
     // =============================================
     const handleUpload = async (files: FileList, fieldName: string) => {
          const file = files[0];
          if (!file) return;

          if (file.size > 20 * 1024 * 1024) {
               alert("File must be ≤ 20 MB");
               return;
          }

          // Optimistic UI
          setUploadedFilesMap((prev) => ({
               ...prev,
               [fieldName]: [...(prev[fieldName] || []), { name: file.name }],
          }));

          try {
               const result = await fileUploadService.uploadFile(file); // <-- your upload() function
               const s3Url: string = result.url || result.data?.url;

               if (!s3Url) throw new Error("No URL returned");

               // Save to metadata
               const currentUrls = metadata[fieldName] || [];
               setMetadata(fieldName, [...currentUrls, s3Url]);

               // Update map with URL
               setUploadedFilesMap((prev) => ({
                    ...prev,
                    [fieldName]: prev[fieldName].map((f, i) =>
                         i === prev[fieldName].length - 1 ? { ...f, url: s3Url } : f,
                    ),
               }));
          } catch (err) {
               alert("Upload failed");
               setUploadedFilesMap((prev) => {
                    const copy = { ...prev };
                    copy[fieldName] = copy[fieldName].filter(
                         (_, i) => i !== copy[fieldName].length - 1,
                    );
                    return copy;
               });
          }
     };

     // =============================================
     // Remove Handlers
     // =============================================
     const handleRemoveExisting = (fieldName: string, index: number) => {
          const urls = metadata[fieldName] || [];
          const newUrls = urls.filter((_: any, i: number) => i !== index);
          setMetadata(fieldName, newUrls.length > 0 ? newUrls : undefined);
     };

     const handleRemoveTemp = (fieldName: string, index: number) => {
          setUploadedFilesMap((prev) => {
               const copy = { ...prev };
               copy[fieldName] = copy[fieldName].filter((_, i) => i !== index);
               if (copy[fieldName].length === 0) delete copy[fieldName];
               return copy;
          });
     };

     const selectedComm = metadata.preferredCommunication || "";
     const handleFieldChange = (key: string, value: any) => {
          setMetadata(key, value);
          if (validationErrors[key]) clearValidationError(key);
     };

     const handleCommunicationChange = (key: string) => {
          setMetadata("preferredCommunication", key);
          if (validationErrors.preferredCommunication)
               clearValidationError("preferredCommunication");
     };

     const hasCommunicationError = !!validationErrors.preferredCommunication;
     const hasBankProofError = !!validationErrors.bankProofDocument;

     return (
          <section className="bg-gray-50 p-6 rounded-xl space-y-6">
               <SectionHeader icon={<Banknote className="w-5 h-5" />} title="Bank Details" />

               {/* Bank Fields */}
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {bankFields.map((field, i) => (
                         <div key={field.key}>
                              <InputField
                                   label={field.label}
                                   value={metadata[field.key] || ""}
                                   onChange={(value) => handleFieldChange(field.key, value)}
                                   index={i}
                                   inputRef={undefined}
                                   disabled={!isEditable}
                                   hasError={!!validationErrors[field.key]}
                                   errorMessage={validationErrors[field.key]}
                              />
                         </div>
                    ))}
               </div>

               {/* Communication + Upload */}
               <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-gray-700">
                         Preferred Mode of Communication
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div className="space-y-3">
                              {communicationOptions.map((option) => (
                                   <CommOption
                                        key={option.key}
                                        icon={option.icon}
                                        label={option.label}
                                        checked={selectedComm === option.key}
                                        onChange={() => handleCommunicationChange(option.key)}
                                        disabled={!isEditable}
                                   />
                              ))}
                              {hasCommunicationError && (
                                   <p className="text-red-500 text-xs mt-1">
                                        {validationErrors.preferredCommunication}
                                   </p>
                              )}
                         </div>

                         {/* Bank Proof Upload */}
                         <FileUploadField
                              label="Upload Bank Proof (Cancelled Cheque / Passbook)"
                              fieldName="bankProofDocument"
                              existingFiles={metadata.bankProofDocument || []}
                              uploadedFilesMap={uploadedFilesMap}
                              onUpload={handleUpload}
                              onRemoveExisting={handleRemoveExisting}
                              onRemoveTemp={handleRemoveTemp}
                              disabled={!isEditable}
                         />
                    </div>
                    {hasBankProofError && (
                         <p className="text-red-500 text-xs mt-1">
                              {validationErrors.bankProofDocument}
                         </p>
                    )}
               </div>
          </section>
     );
};

export default BankDetailsSection;
