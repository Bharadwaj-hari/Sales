import React from "react";
import { Banknote, Upload, Mail, Phone, Printer } from "lucide-react";
import SectionHeader from "../Shared/SectionHeader";
import { InputField } from "../../helper/components";

// File Upload Field Component
interface FileUploadFieldProps {
  label: string;
  value: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
}

const FileUploadField: React.FC<FileUploadFieldProps> = ({ label, value, onChange, disabled }) => {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    onChange(file);
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">{label}</label>
      <label
        htmlFor="file-upload"
        className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition ${
          disabled ? "opacity-50 cursor-not-allowed" : ""
        }`}
      >
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <Upload className="w-8 h-8 mb-2 text-gray-400" />
          <p className="mb-1 text-sm text-gray-600">
            {value ? value.name : "Click to upload"}
          </p>
          <p className="text-xs text-gray-500">PDF, PNG, JPG up to 5MB</p>
        </div>
        <input
          id="file-upload"
          type="file"
          className="hidden"
          accept=".pdf,.png,.jpg,.jpeg"
          onChange={handleFileChange}
          disabled={disabled}
        />
      </label>
      {value && !disabled && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="text-xs text-red-600 hover:text-red-800"
        >
          Remove
        </button>
      )}
    </div>
  );
};

// Communication Option Component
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

interface Props {
  isEditable: boolean;
  metadata: Record<string, any>;
  setMetadata: (key: string, value: any) => void;
   validationErrors: Record<string, string>;
  clearValidationError: (field: string) => void;
  hasSubmitted: boolean;
}

const BankDetailsSection: React.FC<Props> = ({ isEditable, metadata, setMetadata ,validationErrors,
  clearValidationError,
  hasSubmitted }) => {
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

  const handleFileChange = (file: File | null) => {
    setMetadata("bankProofDocument", file);
      if (validationErrors.bankProofDocument) {
      clearValidationError("bankProofDocument");
    }
  };

  const selectedComm = metadata.preferredCommunication || "";

    const handleFieldChange = (key: string, value: any) => {
    setMetadata(key, value);
    if (validationErrors[key]) {
      clearValidationError(key);
    }
  };

    const handleCommunicationChange = (key: string) => {
    setMetadata("preferredCommunication", key);
    // Clear the communication validation error when user selects an option
    if (validationErrors.preferredCommunication) {
      clearValidationError("preferredCommunication");
    }
  };


   const hasCommunicationError = !!validationErrors.preferredCommunication;
  const hasBankProofError = !!validationErrors.bankProofDocument;


  return (
    <section className="bg-gray-50 p-6 rounded-xl space-y-6">
      <SectionHeader icon={<Banknote className="w-5 h-5" />} title="Bank Details" />

      {/* Bank Input Fields */}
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
    required={field.required}
            />
          </div>
        ))}
      </div>
      
  <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-700 flex items-center">
          <span className="mr-2">Preferred Mode of Communication</span>
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          
          <div className="space-y-3">{communicationOptions.map((option) => (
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
          <p className="text-red-500 text-xs mt-1">{validationErrors.preferredCommunication}</p>
        )}
          </div>

           <FileUploadField
          label="Upload Bank Proof (Cancelled Cheque / Passbook)"
          value={metadata.bankProofDocument || null}
          onChange={handleFileChange}
          disabled={!isEditable}
        />

        {hasBankProofError && (
          <p className="text-red-500 text-xs mt-1">{validationErrors.bankProofDocument}</p>
        )}
        </div>
      </div>


      {/* Document Upload */}
      <div className="max-w-md">
       
      </div>

      {/* Preferred Mode of Communication */}
    
    </section>
  );
};

export default BankDetailsSection;