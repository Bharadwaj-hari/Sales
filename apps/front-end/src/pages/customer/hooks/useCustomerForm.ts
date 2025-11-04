// hooks/useCustomerForm.ts
import { useState, useCallback, useEffect } from 'react';
import { useCustomerStore } from '../../../store/customer.store';
import { CustomerData, ExtractedFileData } from '../types/customer';

export const useCustomerForm = (rowData: CustomerData | null) => {
  const { customerName, email, contactNo, metadata, setField, setMetadata, reset } = useCustomerStore();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, {name: string, extractedData?: ExtractedFileData}[]>>({});
  const [addresses, setAddresses] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);

  const isEditable = !rowData || rowData.status === 'draft' || rowData.status === 'rejected' || isEditing;

  // Initialize form
  useEffect(() => {
    if (rowData) {
      setField('customerName', rowData.customerName);
      setField('email', rowData.email);
      setField('contactNo', rowData.contactNo);

      if (rowData.metadata) {
        Object.entries(rowData.metadata).forEach(([key, value]) => {
          if (key !== 'addresses') setMetadata(key, value);
        });
        if (rowData.metadata.addresses) {
          setAddresses(rowData.metadata.addresses);
        }
      }
      setIsEditing(rowData.status !== 'approved');
    }

    return () => {
      reset();
      setUploadedFiles({});
      setAddresses([]);
      setIsEditing(false);
    };
  }, [rowData, setField, setMetadata, reset]);

  return {
    customerName,
    email,
    contactNo,
    metadata,
    isSubmitting,
    uploadedFiles,
    addresses,
    isEditing,
    isEditable,
    setIsSubmitting,
    setUploadedFiles,
    setAddresses,
    setIsEditing,
    setField,
    setMetadata
  };
};
