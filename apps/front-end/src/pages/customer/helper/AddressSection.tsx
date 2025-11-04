// components/AddressSection.tsx
import React from 'react';
import { Plus, Upload } from 'lucide-react';
import { Address } from '../types/customer';
import { AddressForm } from '../helper/components';
import { SectionHeader } from './SectionHeader';
import { FileUploadField } from './FileUpload';

interface AddressSectionProps {
  type: 'billing' | 'shipping' | 'general';
  title: string;
  icon: React.ReactNode;
  addresses: Address[];
  uploadedFiles: Record<string, {name: string, extractedData?: any}[]>;
  isDragging: string | null;
  isEditable: boolean;
  uploadGeneratedAddresses: Set<string>;
  onAddAddress: (type: 'billing' | 'shipping' | 'general') => void;
  onUpdateAddress: (id: string, address: Address) => void;
  onRemoveAddress: (id: string) => void;
  onSetPrimaryAddress: (id: string) => void;
  onFileUpload: (files: FileList, fieldName: string) => void;
  onFileRemove: (fieldName: string, index: number) => void;
  onDragStateChange: (fieldName: string | null) => void;
}

export const AddressSection: React.FC<AddressSectionProps> = React.memo(({
  type,
  title,
  icon,
  addresses,
  uploadedFiles,
  isDragging,
  isEditable,
  uploadGeneratedAddresses,
  onAddAddress,
  onUpdateAddress,
  onRemoveAddress,
  onSetPrimaryAddress,
  onFileUpload,
  onFileRemove,
  onDragStateChange
}) => {
  const actionButton = isEditable && (
    <button
      type="button"
      onClick={() => onAddAddress(type)}
      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
    >
      <Plus className="w-4 h-4" />
      Add {type === 'general' ? 'Address' : `${title}`}
    </button>
  );

  const getFileUploadFields = () => {
    switch (type) {
      case 'billing':
        return (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <FileUploadField
              label="GST Certificate"
              fieldName="billing_gstCertificate"
              uploadedFiles={uploadedFiles.billing_gstCertificate || []}
              isDragging={isDragging}
              disabled={!isEditable}
              required
              onFileUpload={onFileUpload}
              onFileRemove={onFileRemove}
              onDragStateChange={onDragStateChange}
            />
            <FileUploadField
              label="Intransit Declaration Certificate"
              fieldName="billing_intransitCertificate"
              uploadedFiles={uploadedFiles.billing_intransitCertificate || []}
              isDragging={isDragging}
              disabled={!isEditable}
              required
              onFileUpload={onFileUpload}
              onFileRemove={onFileRemove}
              onDragStateChange={onDragStateChange}
            />
          </div>
        );
      
      case 'shipping':
        return (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <FileUploadField
              label="GST Certificate"
              fieldName="shipping_gstCertificate"
              uploadedFiles={uploadedFiles.shipping_gstCertificate || []}
              isDragging={isDragging}
              disabled={!isEditable}
              required
              onFileUpload={onFileUpload}
              onFileRemove={onFileRemove}
              onDragStateChange={onDragStateChange}
            />
            <FileUploadField
              label="Intransit Declaration Certificate"
              fieldName="shipping_intransitCertificate"
              uploadedFiles={uploadedFiles.shipping_intransitCertificate || []}
              isDragging={isDragging}
              disabled={!isEditable}
              required
              onFileUpload={onFileUpload}
              onFileRemove={onFileRemove}
              onDragStateChange={onDragStateChange}
            />
          </div>
        );
      
      case 'general':
        return (
          <div className="mt-6">
            <FileUploadField
              label="Upload Address Proof"
              fieldName="addressProof"
              uploadedFiles={uploadedFiles.addressProof || []}
              isDragging={isDragging}
              disabled={!isEditable}
              required
              onFileUpload={onFileUpload}
              onFileRemove={onFileRemove}
              onDragStateChange={onDragStateChange}
            />
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <section className="bg-gray-50 p-6 rounded-xl">
      <SectionHeader icon={icon} title={title} action={actionButton} />
      
      {/* Address Forms */}
      {addresses.length > 0 ? (
        <div className="space-y-4 mb-6">
          {addresses.map((address) => (
            <AddressForm
              key={address.id}
              address={address}
              onChange={(updatedAddress) => onUpdateAddress(address.id, updatedAddress)}
              onRemove={() => onRemoveAddress(address.id)}
              onSetPrimary={() => onSetPrimaryAddress(address.id)}
              isPrimary={address.isPrimary || false}
              disabled={!isEditable}
             // isUploadGenerated={true}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500 mb-6">
            
          <Upload className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p>No {type} addresses added yet</p>
          <p className="text-sm text-gray-400 mt-1">
            Upload documents to automatically create addresses or click "Add {type === 'general' ? 'Address' : title}"
          </p>
        </div>
      )}

      {/* File Upload Section */}
      {getFileUploadFields()}
    </section>
  );
});