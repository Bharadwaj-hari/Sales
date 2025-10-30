import React, { useState, useRef, useEffect } from 'react';
import { useCustomerStore } from '../../store/customer.store';
import { customerService } from './service/customer.service';
import { fileUploadService } from './service/file-upload.service';
import {
  Upload, FileText, Building, Truck, Mail, Phone, Banknote as Bank, Plus, Trash2, Edit3
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Address, CustomerData, ExtractedFileData } from './types/customer';
import { AddressForm, getStatusBadge, InputField } from './helper/components';
import SalesAreaAndGroupingSelector from './salesAreaSelector';

// Define the expected structure of extracted data from GST certificates
interface ExtractedGSTData {
  address: string;
  city: string;
  country: string;
  district: string;
  gstin: string;
  pinCode: string;
}

// Extend Address interface to include file URLs
interface Address {
  id: string;
  type: 'billing' | 'shipping';
  streetName: string;
  houseNumber: string;
  city: string;
  region: string;
  country: string;
  postalCode: string;
  poBox: string;
  isPrimary: boolean;
  taxDetails: {
    taxCategories: Array<{ CustomerTaxCategory: string; CustomerTaxClassification: string }>;
  };
  gstNumber?: string;
  // Add file URLs directly in address
  gstCertificates?: string[];
  intransitCertificates?: string[];
}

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

  const location = useLocation();
  const navigate = useNavigate();
  const rowData = location.state as CustomerData | null;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, { name: string; extractedData?: ExtractedFileData; addressId?: string }[]>>({});
  const [isDragging, setIsDragging] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [addressFileFields, setAddressFileFields] = useState<Record<string, string[]>>({});

  const isEditable = !rowData ||
    rowData.status === 'draft' ||
    rowData.status === 'rejected' ||
    isEditing;

  // Debug state updates
  useEffect(() => {
    console.log('Current state:', {
      customerName,
      email,
      contactNo,
      metadata,
      addresses,
      uploadedFiles,
      addressFileFields,
    });
  }, [customerName, email, contactNo, metadata, addresses, uploadedFiles, addressFileFields]);

  useEffect(() => {
    if (rowData) {
      console.log('Initializing form with rowData:', rowData);
      setField('customerName', rowData.customerName || '');
      setField('email', rowData.email || '');
      setField('contactNo', rowData.contactNo || '');

      if (rowData.metadata) {
        console.log('Setting metadata:', rowData.metadata);
        Object.entries(rowData.metadata).forEach(([key, value]) => {
          if (key !== 'addresses') {
            setMetadata(key, value || (key === 'gstno' ? [] : key === 'taxCategories' ? [] : ''));
          }
        });

        if (rowData.metadata.addresses) {
          console.log('Setting addresses:', rowData.metadata.addresses);
          setAddresses(rowData.metadata.addresses);
          const newFileFields: Record<string, string[]> = {};
          rowData.metadata.addresses.forEach(addr => {
            newFileFields[addr.id] = [`${addr.type}_intransitCertificate_${addr.id}`];
          });
          setAddressFileFields(newFileFields);
        }
      }

      setIsEditing(rowData.status !== 'approved');
    }

    return () => {
      console.log('Cleaning up form state');
      reset();
      setUploadedFiles({});
      setAddresses([]);
      setAddressFileFields({});
      setIsEditing(false);
      setIsDragging(null);
    };
  }, [rowData, setField, setMetadata, reset]);

  const inputFieldsCount = 30;
  const inputRefs = useRef<Array<HTMLInputElement | null>>(
    Array(inputFieldsCount).fill(null)
  );
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const addAddress = (type: 'billing' | 'shipping') => {
    const newAddress: Address = {
      id: Date.now().toString(),
      type,
      streetName: '',
      houseNumber: '',
      city: '',
      region: '',
      country: '',
      postalCode: '',
      poBox: '',
      isPrimary: addresses.length === 0,
      taxDetails: {
        taxCategories: []
      },
      gstNumber: '',
      gstCertificates: [],
      intransitCertificates: []
    };
    
    setAddresses(prev => [...prev, newAddress]);
    
    setAddressFileFields(prev => ({
      ...prev,
      [newAddress.id]: [`${newAddress.type}_intransitCertificate_${newAddress.id}`]
    }));
    console.log('Added new address:', newAddress);
  };

  const updateAddress = (id: string, updatedAddress: Address) => {
    setAddresses(prev => prev.map(addr =>
      addr.id === id ? updatedAddress : addr
    ));
    console.log('Updated address:', updatedAddress);
  };

  const removeAddress = (id: string) => {
    setAddresses(prev => {
      const newAddresses = prev.filter(addr => addr.id !== id);
      if (newAddresses.length > 0 && !newAddresses.some(addr => addr.isPrimary)) {
        newAddresses[0].isPrimary = true;
      }
      return newAddresses;
    });
    setAddressFileFields(prev => {
      const newFields = { ...prev };
      delete newFields[id];
      return newFields;
    });
    setUploadedFiles(prev => {
      const newFiles = { ...prev };
      Object.keys(newFiles).forEach(key => {
        if (key.includes(`gstCertificates_${id}`) || key.includes(`intransitCertificate_${id}`)) {
          delete newFiles[key];
        }
      });
      return newFiles;
    });
    console.log('Removed address ID:', id);
  };

  const setPrimaryAddress = (id: string) => {
    setAddresses(prev => prev.map(addr => ({
      ...addr,
      isPrimary: addr.id === id
    })));
    console.log('Set primary address ID:', id);
  };

  const getAddressesByType = (type: 'billing' | 'shipping') => {
    return addresses.filter(addr => addr.type === type);
  };

  const handleFileUpload = async (files: FileList, fieldName: string, addressId?: string) => {
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files).filter(
      file => file.type === 'application/pdf' && file.size <= 10 * 1024 * 1024 * 2
    );
    if (fileArray.length === 0) {
      alert('Please upload valid PDF files (max 20MB each).');
      return;
    }

    const newUploadedFiles = { ...uploadedFiles };
    newUploadedFiles[fieldName] = [
      ...(newUploadedFiles[fieldName] || []),
      ...fileArray.map(f => ({ name: f.name, addressId })),
    ];
    setUploadedFiles(newUploadedFiles);
    console.log(`Initial uploadedFiles for ${fieldName}:`, newUploadedFiles[fieldName]);

    try {
      const uploadResults = await fileUploadService.uploadMultipleFiles(files);
      console.log(`Upload results for ${fieldName}:`, uploadResults);
      
      const updatedFiles = [...(newUploadedFiles[fieldName] || [])];
      const extractedDataArray: ExtractedFileData[] = [];
      
      // Filter out null URLs and only keep valid ones
      const fileUrls = uploadResults
        .map(result => result.url)
        .filter(url => url !== null && url !== undefined && url !== '') as string[];
      
      console.log(`Filtered file URLs:`, fileUrls);
      
      uploadResults.forEach((result, index) => {
        if (result.data?.extractedData && fieldName.includes('gstCertificates')) {
          updatedFiles[index] = {
            ...updatedFiles[index],
            extractedData: result.data.extractedData,
            addressId,
          };
          extractedDataArray.push(result.data.extractedData);
        }
      });
      
      newUploadedFiles[fieldName] = updatedFiles;
      setUploadedFiles(newUploadedFiles);
      console.log(`Updated uploadedFiles for ${fieldName}:`, newUploadedFiles[fieldName]);

      // Update address with file URLs - only if we have valid URLs
      if (addressId && fileUrls.length > 0) {
        setAddresses(prev => prev.map(addr => {
          if (addr.id === addressId) {
            const updatedAddress = { ...addr };
            
            if (fieldName.includes('gstCertificates')) {
              // Filter out any existing null values and add new URLs
              const existingGstCerts = (updatedAddress.gstCertificates || []).filter(url => url !== null && url !== undefined);
              updatedAddress.gstCertificates = [...existingGstCerts, ...fileUrls];
            } else if (fieldName.includes('intransitCertificate')) {
              // Filter out any existing null values and add new URLs
              const existingIntransitCerts = (updatedAddress.intransitCertificates || []).filter(url => url !== null && url !== undefined);
              updatedAddress.intransitCertificates = [...existingIntransitCerts, ...fileUrls];
            }
            
            console.log(`Updated address ${addressId} with file URLs:`, updatedAddress);
            return updatedAddress;
          }
          return addr;
        }));
      } else if (addressId && fileUrls.length === 0) {
        console.warn(`No valid file URLs received for address ${addressId}`);
      }

      console.log(`Updated addresses with file URLs for ${fieldName}`);

      if (fieldName.includes('gstCertificates')) {
        applyExtractedDataArray(extractedDataArray, fieldName, fileArray.map(f => f.name), addressId);
      }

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

  const applyExtractedDataArray = (
    extractedDataArray: ExtractedGSTData[],
    fieldName: string,
    fileNames: string[],
    addressId?: string
  ) => {
    if (!extractedDataArray.length || !fieldName.includes('gstCertificates') || !addressId) return;

    const expectedType = fieldName.includes('billing') ? 'billing' : 'shipping';

    extractedDataArray.forEach((extractedData, index) => {
      if (!extractedData) return;

      console.log(`Processing extracted data for file ${fileNames[index]} (addressId: ${addressId}):`, extractedData);

      // Update address with GST number and details
      setAddresses((prev) => {
        const newAddresses = [...prev];
        const addressIndex = newAddresses.findIndex(addr => addr.id === addressId && addr.type === expectedType);
        
        if (addressIndex === -1) {
          console.log(`No matching address found for addressId: ${addressId}`);
          return newAddresses;
        }

        const updatedAddress = { ...newAddresses[addressIndex] };
        
        // Parse the address field to split into streetName and houseNumber if possible
        const addressParts = extractedData.address.split(',').map(part => part.trim());
        const streetName = addressParts[0] || extractedData.address;
        const houseNumber = addressParts.length > 1 ? addressParts[1] : '';

        updatedAddress.streetName = updatedAddress.streetName || streetName;
        updatedAddress.houseNumber = updatedAddress.houseNumber || houseNumber;
        updatedAddress.city = updatedAddress.city || extractedData.city;
        updatedAddress.region = updatedAddress.region || extractedData.district || '';
        updatedAddress.country = updatedAddress.country || extractedData.country;
        updatedAddress.postalCode = updatedAddress.postalCode || extractedData.pinCode;
        updatedAddress.gstNumber = extractedData.gstin; // Assign GST number to address

        newAddresses[addressIndex] = updatedAddress;
        console.log(`Updated address with GST number:`, updatedAddress);
        
        return newAddresses;
      });
    });
  };

  const handleSubmit = async (e: React.FormEvent, isDraft = false) => {
    e.preventDefault();

    if (!isEditable) return;

    setIsSubmitting(true);

    try {
      
      // const addresses = addresses.filter(addr => addr.streetName && addr.gstNumber);
      const updatedMetadata = {
        ...metadata,
        addresses: addresses,
        businessPartnerCategory: '2',
        businessPartnerGrouping: 'ZSPT',
        language: 'EN',
        businessPartnerRoles: ['FLCU00', 'FLCU01', 'TR0818', 'TR0705', 'UKM000'],
        gstno: addresses.filter(addr => addr.gstNumber).map(addr => addr.gstNumber),
      };


      console.log('Submitting customer data:', { customerName, email, contactNo, status: isDraft ? 'draft' : 'pending', metadata: updatedMetadata });

      let result;
      if (rowData) {
        result = await customerService.createCustomer({
          id: rowData.id,
          customerName,
          email,
          contactNo,
          status: isDraft ? 'draft' : 'pending',
          metadata: updatedMetadata,
        });
      } else {
        result = await customerService.createCustomer({
          customerName,
          email,
          contactNo,
          status: isDraft ? 'draft' : 'pending',
          metadata: updatedMetadata,
        });
      }

      alert(isDraft ? 'Customer saved as draft!' :
        rowData ? 'Customer updated successfully!' : 'Customer sent for approval!');

      if (!rowData) {
        reset();
        setUploadedFiles({});
        setAddresses([]);
        setAddressFileFields({});
      } else {
        setIsEditing(false);
      }
    } catch (err) {
      console.error('Error saving customer:', err);
      alert('Error saving customer. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    if (rowData) {
      if (rowData.status === 'approved') {
        setIsEditing(false);
      } else {
        console.log('Resetting form to rowData:', rowData);
        setField('customerName', rowData.customerName || '');
        setField('email', rowData.email || '');
        setField('contactNo', rowData.contactNo || '');

        if (rowData.metadata) {
          Object.entries(rowData.metadata).forEach(([key, value]) => {
            if (key !== 'addresses') {
              setMetadata(key, value || (key === 'gstno' || key === 'taxCategories' ? [] : ''));
            }
          });

          if (rowData.metadata.addresses) {
            setAddresses(rowData.metadata.addresses);
            const newFileFields: Record<string, string[]> = {};
            rowData.metadata.addresses.forEach(addr => {
              newFileFields[addr.id] = [`${addr.type}_intransitCertificate_${addr.id}`];
            });
            setAddressFileFields(newFileFields);
          }
        }
      }
    } else {
      console.log('Resetting form to initial state');
      reset();
      setUploadedFiles({});
      setAddresses([]);
      setAddressFileFields({});
    }
  };

  const SectionHeader: React.FC<{
    icon: React.ReactNode;
    title: string;
    action?: React.ReactNode;
  }> = ({ icon, title, action }) => (
    <div className="flex justify-between items-center mb-6 pb-3 border-b border-gray-200">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
          {icon}
        </div>
        <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
      </div>
      {action}
    </div>
  );

  const FileUploadField: React.FC<{
    label: string;
    fieldName: string;
    accept?: string;
    multiple?: boolean;
    required?: boolean;
    disabled?: boolean;
    addressId?: string;
  }> = ({ label, fieldName, accept = '.pdf', multiple = true, required = false, disabled = false, addressId }) => {
    const handleFileInputClick = (e: React.MouseEvent) => {
      if (disabled) return;
      e.stopPropagation();
      console.log(`Clicked file upload for ${fieldName} (addressId: ${addressId})`);
      fileInputRefs.current[fieldName]?.click();
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (disabled) return;
      console.log(`File input changed for ${fieldName} (addressId: ${addressId}):`, e.target.files);
      if (e.target.files && e.target.files.length > 0) {
        handleFileUpload(e.target.files, fieldName, addressId);
      }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
      if (disabled) return;
      e.preventDefault();
      e.stopPropagation();
      console.log(`Dropped files on ${fieldName} (addressId: ${addressId}):`, e.dataTransfer.files);
      setIsDragging(null);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFileUpload(e.dataTransfer.files, fieldName, addressId);
      }
    };

    // Get uploaded files for this specific address and field
    const getAddressFiles = () => {
      if (!addressId) return [];
      
      const address = addresses.find(addr => addr.id === addressId);
      if (!address) return [];

      if (fieldName.includes('gstCertificates')) {
        return (address.gstCertificates || []).filter(url => url !== null && url !== undefined && url !== '');
      } else if (fieldName.includes('intransitCertificate')) {
        return (address.intransitCertificates || []).filter(url => url !== null && url !== undefined && url !== '');
      }
      
      return [];
    };

    const addressFiles = getAddressFiles();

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
            disabled={disabled}
          />
        </div>

        <div
          className={`mt-2 border-2 border-dashed rounded-lg p-4 transition-colors ${isDragging === fieldName ? 'border-blue-400 bg-blue-50' :
              disabled ? 'border-gray-200 bg-gray-100 cursor-not-allowed' :
                'border-gray-300 hover:border-blue-400 cursor-pointer'
            }`}
          onClick={handleFileInputClick}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              console.log(`Enter/Space pressed on file upload for ${fieldName} (addressId: ${addressId})`);
              handleFileInputClick(e as any);
            }
          }}
          onDragOver={(e) => {
            if (disabled) return;
            e.preventDefault();
            console.log(`Dragging over ${fieldName} (addressId: ${addressId})`);
            setIsDragging(fieldName);
          }}
          onDragLeave={() => {
            if (disabled) return;
            console.log(`Drag left ${fieldName} (addressId: ${addressId})`);
            setIsDragging(null);
          }}
          onDrop={handleDrop}
          tabIndex={disabled ? -1 : 0}
          role={disabled ? undefined : "button"}
          aria-label={disabled ? undefined : `Upload ${label}`}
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

        {/* Show uploaded files and processing files together */}
        {(addressFiles.length > 0 || uploadedFiles[fieldName]?.length > 0) && (
          <div className="mt-3 space-y-2">
            <p className="text-sm font-medium text-gray-700">Uploaded files:</p>
            
            {/* Show uploaded files from address array */}
            {addressFiles.map((fileUrl, index) => {
              console.log('File URL:', fileUrl);
              const fileName = fileUrl.split('/').pop() || `document_${index + 1}.pdf`;
              return (
                <div key={index} className="flex items-center gap-2 text-sm bg-green-50 px-3 py-2 rounded-md">
                  <FileText className="w-4 h-4 text-green-600" />
                  <span className="flex-1 text-green-600">{fileName}</span>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => {
                        console.log(`Removing file ${fileName} from address ${addressId}`);
                        setAddresses(prev => prev.map(addr => {
                          if (addr.id === addressId) {
                            const updatedAddress = { ...addr };
                            if (fieldName.includes('gstCertificates')) {
                              updatedAddress.gstCertificates = (updatedAddress.gstCertificates || [])
                                .filter((url, i) => i !== index && url !== null && url !== undefined);
                            } else if (fieldName.includes('intransitCertificate')) {
                              updatedAddress.intransitCertificates = (updatedAddress.intransitCertificates || [])
                                .filter((url, i) => i !== index && url !== null && url !== undefined);
                            }
                            return updatedAddress;
                          }
                          return addr;
                        }));
                      }}
                      className="text-red-500 hover:text-red-700 text-xs"
                    >
                      Remove
                    </button>
                  )}
                </div>
              );
            })}

            {/* Show temporary uploaded files (for newly uploaded files before they're processed) */}
            {uploadedFiles[fieldName]?.map((file, index) => (
              <div key={index} className="flex items-center gap-2 text-sm bg-blue-50 px-3 py-2 rounded-md">
                <FileText className="w-4 h-4 text-blue-600" />
                <span className="flex-1 text-blue-600">{file.name}</span>
                {fieldName.includes('gstCertificates') && file.extractedData?.gstin && (
                  <span className="text-xs text-gray-500">(GSTIN: {file.extractedData.gstin})</span>
                )}
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => {
                      console.log(`Removing processing file ${file.name} from ${fieldName} (addressId: ${addressId})`);
                      const newUploadedFiles = { ...uploadedFiles };
                      newUploadedFiles[fieldName] = newUploadedFiles[fieldName].filter((_, i) => i !== index);
                      setUploadedFiles(newUploadedFiles);
                    }}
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
  };

  // Dropdown options
  const salesOrgOptions = ['IN11', 'IN12', 'IN13'];
  const distChannelOptions = ['DT', 'RT'];
  const divisionOptions = ['CD', 'SP'];
  const currencyOptions = ['INR', 'USD'];
  const pricingProcedureOptions = ['1', '2'];
  const deliveryPriorityOptions = ['01', '02'];
  const incotermsOptions = ['CIF', 'FOB'];
  const paymentTermsOptions = ['Z001', 'Z002'];
  const shippingConditionOptions = ['01', '02'];
  const salesGroupOptions = ['A85', 'B86'];
  const salesOfficeOptions = ['I043', 'I044'];
  const priceListTypeOptions = ['01', '02'];
  const supplyingPlantOptions = ['3320', '3321'];
  const customerGroupOptions = ['01', '02'];
  const accountAssignmentGroupOptions = ['01', '02'];
  const taxCategoryOptions = ['JOCG', 'JOIG', 'JOSG', 'JOUG', 'JTC1', 'JTC2'];
  const taxClassificationOptions = ['0', '1', '2'];

  const inputFields = [
    { label: 'Company Name', value: customerName || '', onChange: (value: string) => setField('customerName', value), required: true, icon: <Building className="w-4 h-4" /> },
    { label: 'Search Term', value: (metadata.searchTerm1 as string) || '', onChange: (value: string) => setMetadata('searchTerm1', value), icon: <FileText className="w-4 h-4" /> },
    { label: 'E-mail', type: 'email', value: email || '', onChange: (value: string) => setField('email', value), required: true, icon: <Mail className="w-4 h-4" /> },
    { label: 'Contact No', type: 'tel', value: contactNo || '', onChange: (value: string) => setField('contactNo', value), required: true, icon: <Phone className="w-4 h-4" /> },
    { label: 'Customer Account Group', value: (metadata.customerAccountGroup as string) || 'ZSPT', onChange: (value: string) => setMetadata('customerAccountGroup', value), icon: <FileText className="w-4 h-4" /> },
    { label: 'Company Code', value: (metadata.companyCode as string) || '', onChange: (value: string) => setMetadata('companyCode', value), icon: <FileText className="w-4 h-4" /> },
    { label: 'Reconciliation Account', value: (metadata.reconciliationAccount as string) || '', onChange: (value: string) => setMetadata('reconciliationAccount', value), required: true, icon: <FileText className="w-4 h-4" /> },
    { label: 'Payment Terms', value: (metadata.paymentTerms as string) || '', onChange: (value: string) => setMetadata('paymentTerms', value), required: true, icon: <FileText className="w-4 h-4" /> },
    // {
    //   label: 'Sales Organization',
    //   value: (metadata.salesOrganization as string) || '',
    //   onChange: (value: string) => setMetadata('salesOrganization', value),
    //   type: 'select',
    //   options: salesOrgOptions,
    //   icon: <FileText className="w-4 h-4" />
    // },
    // {
    //   label: 'Distribution Channel',
    //   value: (metadata.distributionChannel as string) || '',
    //   onChange: (value: string) => setMetadata('distributionChannel', value),
    //   type: 'select',
    //   options: distChannelOptions,
    //   icon: <FileText className="w-4 h-4" />
    // },
    // {
    //   label: 'Division',
    //   value: (metadata.division as string) || '',
    //   onChange: (value: string) => setMetadata('division', value),
    //   type: 'select',
    //   options: divisionOptions,
    //   icon: <FileText className="w-4 h-4" />
    // },
    {
      label: 'Currency',
      value: (metadata.currency as string) || '',
      onChange: (value: string) => setMetadata('currency', value),
      type: 'select',
      options: currencyOptions,
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Customer Pricing Procedure',
      value: (metadata?.customerPricingProcedure as string) || '',
      onChange: (value: string) => setMetadata('customerPricingProcedure', value),
      type: 'select',
      options: pricingProcedureOptions,
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Delivery Priority',
      value: (metadata.deliveryPriority as string) || '',
      onChange: (value: string) => setMetadata('deliveryPriority', value),
      type: 'select',
      options: deliveryPriorityOptions,
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Incoterms Classification',
      value: (metadata.incotermsClassification as string) || '',
      onChange: (value: string) => setMetadata('incotermsClassification', value),
      type: 'select',
      options: incotermsOptions,
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Customer Payment Terms',
      value: (metadata?.customerPaymentTerms as string) || '',
      onChange: (value: string) => setMetadata('customerPaymentTerms', value),
      type: 'select',
      options: paymentTermsOptions,
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Shipping Condition',
      value: (metadata.shippingCondition as string) || '',
      onChange: (value: string) => setMetadata('shippingCondition', value),
      type: 'select',
      options: shippingConditionOptions,
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Sales Group',
      value: (metadata.salesGroup as string) || '',
      onChange: (value: string) => setMetadata('salesGroup', value),
      type: 'select',
      options: salesGroupOptions,
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Sales Office',
      value: (metadata.salesOffice as string) || '',
      onChange: (value: string) => setMetadata('salesOffice', value),
      type: 'select',
      options: salesOfficeOptions,
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Price List Type',
      value: (metadata.priceListType as string) || '',
      onChange: (value: string) => setMetadata('priceListType', value),
      type: 'select',
      options: priceListTypeOptions,
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Supplying Plant',
      value: (metadata.supplyingPlant as string) || '',
      onChange: (value: string) => setMetadata('supplyingPlant', value),
      type: 'select',
      options: supplyingPlantOptions,
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Customer Group',
      value: (metadata.customerGroup as string) || '',
      onChange: (value: string) => setMetadata('customerGroup', value),
      type: 'select',
      options: customerGroupOptions,
      icon: <FileText className="w-4 h-4" />
    },
    {
      label: 'Customer Account Assignment Group',
      value: (metadata.customerAccountAssignmentGroup as string) || '',
      onChange: (value: string) => setMetadata('customerAccountAssignmentGroup', value),
      type: 'select',
      options: accountAssignmentGroupOptions,
      icon: <FileText className="w-4 h-4" />
    },
    { label: 'Bank Country Key', value: (metadata.bankCountryKey as string) || '', onChange: (value: string) => setMetadata('bankCountryKey', value), icon: <Bank className="w-4 h-4" /> },
    { label: 'Bank Number', value: (metadata.bankNumber as string) || '', onChange: (value: string) => setMetadata('bankNumber', value), icon: <Bank className="w-4 h-4" /> },
    { label: 'Bank Account', value: (metadata.bankAccount as string) || '', onChange: (value: string) => setMetadata('bankAccount', value), icon: <Bank className="w-4 h-4" /> },
    { label: 'Bank Account Name', value: (metadata.bankAccountName as string) || '', onChange: (value: string) => setMetadata('bankAccountName', value), icon: <Bank className="w-4 h-4" /> },
  ];

  const TaxSection: React.FC<{ address: Address }> = ({ address }) => {
    const taxFields = [
      { taxCategory: 'JOCG', classification: address.taxDetails?.taxCategories?.find((tc: any) => tc.CustomerTaxCategory === 'JOCG')?.CustomerTaxClassification || '0' },
      { taxCategory: 'JOIG', classification: address.taxDetails?.taxCategories?.find((tc: any) => tc.CustomerTaxCategory === 'JOIG')?.CustomerTaxClassification || '0' },
      { taxCategory: 'JOSG', classification: address.taxDetails?.taxCategories?.find((tc: any) => tc.CustomerTaxCategory === 'JOSG')?.CustomerTaxClassification || '0' },
      { taxCategory: 'JOUG', classification: address.taxDetails?.taxCategories?.find((tc: any) => tc.CustomerTaxCategory === 'JOUG')?.CustomerTaxClassification || '0' },
      { taxCategory: 'JTC1', classification: address.taxDetails?.taxCategories?.find((tc: any) => tc.CustomerTaxCategory === 'JTC1')?.CustomerTaxClassification || '2' },
      { taxCategory: 'JTC2', classification: address.taxDetails?.taxCategories?.taxCategories?.find((tc: any) => tc.CustomerTaxCategory === 'JTC2')?.CustomerTaxClassification || '2' },
    ];

    const updateTaxClassification = (taxCategory: string, classification: string) => {
      const updatedAddress = { ...address };
      if (!updatedAddress.taxDetails) {
        updatedAddress.taxDetails = { taxCategories: [] };
      }
      
      const existingIndex = updatedAddress.taxDetails.taxCategories.findIndex(
        (tc: any) => tc.CustomerTaxCategory === taxCategory
      );
      
      if (existingIndex >= 0) {
        updatedAddress.taxDetails.taxCategories[existingIndex] = {
          CustomerTaxCategory: taxCategory,
          CustomerTaxClassification: classification,
        };
      } else {
        updatedAddress.taxDetails.taxCategories.push({
          CustomerTaxCategory: taxCategory,
          CustomerTaxClassification: classification,
        });
      }
      
      updateAddress(address.id, updatedAddress);
    };

    return (
      <div className="mt-4 p-4 bg-gray-50 rounded-lg">
        <h4 className="text-lg font-medium text-gray-800 mb-3">Tax Information</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {taxFields.map((tax) => (
            <div key={tax.taxCategory}>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {tax.taxCategory} Classification
              </label>
              <select
                value={tax.classification}
                onChange={(e) => updateTaxClassification(tax.taxCategory, e.target.value)}
                disabled={!isEditable}
                className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
              >
                {taxClassificationOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderAddressSection = (
    type: 'billing' | 'shipping',
    icon: React.ReactNode,
    title: string
  ) => (
    <section className="bg-gray-50 p-6 rounded-xl">
      <SectionHeader
        icon={icon}
        title={title}
        action={isEditable && (
          <button
            type="button"
            onClick={() => addAddress(type)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add {title}
          </button>
        )}
      />

      {getAddressesByType(type).length > 0 ? (
        <div className="space-y-6">
          {getAddressesByType(type).map((address) => (
            <div key={address.id} className="border p-4 rounded-lg bg-white">
              <AddressForm
                address={address}
                onChange={(updatedAddress) => updateAddress(address.id, updatedAddress)}
                onRemove={() => removeAddress(address.id)}
                onSetPrimary={() => setPrimaryAddress(address.id)}
                isPrimary={address.isPrimary || false}
                disabled={!isEditable}
              />
              
              {/* Display GST Number */}
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  GST Number
                </label>
                <input
                  type="text"
                  value={address.gstNumber || ''}
                  onChange={(e) => {
                    const updatedAddress = { ...address, gstNumber: e.target.value };
                    updateAddress(address.id, updatedAddress);
                  }}
                  disabled={!isEditable}
                  className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
                />
              </div>

              <TaxSection address={address} />
              
              <div className="mt-4">
                <FileUploadField
                  label="Upload GST Certificates"
                  fieldName={`${type}_gstCertificates_${address.id}`}
                  required
                  disabled={!isEditable}
                  addressId={address.id}
                />
              </div>

              {addressFileFields[address.id]?.map((fieldName) => (
                <div key={fieldName} className="mt-4">
                  <FileUploadField
                    label="Intransit Declaration Certificate"
                    fieldName={fieldName}
                    required
                    disabled={!isEditable}
                    addressId={address.id}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          No {type} addresses added yet
        </div>
      )}
    </section>
  );

  return (
    <form
      onSubmit={(e) => handleSubmit(e)}
      className="max-w-7xl mx-auto bg-white p-8 rounded-2xl shadow-lg space-y-8"
    >
      <div className="flex justify-between items-center border-b pb-6">
        <div>
          <h1 className="text-3xl font-bold text-headingText">
            {rowData ? 'Customer Details' : 'Create New Customer'}
          </h1>
          <p className="text-gray-600 mt-1">
            {rowData ? `Customer ID: ${rowData.customerId}` : 'Fill in the customer details below'}
          </p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-4">
            {rowData && (
              <>
                {getStatusBadge(rowData.status)}
                {rowData.status === 'approved' && !isEditing && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                    Edit
                  </button>
                )}
              </>
            )}
            <div className="text-sm text-gray-500">
              <p>Created On: {rowData ? new Date(rowData.createdAt).toLocaleDateString() : new Date().toLocaleDateString()}</p>
              {rowData && (
                <p>Last Updated: {new Date(rowData.updatedAt).toLocaleDateString()}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sales Data */}
      <section className="bg-gray-50 p-6 rounded-xl">
        <SectionHeader icon={<FileText className="w-5 h-5" />} title="Sales Data" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {inputFields.slice(4, 23).map((field, index) => (
            <InputField
              key={field.label}
              {...field}
              inputRef={inputRefs.current[index + 4] as any}
              index={index + 4}
              disabled={!isEditable}
            />
          ))}
        </div>

        {/* Cascading selectors (Sales + Grouping) - integrated below the inputs */}
        <div className="mt-6">
          <SalesAreaAndGroupingSelector
            metadata={metadata}
            setMetadata={setMetadata}
            disabled={!isEditable}
          />
        </div>
      </section>

      {/* Sold-to Party Information */}
      <section className="bg-gray-50 p-6 rounded-xl">
        <SectionHeader icon={<Building className="w-5 h-5" />} title="Sold-to Party Information" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {inputFields.slice(0, 2).map((field, index) => (
            <InputField
              key={field.label}
              {...field}
              inputRef={inputRefs.current[index] as any}
              index={index}
              disabled={!isEditable}
            />
          ))}
        </div>
      </section>

      {/* Contact Information */}
      <section className="bg-gray-50 p-6 rounded-xl">
        <SectionHeader icon={<Mail className="w-5 h-5" />} title="Contact Information" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {inputFields.slice(2, 4).map((field, index) => (
            <InputField
              key={field.label}
              {...field}
              inputRef={inputRefs.current[index + 2] as any}
              index={index + 2}
              disabled={!isEditable}
            />
          ))}
        </div>
      </section>

      {renderAddressSection('billing', <Bank className="w-5 h-5" />, "Billing Addresses")}

      {renderAddressSection('shipping', <Truck className="w-5 h-5" />, "Shipping Addresses")}

      {/* Bank Details */}
      <section className="bg-gray-50 p-6 rounded-xl">
        <SectionHeader icon={<Bank className="w-5 h-5" />} title="Bank Details" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {inputFields.slice(23, 27).map((field, index) => (
            <InputField
              key={field.label}
              {...field}
              inputRef={inputRefs.current[index + 23] as any}
              index={index + 23}
              disabled={!isEditable}
            />
          ))}
        </div>
        <div className="mb-6">
          <FileUploadField
            label="Upload Bank Documents"
            fieldName="bankDocuments"
            required
            disabled={!isEditable}
          />
        </div>
      </section>

      <div className="flex justify-end gap-4">
        <button
          type="button"
          onClick={handleCancel}
          className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
        >
          Cancel
        </button>
        {isEditable && (
          <>
            <button
              type="button"
              onClick={(e) => handleSubmit(e, true)}
              disabled={isSubmitting}
              className="px-6 py-2 bg-blue-200 text-blue-700 rounded-lg hover:bg-blue-300 transition-colors disabled:opacity-50"
            >
              Save as Draft
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting...' : rowData ? 'Update Customer' : 'Submit for Approval'}
            </button>
          </>
        )}
      </div>
    </form>
  );
};

export default CreateCustomerForm;
