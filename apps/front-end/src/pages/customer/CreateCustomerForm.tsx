// components/CreateCustomerForm.tsx
import React, { useState, useRef, useEffect } from 'react';
import { useCustomerStore } from '../../store/customer.store';
import { customerService } from './service/customer.service';
import { fileUploadService } from './service/file-upload.service';
import { Upload, FileText, Building, Mail, Phone, MapPin, Globe, CreditCard, User, Truck, Banknote as Bank } from 'lucide-react';
 const InputField: React.FC<{
    label: string;
    type?: string;
    value?: string;
    onChange: (value: string) => void;
    required?: boolean;
    icon?: React.ReactNode;
    inputRef: React.RefObject<HTMLInputElement>;
    index: number;
  }> = ({ label, type = 'text', value, onChange, required = false, icon, inputRef, index }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
            {icon}
          </div>
        )}
        <input
          type={type}
          value={value || ''}
          onChange={(e) => {
            console.log(`Input changed: ${label}`, e.target.value);
            e.stopPropagation();
            onChange(e.target.value);
          }}
          onKeyDown={(e) => {
            console.log(`Key down on ${label}:`, e.key);
            // handleKeyDown(e, index);
          }}
          onClick={(e) => {
            e.stopPropagation();
            console.log(`Clicked input: ${label}, attempting to focus`,inputRef);
            
            inputRef?.current?.focus();
            if (document.activeElement === inputRef.current) {
              console.log(`Focus successful on ${label}`);
            } else {
              console.warn(`Focus failed on ${label}, active element:`, document.activeElement);
            }
          }}
          onFocus={() => console.log(`Focus event on ${label}`)}
          className={`w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors ${
            icon ? 'pl-10' : ''
          }`}
          required={required}
          ref={inputRef}
        />
      </div>
    </div>
  );

  
const CreateCustomerForm: React.FC = () => {
  const {
    customerName,
    email,
    contactNo,
    status,
    metadata,
    setField,
    setMetadata,
    reset,
  } = useCustomerStore();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, string[]>>({});
  const [isDragging, setIsDragging] = useState<string | null>(null);

  // Create refs for all input fields upfront
  const inputFieldsCount = 30; // Total number of input fields
  const inputRefs = useRef<Array<HTMLInputElement | null>>(
    Array(inputFieldsCount).fill(null)
  );
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Debug ref assignments
  useEffect(() => {
    console.log('Input refs assigned:', inputRefs.current);
  }, []);

  const handleFileUpload = async (files: FileList, fieldName: string) => {
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files).filter(
      file => file.type === 'application/pdf' && file.size <= 10 * 1024 * 1024
    );
    if (fileArray.length === 0) {
      alert('Please upload valid PDF files (max 10MB each).');
      return;
    }

    const newUploadedFiles = { ...uploadedFiles };
    newUploadedFiles[fieldName] = [
      ...(newUploadedFiles[fieldName] || []),
      ...fileArray.map(f => f.name),
    ];
    setUploadedFiles(newUploadedFiles);

    try {
      const uploadResults = await fileUploadService.uploadMultipleFiles(files);
      const fileUrls = uploadResults.map(result => result.url);
      
      setMetadata(fieldName, [
        ...(metadata[fieldName] as string[] || []),
        ...fileUrls,
      ]);

      if (fileInputRefs.current[fieldName]) {
        fileInputRefs.current[fieldName]!.value = '';
      }
    } catch (error: any) {
      console.error(`Failed to upload files for ${fieldName}:`, error);
      alert(`Failed to upload files: ${error.message}`);
      newUploadedFiles[fieldName] = newUploadedFiles[fieldName] || [];
      setUploadedFiles(newUploadedFiles);
    }
  };

  const handleSubmit = async (e: React.FormEvent, isDraft = false) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await customerService.createCustomer({
        customerName,
        email,
        contactNo,
        status: isDraft ? 'Draft' : status,
        metadata,
      });
      
      alert(isDraft ? 'Customer saved as draft!' : 'Customer sent for approval!');
      reset();
      setUploadedFiles({});
    } catch (err) {
      console.error('Error saving customer:', err);
      alert('Error saving customer. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      console.log(`Enter pressed on input ${index}, moving to ${index + 1}`);
      const nextIndex = index + 1;
      if (nextIndex < inputRefs.current.length) {
        inputRefs.current[nextIndex]?.focus();
        if (document.activeElement === inputRefs.current[nextIndex]) {
          console.log(`Focus successful on input ${nextIndex}`);
        } else {
          console.warn(`Focus failed on input ${nextIndex}, active element:`, document.activeElement);
        }
      }
    }
  };

  const SectionHeader: React.FC<{ icon: React.ReactNode; title: string }> = ({ icon, title }) => (
    <div className="flex items-center gap-3 mb-6 pb-3 border-b border-gray-200">
      <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
        {icon}
      </div>
      <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
    </div>
  );

 

  const FileUploadField: React.FC<{
    label: string;
    fieldName: string;
    accept?: string;
    multiple?: boolean;
    required?: boolean;
  }> = ({ label, fieldName, accept = '.pdf', multiple = true, required = false }) => {
    const handleFileInputClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      console.log(`Clicked file upload for ${fieldName}`);
      fileInputRefs.current[fieldName]?.click();
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      console.log(`File input changed for ${fieldName}:`, e.target.files);
      if (e.target.files && e.target.files.length > 0) {
        handleFileUpload(e.target.files, fieldName);
      }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      console.log(`Dropped files on ${fieldName}:`, e.dataTransfer.files);
      setIsDragging(null);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFileUpload(e.dataTransfer.files, fieldName);
      }
    };

    return (
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        
        <div className="relative">
          <input
            ref={(el) => (fileInputRefs.current[fieldName] = el)}
            type="file"
            accept={accept}
            multiple={multiple}
            onChange={handleFileChange}
            className="hidden"
            id={fieldName}
          />
        </div>

        <div 
          className={`mt-2 border-2 border-dashed rounded-lg p-4 transition-colors ${
            isDragging === fieldName ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-blue-400'
          } cursor-pointer`}
          onClick={handleFileInputClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              console.log(`Enter/Space pressed on file upload for ${fieldName}`);
              handleFileInputClick(e as any);
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            console.log(`Dragging over ${fieldName}`);
            setIsDragging(fieldName);
          }}
          onDragLeave={() => {
            console.log(`Drag left ${fieldName}`);
            setIsDragging(null);
          }}
          onDrop={handleDrop}
          tabIndex={0}
          role="button"
          aria-label={`Upload ${label}`}
        >
          <div className="flex flex-col items-center justify-center">
            <Upload className="w-8 h-8 text-gray-400 mb-2" />
            <span className="text-sm text-gray-600 text-center">
              Click to upload or drag and drop
              <br />
              <span className="text-xs text-gray-500">PDF files only (Max 10MB each)</span>
            </span>
          </div>
        </div>

        {uploadedFiles[fieldName]?.length > 0 && (
          <div className="mt-3 space-y-2">
            <p className="text-sm font-medium text-gray-700">Uploaded files:</p>
            {uploadedFiles[fieldName].map((fileName, index) => (
              <div key={index} className="flex items-center gap-2 text-sm text-green-600 bg-green-50 px-3 py-2 rounded-md">
                <FileText className="w-4 h-4" />
                <span className="flex-1">{fileName}</span>
                <button
                  type="button"
                  onClick={() => {
                    console.log(`Removing file ${fileName} from ${fieldName}`);
                    const newUploadedFiles = { ...uploadedFiles };
                    newUploadedFiles[fieldName] = newUploadedFiles[fieldName].filter((_, i) => i !== index);
                    setUploadedFiles(newUploadedFiles);
                    const currentUrls = (metadata[fieldName] as string[] || []).filter((_, i) => i !== index);
                    setMetadata(fieldName, currentUrls);
                  }}
                  className="text-red-500 hover:text-red-700 text-xs"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const inputFields = [
    { label: 'Company Name', value: customerName, onChange: (value: string) => setField('customerName', value), required: true, icon: <Building className="w-4 h-4" /> },
    { label: 'E-mail', type: 'email', value: email, onChange: (value: string) => setField('email', value), required: true, icon: <Mail className="w-4 h-4" /> },
    { label: 'Contact No', type: 'tel', value: contactNo, onChange: (value: string) => setField('contactNo', value), required: true, icon: <Phone className="w-4 h-4" /> },
    { label: 'Contact Person', value: metadata.contactPerson as string, onChange: (value: string) => setMetadata('contactPerson', value), icon: <User className="w-4 h-4" /> },
    { label: 'Address', value: metadata.address as string, onChange: (value: string) => setMetadata('address', value), icon: <MapPin className="w-4 h-4" /> },
    { label: 'City', value: metadata.city as string, onChange: (value: string) => setMetadata('city', value), icon: <MapPin className="w-4 h-4" /> },
    { label: 'District', value: metadata.district as string, onChange: (value: string) => setMetadata('district', value), icon: <MapPin className="w-4 h-4" /> },
    { label: 'Country', value: metadata.country as string, onChange: (value: string) => setMetadata('country', value), icon: <Globe className="w-4 h-4" /> },
    { label: 'Pin Code', value: metadata.pinCode as string, onChange: (value: string) => setMetadata('pinCode', value), icon: <MapPin className="w-4 h-4" /> },
    { label: 'Mobile No', type: 'tel', value: metadata.mobileNo as string, onChange: (value: string) => setMetadata('mobileNo', value), icon: <Phone className="w-4 h-4" /> },
    ...['Address', 'City', 'District', 'Country', 'Pin Code'].map((label) => ({
      label,
      value: metadata[`billing_${label.replace(/\s+/g, '').toLowerCase()}`] as string,
      onChange: (value: string) => setMetadata(`billing_${label.replace(/\s+/g, '').toLowerCase()}`, value),
      icon: <MapPin className="w-4 h-4" />,
    })),
    ...['Address', 'City', 'District', 'Country', 'Pin Code'].map((label) => ({
      label,
      value: metadata[`shipping_${label.replace(/\s+/g, '').toLowerCase()}`] as string,
      onChange: (value: string) => setMetadata(`shipping_${label.replace(/\s+/g, '').toLowerCase()}`, value),
      icon: <MapPin className="w-4 h-4" />,
    })),
    ...['PAN No', 'CIN', 'IEC No', 'GST No'].map((label) => ({
      label,
      value: metadata[label.replace(/\s+/g, '').toLowerCase()] as string,
      onChange: (value: string) => setMetadata(label.replace(/\s+/g, '').toLowerCase(), value),
      icon: <FileText className="w-4 h-4" />,
    })),
    ...['Bank Name', 'Account No', 'Branch', 'IFSC Code', 'MICR Code', 'Account Holder Name'].map((label) => ({
      label,
      value: metadata[label.replace(/\s+/g, '').toLowerCase()] as string,
      onChange: (value: string) => setMetadata(label.replace(/\s+/g, '').toLowerCase(), value),
      icon: <Bank className="w-4 h-4" />,
    })),
  ];

  return (
    <form
      onSubmit={(e) => handleSubmit(e)}
      className="max-w-7xl mx-auto bg-white p-8 rounded-2xl shadow-lg space-y-8"
    >
      <div className="flex justify-between items-center border-b pb-6">
        <div>
          <h1 className="text-3xl font-bold text-headingText">Create New Customer</h1>
          <p className="text-gray-600 mt-1">Fill in the customer details below</p>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-500">
            <p>Created On: {new Date().toLocaleDateString()}</p>
            <p className="font-medium text-gray-700">Status: {status || 'Draft'}</p>
          </div>
        </div>
      </div>

      <section className="bg-gray-50 p-6 rounded-xl">
        <SectionHeader icon={<Building className="w-5 h-5" />} title="Customer Information" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <InputField
            {...inputFields[0]}
            inputRef={inputRefs.current[0] as any}
            index={0}
          />
        </div>
      </section>

      <section className="bg-gray-50 p-6 rounded-xl">
        <SectionHeader icon={<User className="w-5 h-5" />} title="General Information" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {inputFields.slice(1, 10).map((field, index) => (
            <InputField
              key={field.label}
              {...field}
              inputRef={inputRefs.current[index + 1] as any}
              index={index + 1}
            />
          ))}
        </div>
        <div className="mt-6">
          <FileUploadField
            label="Upload Address Proof"
            fieldName="addressFiles"
            required
          />
        </div>
      </section>

      <section className="bg-gray-50 p-6 rounded-xl">
        <SectionHeader icon={<CreditCard className="w-5 h-5" />} title="Billing to Party" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {inputFields.slice(10, 15).map((field, index) => (
            <InputField
              key={field.label}
              {...field}
              inputRef={inputRefs.current[index + 10] as any}
              index={index + 10}
            />
          ))}
          <FileUploadField
            label="GST Certificate"
            fieldName="billing_gstCertificate"
            required
          />
          <FileUploadField
            label="Intransit Declaration Certificate"
            fieldName="billing_intransitCertificate"
            required
          />
        </div>
      </section>

      <section className="bg-gray-50 p-6 rounded-xl">
        <SectionHeader icon={<Truck className="w-5 h-5" />} title="Ship to Party" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {inputFields.slice(15, 20).map((field, index) => (
            <InputField
              key={field.label}
              {...field}
              inputRef={inputRefs.current[index + 15] as any}
              index={index + 15}
            />
          ))}
          <FileUploadField
            label="GST Certificate"
            fieldName="shipping_gstCertificate"
            required
          />
          <FileUploadField
            label="Intransit Declaration Certificate"
            fieldName="shipping_intransitCertificate"
            required
          />
        </div>
      </section>

      <section className="bg-gray-50 p-6 rounded-xl">
        <SectionHeader icon={<FileText className="w-5 h-5" />} title="Local Information" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {inputFields.slice(20, 24).map((field, index) => (
            <InputField
              key={field.label}
              {...field}
              inputRef={inputRefs.current[index + 20] as any}
              index={index + 20}
            />
          ))}
        </div>
      </section>

      <section className="bg-gray-50 p-6 rounded-xl">
        <SectionHeader icon={<Bank className="w-5 h-5" />} title="Customer Bank Details" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {inputFields.slice(24, 30).map((field, index) => (
            <InputField
              key={field.label}
              {...field}
              inputRef={inputRefs.current[index + 24] as any}
              index={index + 24}
            />
          ))}
        </div>
        <div className="mt-6">
          <FileUploadField
            label="Upload Bank Documents"
            fieldName="bankFiles"
            required
          />
        </div>
      </section>

      <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={reset}
          className="px-8 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={(e) => handleSubmit(e, true)}
          disabled={isSubmitting}
          className="px-8 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium focus:ring-2 focus:ring-gray-500 focus:outline-none"
        >
          {isSubmitting ? 'Saving...' : 'Save as Draft'}
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
        >
          {isSubmitting ? 'Sending...' : 'Send for Approval'}
        </button>
      </div>
    </form>
  );
};

export default CreateCustomerForm;