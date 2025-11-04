// path: src/pages/customers/components/shared/FileUploadField.tsx
import React, { useState } from "react";
import { Upload, FileText } from "lucide-react";

interface Props {
  label: string;
  fieldName: string;
  addressId?: string;
  multiple?: boolean;
  accept?: string;
  disabled?: boolean;
  // uploadedFiles map from parent: Record<string, { name: string; extractedData?: any; addressId?: string }[]>
  uploadedFiles: Record<string, { name: string; extractedData?: any; addressId?: string }[]>;
  // parent handler to upload files (FileList, fieldName, addressId?)
  onUpload: (files: FileList, fieldName: string, addressId?: string) => Promise<void>;
  // optional remove callback (parent should update state)
  onRemove?: (fieldName: string, index: number, addressId?: string) => void;
}

const FileUploadField: React.FC<Props> = ({
  label,
  fieldName,
  addressId,
  multiple = true,
  accept = ".pdf",
  disabled = false,
  uploadedFiles,
  onUpload,
  onRemove,
}) => {
  const [isDragging, setIsDragging] = useState(false);

  const localFiles = uploadedFiles[fieldName] || [];

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUpload(e.dataTransfer.files, fieldName, addressId);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.target.files && e.target.files.length > 0) {
      onUpload(e.target.files, fieldName, addressId);
      e.currentTarget.value = "";
    }
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>

      <div
        className={`mt-2 border-2 border-dashed rounded-lg p-4 transition-colors ${isDragging ? "border-blue-400 bg-blue-50" : "border-gray-300 hover:border-blue-400 cursor-pointer" } ${disabled ? "bg-gray-100 cursor-not-allowed" : ""}`}
        onDragOver={(e) => {
          if (disabled) return;
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => {
          if (disabled) return;
          const input = document.getElementById(fieldName) as HTMLInputElement | null;
          input?.click();
        }}
        role="button"
        tabIndex={0}
      >
        <div className="flex flex-col items-center justify-center">
          <Upload className={`w-8 h-8 mb-2 ${disabled ? "text-gray-300" : "text-gray-400"}`} />
          <span className={`text-sm text-center ${disabled ? "text-gray-400" : "text-gray-600"}`}>
            {disabled ? "File upload disabled" : "Click to upload or drag and drop"}
            <br />
            <span className="text-xs text-gray-500">PDF files only (Max 20MB each)</span>
          </span>

          <input
            id={fieldName}
            type="file"
            accept={accept}
            multiple={multiple}
            onChange={handleInputChange}
            className="hidden"
            aria-hidden
            disabled={disabled}
          />
        </div>
      </div>

      {/* Uploaded files list */}
      {localFiles.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-sm font-medium text-gray-700">Uploaded files:</p>
          {localFiles.map((f, idx) => {
            const fileName = f.name || (typeof f === "string" ? f.split("/").pop() : `document_${idx + 1}.pdf`);
            return (
              <div key={idx} className="flex items-center gap-2 text-sm bg-green-50 px-3 py-2 rounded-md">
                <FileText className="w-4 h-4 text-green-600" />
                <span className="flex-1 text-green-600 break-words">{fileName}</span>
                {!disabled && onRemove && (
                  <button
                    type="button"
                    onClick={() => onRemove(fieldName, idx, addressId)}
                    className="text-red-500 hover:text-red-700 text-xs"
                  >
                    Remove
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FileUploadField;
