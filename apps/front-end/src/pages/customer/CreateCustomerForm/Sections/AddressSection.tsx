import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Upload,
  FileText,
  Plus,
  Trash2,
  MapPin,
} from "lucide-react";
import { fileUploadService } from "../../service/file-upload.service";
import { ExtractedFileData } from "../../types/customer";
import { tzones } from "../../constant_transpotaion_zone";
import debounce from "lodash";

interface ExtractedGSTData {
  address: string;
  city: string;
  country: string;
  district: string;
  gstin: string;
  pinCode: string;
}

interface Address {
  transportationZone: string;
  id: string;
  type: "billing" | "shipping";
  streetName: string;
  houseNumber: string;
  city: string;
  region: string;
  country: string;
  postalCode: string;
  poBox: string;
  isPrimary: boolean;
  taxDetails: {
    tcsApplicable: boolean;
    tdsApplicable: boolean;
  };
  gstNumber?: string;
  gstCertificates?: string[];
  intransitCertificates?: string[];
}

interface Props {
  metadata: Record<string, any>;
  setMetadata: (key: string, value: any) => void;
  isEditable?: boolean;
   validationErrors: Record<string, string>;
  clearValidationError: (field: string) => void;
  hasSubmitted: boolean;
}

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;


const TRANSPORT_ZONES: Record<string, string> = { ...tzones }

const useDebounce = (callback: (...args: any[]) => void, delay: number) => {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  return useCallback(
    (...args: any[]) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        callback(...args);
      }, delay);
    },
    [callback, delay]
  );
};

const TransportationZoneSearch: React.FC<{
  postalCode: string;
  currentZone: string | undefined;
  onZoneSelect: (zone: string) => void;
  disabled?: boolean;
}> = ({ postalCode, currentZone, onZoneSelect, disabled = false }) => {
  const [query, setQuery] = useState(postalCode);
  const [results, setResults] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Simulated API call (replace with real fetch if you have an endpoint)
  const searchZones = async (pin: string) => {
    setLoading(true);
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 300));
    const mockResults = Object.entries(TRANSPORT_ZONES)
      .filter(([, zone]) => zone.includes(pin))
      .map(([, zone]) => zone);
    console.log(Object.entries(TRANSPORT_ZONES))
    setResults(mockResults.length ? mockResults : ["No zones found for this pincode"]);
    setLoading(false);
    setShowDropdown(true);
  };

  // Debounced search
  const debouncedSearch = useDebounce((q: string) => {
    if (q.trim().length >= 2) {
      searchZones(q.trim());
    } else {
      setResults([]);
      setShowDropdown(false);
    }
  }, 500);

  useEffect(() => {
    setQuery(postalCode);
    if (postalCode) debouncedSearch(postalCode);
  }, [postalCode]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    debouncedSearch(val);
  };

  const selectZone = (zone: string) => {
    if (zone.includes("No zones")) return;
    onZoneSelect(zone);
    setShowDropdown(false);
  };

  return (
    <div className="relative mt-3">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Transportation Zone
      </label>
      <input
        type="text"
        value={query}
        name={"transportationZone"}
        onChange={handleInputChange}
        onFocus={() => results.length > 0 && setShowDropdown(true)}
        placeholder="Enter pincode to search zone"
        disabled={disabled}
        className="w-full p-2 border rounded-md"
      />
      {currentZone && (
        <p className="mt-1 text-sm text-blue-600">
          Selected: <span className="font-medium">{currentZone}</span>
        </p>
      )}
      {loading && <p className="mt-1 text-xs text-gray-500">Searching...</p>}
      {/* {console.log(results)} */}
      {!loading && showDropdown && results.length > 0 && (
        <ul className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-48 overflow-y-auto">
          {results.map((zone, idx) => (
            <li
              key={idx}
              onClick={() => selectZone(zone)}
              className="px-3 py-2 hover:bg-blue-50 cursor-pointer text-sm"
            >
              {zone}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

// --------------------------
// FileUploadField (inner)
// --------------------------
const FileUploadField: React.FC<{
  label: string;
  fieldName: string;
  addressId?: string;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  uploadedFilesMap: Record<string, { name: string; extractedData?: ExtractedFileData; addressId?: string }[]>;
  onUpload: (files: FileList, fieldName: string, addressId?: string) => Promise<void>;
  onRemoveFromAddress?: (addressId: string, fieldName: string, index: number) => void;
  onRemoveTemp?: (fieldName: string, index: number) => void;
}> = ({
  label,
  fieldName,
  addressId,
  accept = ".pdf",
  multiple = true,
  disabled = false,
  uploadedFilesMap,
  onUpload,
  onRemoveFromAddress,
  onRemoveTemp,
}) => {
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement | null>(null);

    const uploadedForField = uploadedFilesMap[fieldName] || [];

    const clickInput = () => {
      if (disabled) return;
      inputRef.current?.click();
    };

    const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (disabled) return;
      if (e.target.files && e.target.files.length) {
        onUpload(e.target.files, fieldName, addressId);
        e.currentTarget.value = "";
      }
    };

    const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
      if (disabled) return;
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length) {
        onUpload(e.dataTransfer.files, fieldName, addressId);
      }
    };

    return (
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>

        <div
          className={`mt-2 border-2 border-dashed rounded-lg p-4 transition-colors ${isDragging ? "border-blue-400 bg-blue-50" : "border-gray-300 hover:border-blue-400 cursor-pointer"} ${disabled ? "bg-gray-100 cursor-not-allowed" : ""}`}
          onClick={clickInput}
          onDragOver={(e) => {
            if (disabled) return;
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          role={disabled ? undefined : "button"}
          tabIndex={disabled ? -1 : 0}
          aria-label={disabled ? undefined : `Upload ${label}`}
        >
          <div className="flex flex-col items-center justify-center">
            <Upload className={`w-8 h-8 mb-2 ${disabled ? "text-gray-300" : "text-gray-400"}`} />
            <span className={`text-sm text-center ${disabled ? "text-gray-400" : "text-gray-600"}`}>
              {disabled ? "File upload disabled" : "Click to upload or drag and drop"}
              <br />
              <span className="text-xs text-gray-500">PDF only (Max 20MB each)</span>
            </span>
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              multiple={multiple}
              onChange={onInputChange}
              className="hidden"
              aria-hidden
              disabled={disabled}
            />
          </div>
        </div>

        {(uploadedForField.length > 0) && (
          <div className="mt-3 space-y-2">
            <p className="text-sm font-medium text-gray-700">Uploaded files:</p>

            {uploadedForField.map((file, idx) => {
              const filename = file.name || (typeof file === "string" ? file.split("/").pop() : `document_${idx + 1}.pdf`);
              return (
                <div key={idx} className="flex items-center gap-2 text-sm bg-blue-50 px-3 py-2 rounded-md">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span className="flex-1 text-blue-600 break-words">{filename}</span>

                  {fieldName.includes("gstCertificates") && (file as any).extractedData?.gstin && (
                    <span className="text-xs text-gray-500 mr-2">
                      (GSTIN: {(file as any).extractedData.gstin})
                    </span>
                  )}

                  {!disabled && onRemoveFromAddress && addressId && (
                    <button
                      type="button"
                      onClick={() => onRemoveFromAddress(addressId, fieldName, idx)}
                      className="text-red-500 hover:text-red-700 text-xs"
                    >
                      Remove
                    </button>
                  )}

                  {!disabled && !addressId && onRemoveTemp && (
                    <button
                      type="button"
                      onClick={() => onRemoveTemp(fieldName, idx)}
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

// --------------------------
// TaxSection (inner) - Simplified TCS/TDS only
// --------------------------
const TaxSection: React.FC<{
  address: Address;
  onUpdate: (addr: Address) => void;
  disabled?: boolean;
}> = ({ address, onUpdate, disabled = false }) => {
  const updateTaxField = (field: string, value: boolean) => {
    const updated = { ...address };
    if (!updated.taxDetails) {
      updated.taxDetails = {
        tcsApplicable: false,
        tdsApplicable: false
      };
    }
    (updated.taxDetails as any)[field] = value;
    onUpdate(updated);
  };

  return (
    <div className="mt-4 p-4 bg-gray-50 rounded-lg">
      <h4 className="text-lg font-medium text-gray-800 mb-3">Tax Information</h4>
      <div className="flex gap-6">
        {/* TCS Applicable */}
        <div className="flex items-center">
          <input
            type="checkbox"
            id="tcsApplicable"
            checked={address.taxDetails?.tcsApplicable || false}
            onChange={(e) => updateTaxField("tcsApplicable", e.target.checked)}
            disabled={disabled}
            className="mr-2 w-4 h-4"
          />
          <label htmlFor="tcsApplicable" className="text-sm font-medium text-gray-700">
            TCS Applicable
          </label>
        </div>

        {/* TDS Applicable */}
        <div className="flex items-center">
          <input
            type="checkbox"
            id="tdsApplicable"
            checked={address.taxDetails?.tdsApplicable || false}
            onChange={(e) => updateTaxField("tdsApplicable", e.target.checked)}
            disabled={disabled}
            className="mr-2 w-4 h-4"
          />
          <label htmlFor="tdsApplicable" className="text-sm font-medium text-gray-700">
            TDS Applicable
          </label>
        </div>
      </div>
    </div>
  );
};

// --------------------------
// AddressCard (inner)
// --------------------------
const AddressCard: React.FC<{
  address: Address;
  isEditable: boolean;
  onUpdate: (addr: Address) => void;
  onRemove: (id: string) => void;
  onSetPrimary: (id: string) => void;
  addressFileFields: Record<string, string[]>;
  setAddressFileFields: (v: Record<string, string[]>) => void;
  uploadedFilesMap: Record<string, { name: string; extractedData?: ExtractedFileData; addressId?: string }[]>;
  handleFileUpload: (files: FileList, fieldName: string, addressId?: string) => Promise<void>;
  removeUploadedFileFromMap?: (fieldName: string, index: number) => void;
}> = ({
  address,
  isEditable,
  onUpdate,
  onRemove,
  onSetPrimary,
  addressFileFields,
  setAddressFileFields,
  uploadedFilesMap,
  handleFileUpload,
  removeUploadedFileFromMap,
   validationErrors,
  addressIndex,
}) => {
    const gstField = `${address.type}_gstCertificates_${address.id}`;
    const intransitFieldNames = addressFileFields[address.id] || [];

    const updateField = (patch: Partial<Address>) => {
      onUpdate({ ...address, ...patch });
    };

      const getFieldError = (fieldName: string): string | undefined => {
    return validationErrors[`address_${addressIndex}_${fieldName}`];
  };
    const addIntransitField = () => {
      const newField = `${address.type}_intransitCertificate_${Date.now()}`;
      setAddressFileFields({ ...addressFileFields, [address.id]: [...(intransitFieldNames || []), newField] });
    };

    const removeIntransitField = (fieldName: string) => {
      const updated = { ...addressFileFields };
      updated[address.id] = (updated[address.id] || []).filter((f) => f !== fieldName);
      setAddressFileFields(updated);

      if (removeUploadedFileFromMap && uploadedFilesMap[fieldName]) {
        removeUploadedFileFromMap(fieldName, -1);
      }
    };

    const removeFileFromAddress = (addressId: string, fieldName: string, index: number) => {
      if (!addressId) return;
      const a = { ...address };
      if (fieldName.includes("gstCertificates")) {
        a.gstCertificates = (a.gstCertificates || []).filter((_, i) => i !== index);
      } else if (fieldName.includes("intransitCertificate")) {
        a.intransitCertificates = (a.intransitCertificates || []).filter((_, i) => i !== index);
      }
      onUpdate(a);
    };

    const removeTempUpload = (fieldName: string, index: number) => {
      if (removeUploadedFileFromMap) removeUploadedFileFromMap(fieldName, index);
    };

    return (
      <div className="border p-4 rounded-lg bg-white">
        <div className="flex justify-between items-start gap-2">
          <div>
            <h4 className="font-semibold">{address.type === "billing" ? "Billing Address" : "Shipping Address"}</h4>
            <p className="text-xs text-gray-500">ID: {address.id}</p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={!isEditable}
              onClick={() => onSetPrimary(address.id)}
              className={`px-3 py-1 rounded ${address.isPrimary ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"}`}
            >
              {address.isPrimary ? "Primary" : "Set Primary"}
            </button>

            <button
              type="button"
              disabled={!isEditable}
              onClick={() => onRemove(address.id)}
              className="px-3 py-1 bg-red-50 text-red-600 rounded hover:bg-red-100"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>


<div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
        <div>
          <input
            className={`p-2 border rounded w-full ${getFieldError('streetName') ? 'border-red-500' : ''}`}
            placeholder="Street Name"
            value={address.streetName || ""}
            onChange={(e) => updateField({ streetName: e.target.value })}
            disabled={!isEditable}
          />
          {getFieldError('streetName') && (
            <p className="text-red-500 text-xs mt-1">{getFieldError('streetName')}</p>
          )}
        </div>

        <div>
          <input
            className="p-2 border rounded w-full"
            placeholder="House Number"
            value={address.houseNumber || ""}
            onChange={(e) => updateField({ houseNumber: e.target.value })}
            disabled={!isEditable}
          />
        </div>

        <div>
          <input
            className={`p-2 border rounded w-full ${getFieldError('city') ? 'border-red-500' : ''}`}
            placeholder="City"
            value={address.city || ""}
            onChange={(e) => updateField({ city: e.target.value })}
            disabled={!isEditable}
          />
          {getFieldError('city') && (
            <p className="text-red-500 text-xs mt-1">{getFieldError('city')}</p>
          )}
        </div>

        <div>
          <input
            className={`p-2 border rounded w-full ${getFieldError('country') ? 'border-red-500' : ''}`}
            placeholder="Country"
            value={address.country || ""}
            onChange={(e) => updateField({ country: e.target.value })}
            disabled={!isEditable}
          />
          {getFieldError('country') && (
            <p className="text-red-500 text-xs mt-1">{getFieldError('country')}</p>
          )}
        </div>

        <div>
          <input
            className={`p-2 border rounded w-full ${getFieldError('postalCode') ? 'border-red-500' : ''}`}
            placeholder="Postal Code"
            value={address.postalCode || ""}
            onChange={(e) => updateField({ postalCode: e.target.value })}
            disabled={!isEditable}
          />
          {getFieldError('postalCode') && (
            <p className="text-red-500 text-xs mt-1">{getFieldError('postalCode')}</p>
          )}
        </div>

        <div>
          <input
            className="w-full p-2 border rounded-md"
            placeholder="GST Number"
            value={address.gstNumber || ""}
            onChange={(e) => updateField({ gstNumber: e.target.value })}
            disabled={!isEditable}
          />
        </div>
      </div>

        <div className="mt-3 flex flex-row">



          {isEditable && (
            <TransportationZoneSearch
              postalCode={address.postalCode || ""}
              currentZone={address.transportationZone}
              onZoneSelect={(zone) => updateField({ transportationZone: zone })}
              disabled={!isEditable}
            />
          )}
        </div>

        <TaxSection address={address} onUpdate={onUpdate} disabled={!isEditable} />

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <FileUploadField
            label="Upload GST Certificates"
            fieldName={gstField}
            addressId={address.id}
            uploadedFilesMap={uploadedFilesMap}
            onUpload={handleFileUpload}
            onRemoveFromAddress={removeFileFromAddress}
            onRemoveTemp={removeTempUpload}
            disabled={!isEditable}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Intransit Declaration Certificates</label>

            <div className="space-y-3">
              {intransitFieldNames.map((fName) => (
                <div key={fName} className="border p-2 rounded">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm">{fName.split("_").pop()}</span>
                    {isEditable && (
                      <button
                        type="button"
                        onClick={() => removeIntransitField(fName)}
                        className="text-xs text-red-500 hover:text-red-700"
                      >
                        Remove Field
                      </button>
                    )}
                  </div>

                  <FileUploadField
                    label="Intransit Certificate"
                    fieldName={fName}
                    addressId={address.id}
                    uploadedFilesMap={uploadedFilesMap}
                    onUpload={handleFileUpload}
                    onRemoveFromAddress={removeFileFromAddress}
                    onRemoveTemp={removeTempUpload}
                    disabled={!isEditable}
                  />
                </div>
              ))}

              {isEditable && (
                <button
                  type="button"
                  onClick={addIntransitField}
                  className="mt-2 inline-flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded"
                >
                  <Plus className="w-4 h-4" /> Add Intransit
                </button>
              )}




            </div>
          </div>
        </div>
      </div>
    );
  };

// --------------------------
// Main exported AddressSection
// --------------------------
const AddressSection: React.FC<Props> = ({ metadata, setMetadata, isEditable = true, validationErrors,
  clearValidationError,
  hasSubmitted  }) => {
  const [addresses, setAddresses] = useState<Address[]>(() => {
    const init = metadata?.addresses;
    if (Array.isArray(init)) {
      return init;
    }
    return [];
  });

  const [uploadedFilesMap, setUploadedFilesMap] = useState<Record<string, { name: string; extractedData?: ExtractedFileData; addressId?: string }[]>>({});
  const [addressFileFields, setAddressFileFields] = useState<Record<string, string[]>>(() => {
    const init: Record<string, string[]> = {};
    (metadata?.addresses || []).forEach((a: any) => {
      if (a && a.id) init[a.id] = [`${a.type}_intransitCertificate_${a.id}`];
    });
    return init;
  });

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    setMetadata("addresses", addresses);
  }, [addresses, setMetadata]);

  useEffect(() => {
    if (Array.isArray(metadata?.addresses)) {
      setAddresses(metadata.addresses);
      const newFields: Record<string, string[]> = {};
      metadata.addresses.forEach((a: any) => {
        if (a && a.id) newFields[a.id] = addressFileFields[a.id] || [`${a.type}_intransitCertificate_${a.id}`];
      });
      setAddressFileFields((prev) => ({ ...newFields, ...prev }));
    }
  }, [metadata?.addresses]);

  const addAddress = (type: "billing" | "shipping") => {
    const newAddress: Address = {
      id: Date.now().toString(),
      type,
      streetName: "",
      houseNumber: "",
      city: "",
      region: "",
      country: "",
      postalCode: "",
      poBox: "",
      isPrimary: addresses.length === 0,
      taxDetails: {
        tcsApplicable: false,
        tdsApplicable: false
      },
      gstNumber: "",
      gstCertificates: [],
      intransitCertificates: [],
      transportationZone: ""
    };
    setAddresses((prev) => {
      const next = [...prev, newAddress];
      setAddressFileFields((p) => ({ ...p, [newAddress.id]: [`${type}_intransitCertificate_${newAddress.id}`] }));
      return next;
    });
  };

  const updateAddress = (id: string, updated: Address) => {
    setAddresses((prev) => prev.map((a) => (a.id === id ? updated : a)));
  };

  const removeAddress = (id: string) => {
    setAddresses((prev) => {
      const filtered = prev.filter((a) => a.id !== id);
      if (filtered.length > 0 && !filtered.some((a) => a.isPrimary)) {
        filtered[0].isPrimary = true;
      }
      return filtered;
    });
    setAddressFileFields((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    const map = { ...uploadedFilesMap };
    Object.keys(map).forEach((k) => {
      map[k] = (map[k] || []).filter((f) => f.addressId !== id);
      if (map[k].length === 0) delete map[k];
    });
    setUploadedFilesMap(map);
  };

  const setPrimaryAddress = (id: string) => {
    setAddresses((prev) => prev.map((a) => ({ ...a, isPrimary: a.id === id })));
  };

  const removeTempUpload = (fieldName: string, idx: number) => {
    setUploadedFilesMap((prev) => {
      const copy = { ...prev };
      if (!copy[fieldName]) return copy;
      if (idx === -1) {
        delete copy[fieldName];
      } else {
        copy[fieldName] = copy[fieldName].filter((_, i) => i !== idx);
        if (copy[fieldName].length === 0) delete copy[fieldName];
      }
      return copy;
    });
  };

  const removeFileUrlFromAddress = (addressId: string, fieldName: string, index: number) => {
    setAddresses((prev) => prev.map((a) => {
      if (a.id !== addressId) return a;
      const copy = { ...a };
      if (fieldName.includes("gstCertificates")) {
        copy.gstCertificates = (copy.gstCertificates || []).filter((_, i) => i !== index);
      } else if (fieldName.includes("intransitCertificate")) {
        copy.intransitCertificates = (copy.intransitCertificates || []).filter((_, i) => i !== index);
      }
      return copy;
    }));
  };

  const handleFileUpload = async (files: FileList, fieldName: string, addressId?: string) => {
    if (!files || files.length === 0) return;

    const arr = Array.from(files).filter((f) => f.type === "application/pdf" && f.size <= MAX_FILE_SIZE_BYTES);
    if (arr.length === 0) {
      alert("Please upload valid PDF files (max 20MB each).");
      return;
    }

    setUploadedFilesMap((prev) => {
      const copy = { ...prev };
      copy[fieldName] = [
        ...(copy[fieldName] || []),
        ...arr.map((f) => ({ name: f.name, addressId })),
      ];
      return copy;
    });

    try {
      const uploadResults = await fileUploadService.uploadMultipleFiles(files);
      const fileUrls = uploadResults.map((r: any) => r.data.url).filter(Boolean) as string[];
      console.log(`Upload results for ${fieldName}:`, fileUrls);
      const extractedDataArray: ExtractedGSTData[] = [];
      uploadResults.forEach((res: any, idx: number) => {

        if (res.data?.extractedData && fieldName.includes("gstCertificates")) {
          const extracted: ExtractedGSTData = res.data.extractedData;
          extractedDataArray.push(extracted);
        }
      });

      if (addressId && fileUrls.length > 0) {
        setAddresses((prev) => prev.map((a) => {
          if (a.id !== addressId) return a;
          const copy = { ...a };
          if (fieldName.includes("gstCertificates")) {
            copy.gstCertificates = [...(copy.gstCertificates || []).filter(Boolean), ...fileUrls];
          } else if (fieldName.includes("intransitCertificate")) {
            copy.intransitCertificates = [...(copy.intransitCertificates || []).filter(Boolean), ...fileUrls];
          }
          return copy;
        }));
      }

      if (fieldName.includes("gstCertificates") && extractedDataArray.length && addressId) {
        applyExtractedDataArray(extractedDataArray, fieldName, arr.map((f) => f.name), addressId);
      }

      setUploadedFilesMap((prev) => {
        const copy = { ...prev };
        copy[fieldName] = (copy[fieldName] || []).filter(f => !arr.some(uploadedFile => uploadedFile.name === f.name));

        copy[fieldName] = [
          ...(copy[fieldName] || []),
          ...uploadResults.map((res: any, i: number) => ({
            name: res.filename || arr[i]?.name || `file_${i + 1}.pdf`,
            extractedData: res.data?.extractedData,
            addressId,
          })),
        ];
        return copy;
      });
    } catch (err: any) {
      console.error("Upload failed:", err);
      alert("Failed to upload files. Please try again.");
      setUploadedFilesMap((prev) => {
        const copy = { ...prev };
        copy[fieldName] = (copy[fieldName] || []).filter(f => !arr.some(uploadedFile => uploadedFile.name === f.name));
        if (copy[fieldName].length === 0) delete copy[fieldName];
        return copy;
      });
    } finally {
      const input = fileInputRefs.current[fieldName];
      if (input) input.value = "";
    }
  };

  const applyExtractedDataArray = (extractedArr: ExtractedGSTData[], fieldName: string, fileNames: string[], addressId?: string) => {
    if (!extractedArr || extractedArr.length === 0 || !addressId) return;

    const expectedType = fieldName.includes("billing") ? "billing" : "shipping";

    extractedArr.forEach((extracted, index) => {
      if (!extracted) return;
      setAddresses((prev) => {
        const next = [...prev];
        const addrIndex = next.findIndex((a) => a.id === addressId && a.type === expectedType);
        if (addrIndex === -1) return next;
        const updated = { ...next[addrIndex] };

        const addrParts = extracted.address ? extracted.address.split(",").map((p) => p.trim()) : [];
        const street = addrParts[0] || extracted.address || "";
        const houseNo = addrParts.length > 1 ? addrParts[1] : "";

        updated.streetName = updated.streetName || street;
        updated.houseNumber = updated.houseNumber || houseNo;
        updated.city = updated.city || extracted.city;
        updated.region = updated.region || extracted.gstin.slice(0, 2) || "";
        updated.country = updated.country || extracted.country;
        updated.postalCode = updated.postalCode || extracted.pinCode;
        updated.gstNumber = updated.gstNumber || extracted.gstin;

        next[addrIndex] = updated;
        return next;
      });
    });
  };

  const removeTemp = (fieldName: string, index: number) => {
    removeTempUpload(fieldName, index);
  };

  const removeFromAddress = (addressId: string, fieldName: string, index: number) => {
    removeFileUrlFromAddress(addressId, fieldName, index);
  };

  const clearTempForField = (fieldName: string) => {
    removeTempUpload(fieldName, -1);
  };

  const billing = addresses.filter((a) => a.type === "billing");
  const shipping = addresses.filter((a) => a.type === "shipping");

  return (
    <section className="bg-gray-50 p-6 rounded-xl">
      <div className="flex items-center gap-3 mb-6 pb-3 border-b border-gray-200">
        <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
          <MapPin className="w-5 h-5" />
        </div>
        <h2 className="text-xl font-semibold text-gray-800">Addresses</h2>
      </div>

         {validationErrors.general && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-600 text-sm">{validationErrors.general}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        <div>
  <div className="flex justify-between items-center mb-3">
    <h4 className="font-semibold">Billing Addresses</h4>
    {isEditable && (
      <button
        onClick={(e) => { e.stopPropagation(); e.preventDefault(); addAddress("billing") }}
        className="px-3 py-2 bg-blue-600 text-white rounded inline-flex items-center gap-2"
      >
        <Plus className="w-4 h-4" /> Add Billing
      </button>
    )}
  </div>

  {billing.length > 0 ? (
    <div className="space-y-4">
      {billing.map((addr, index) => (
        <AddressCard
          key={addr.id}
          address={addr}
          isEditable={isEditable}
          onUpdate={(u) => updateAddress(addr.id, u)}
          onRemove={removeAddress}
          onSetPrimary={setPrimaryAddress}
          addressFileFields={addressFileFields}
          setAddressFileFields={setAddressFileFields}
          uploadedFilesMap={uploadedFilesMap}
          handleFileUpload={handleFileUpload}
          removeUploadedFileFromMap={(fieldName, idx) => {
            if (idx === -1) clearTempForField(fieldName);
            else removeTemp(fieldName, idx);
          }}
          validationErrors={validationErrors}
          addressIndex={index}
        />
      ))}
    </div>
  ) : (
    <div className="text-center py-8 text-gray-500">No billing addresses added yet</div>
  )}
</div>

       
       <div>
  <div className="flex justify-between items-center mb-3">
    <h4 className="font-semibold">Shipping Addresses</h4>
    {isEditable && (
      <button
        onClick={() => addAddress("shipping")}
        className="px-3 py-2 bg-blue-600 text-white rounded inline-flex items-center gap-2"
      >
        <Plus className="w-4 h-4" /> Add Shipping
      </button>
    )}
  </div>

  {shipping.length > 0 ? (
    <div className="space-y-4">
      {shipping.map((addr, index) => (
        <AddressCard
          key={addr.id}
          address={addr}
          isEditable={isEditable}
          onUpdate={(u) => updateAddress(addr.id, u)}
          onRemove={removeAddress}
          onSetPrimary={setPrimaryAddress}
          addressFileFields={addressFileFields}
          setAddressFileFields={setAddressFileFields}
          uploadedFilesMap={uploadedFilesMap}
          handleFileUpload={handleFileUpload}
          removeUploadedFileFromMap={(fieldName, idx) => {
            if (idx === -1) clearTempForField(fieldName);
            else removeTemp(fieldName, idx);
          }}
          validationErrors={validationErrors}
          addressIndex={index}
        />
      ))}
    </div>
  ) : (
    <div className="text-center py-8 text-gray-500">No shipping addresses added yet</div>
  )}
</div>
      </div>
    </section>
  );
};

export default AddressSection;