// hooks/useFileUpload.ts
import { useState, useCallback } from 'react';
import { fileUploadService } from '../service/file-upload.service';
import { ExtractedFileData } from '../types/customer';

export const useFileUpload = () => {
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, {name: string, extractedData?: ExtractedFileData}[]>>({});
  const [isDragging, setIsDragging] = useState<string | null>(null);

  const handleFileUpload = useCallback(async (files: FileList, fieldName: string, onExtractedData?: (data: ExtractedFileData, fieldName: string, fileName: string) => void) => {
    if (!files?.length) return;

    const fileArray = Array.from(files).filter(
      file => file.type === 'application/pdf' && file.size <= 20 * 1024 * 1024
    );

    if (fileArray.length === 0) {
      alert('Please upload valid PDF files (max 20MB each).');
      return;
    }

    const newUploadedFiles = { ...uploadedFiles };
    newUploadedFiles[fieldName] = [
      ...(newUploadedFiles[fieldName] || []),
      ...fileArray.map(f => ({ name: f.name })),
    ];
    setUploadedFiles(newUploadedFiles);

    try {
      const uploadResults = await fileUploadService.uploadMultipleFiles(files);
      
      const updatedFiles = [...(newUploadedFiles[fieldName] || [])];
      uploadResults.forEach((result, index) => {
        if (result.data?.extractedData) {
          updatedFiles[index] = {
            ...updatedFiles[index],
            extractedData: result.data.extractedData
          };
          // Call callback for each file with extracted data
          onExtractedData?.(result.data.extractedData, fieldName, fileArray[index].name);
        }
      });
      
      newUploadedFiles[fieldName] = updatedFiles;
      setUploadedFiles(newUploadedFiles);

    } catch (error: any) {
      console.error(`Upload failed for ${fieldName}:`, error);
      alert(`Upload failed: ${error.message}`);
    }
  }, [uploadedFiles]);

  const removeFile = useCallback((fieldName: string, index: number) => {
    setUploadedFiles(prev => {
      const newFiles = { ...prev };
      if (newFiles[fieldName]) {
        newFiles[fieldName] = newFiles[fieldName].filter((_, i) => i !== index);
      }
      return newFiles;
    });
  }, []);

  return {
    uploadedFiles,
    isDragging,
    setIsDragging,
    handleFileUpload,
    removeFile
  };
};