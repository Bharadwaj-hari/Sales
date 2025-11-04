// components/FileUploadField.tsx
import React, { useRef } from 'react';
import { Upload, FileText, Map } from 'lucide-react';

interface FileUploadFieldProps {
  label: string;
  fieldName: string;
  uploadedFiles: { name: string; extractedData?: any }[];
  isDragging: string | null;
  disabled?: boolean;
  required?: boolean;
  onFileUpload: (files: FileList, fieldName: string) => void;
  onFileRemove: (fieldName: string, index: number) => void;
  onDragStateChange: (fieldName: string | null) => void;
}

export const FileUploadField: React.FC<FileUploadFieldProps> = React.memo(({
  label,
  fieldName,
  uploadedFiles,
  isDragging,
  disabled = false,
  required = false,
  onFileUpload,
  onFileRemove,
  onDragStateChange
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileInputClick = (e: React.MouseEvent) => {
    if (disabled) return;
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled || !e.target.files) return;
    onFileUpload(e.target.files, fieldName);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    onFileUpload(e.dataTransfer.files, fieldName);
    onDragStateChange(null);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    onDragStateChange(fieldName);
  };

  const handleDragLeave = () => {
    if (disabled) return;
    onDragStateChange(null);
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        multiple
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled}
      />

      <div
        className={`mt-2 border-2 border-dashed rounded-lg p-4 transition-colors ${
          isDragging === fieldName 
            ? 'border-blue-400 bg-blue-50' 
            : disabled 
            ? 'border-gray-200 bg-gray-100 cursor-not-allowed' 
            : 'border-gray-300 hover:border-blue-400 cursor-pointer'
        }`}
        onClick={handleFileInputClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        tabIndex={disabled ? -1 : 0}
        role={disabled ? undefined : "button"}
      >
        <div className="flex flex-col items-center justify-center">
          <Upload className={`w-8 h-8 mb-2 ${disabled ? 'text-gray-300' : 'text-gray-400'}`} />
          <span className={`text-sm text-center ${disabled ? 'text-gray-400' : 'text-gray-600'}`}>
            {disabled ? 'File upload disabled' : 'Click to upload or drag and drop'}
            <br />
            <span className="text-xs text-gray-500">PDF files only (Max 20MB each)</span>
          </span>
        </div>
      </div>

      {uploadedFiles.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-sm font-medium text-gray-700">Uploaded files:</p>
          {uploadedFiles.map((file, index) => (
            <div key={index} className="flex items-center gap-2 text-sm bg-green-50 px-3 py-2 rounded-md">
              <FileText className="w-4 h-4 text-green-600" />
              <span className="flex-1 text-green-600">{file.name}</span>
              {file.extractedData && (
                <Map className="w-4 h-4 text-blue-500" title="Data extracted automatically" />
              )}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => onFileRemove(fieldName, index)}
                  className="text-red-500 hover:text-red-700 text-xs"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
});