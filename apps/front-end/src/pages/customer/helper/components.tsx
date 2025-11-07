import { Trash2 } from "lucide-react";
import { Address } from "../types/customer";

import React from "react";

export const InputField: React.FC<{
  label: string;
  type?: "text" | "select" | "number" | "email" | "date";
  value?: string;
  onChange: (value: string) => void;
  required?: boolean;
  icon?: React.ReactNode;
  inputRef?: React.RefObject<HTMLInputElement>;
  index: number;
  disabled?: boolean;
  options?: string[];
}> = ({
  label,
  type = "text",
  value = "",
  onChange,
  required = false,
  icon,
  inputRef,
  index,
  disabled = false,
  options = [],
  hasError = false,
  errorMessage = "",
}) => {
  const commonClasses = `w-full border rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors ${
    icon ? "pl-10" : ""
  } ${disabled ? "bg-gray-100 cursor-not-allowed opacity-60" : ""} ${
    hasError ? "border-red-500" : "border-gray-300"
  }`;

   const handleChange = (newValue: string) => {
    console.log(`Input changed: ${label}`, newValue);
    onChange(newValue);
  };

  return (
    <div key={index}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      <div className="relative">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
            {icon}
          </div>
        )}

        {/* Render select if options exist, otherwise input */}
        {type === "select" && options.length > 0 ? (
          <select
            value={value}
            onChange={(e) => {
              e.stopPropagation();
              console.log(`Select changed: ${label}`, e.target.value);
              onChange(e.target.value);
            }}
            className={commonClasses}
            disabled={disabled}
            required={required}
          >
            <option value="">Select {label}</option>
            {options.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            value={value}
            onChange={(e) => {
              console.log(`Input changed: ${label}`, e.target.value);
              e.stopPropagation();
              onChange(e.target.value);
            }}
            onKeyDown={(e) => console.log(`Key down on ${label}:`, e.key)}
            onClick={(e) => {
              e.stopPropagation();
              console.log(`Clicked input: ${label}, attempting to focus`, inputRef);
              inputRef?.current?.focus();
              if (document.activeElement === inputRef?.current) {
                console.log(`Focus successful on ${label}`);
              } else {
                console.warn(`Focus failed on ${label}, active element:`, document.activeElement);
              }
            }}
            onFocus={() => console.log(`Focus event on ${label}`)}
            className={commonClasses}
            required={required}
            // ref={inputRef}
            disabled={disabled}
          />
        )}
      </div>
       {hasError && errorMessage && (
        <p className="text-red-500 text-xs mt-1">{errorMessage}</p>
      )}
    </div>
  );
};


export const AddressForm: React.FC<{
  address: Address;
  onChange: (address: Address) => void;
  onRemove: () => void;
  onSetPrimary: () => void;
  isPrimary: boolean;
  disabled?: boolean;
}> = ({ address, onChange, onRemove, onSetPrimary, isPrimary, disabled = false }) => (
  <div className="border border-gray-200 rounded-lg p-4 bg-white">
    <div className="flex justify-between items-center mb-4">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-gray-700 capitalize">
          {address.type} Address {isPrimary && '(Primary)'}
        </span>
        {isPrimary && (
          <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">
            Primary
          </span>
        )}
      </div>
      <div className="flex gap-2">
        {!isPrimary && !disabled && (
          <button
            type="button"
            onClick={onSetPrimary}
            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
          >
            Set Primary
          </button>
        )}
        {!disabled && (
          <button
            type="button"
            onClick={onRemove}
            className="text-red-600 hover:text-red-800"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="md:col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Address <span className="text-red-500">*</span>
        </label>
        <textarea
          value={address.address}
          onChange={(e) => onChange({ ...address, address: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
          required
          rows={3}
          disabled={disabled}
        />
      </div>
      <input
        type="text"
        placeholder="City"
        value={address.city}
        onChange={(e) => onChange({ ...address, city: e.target.value })}
        className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
        required
        disabled={disabled}
      />
      <input
        type="text"
        placeholder="District"
        value={address.district}
        onChange={(e) => onChange({ ...address, district: e.target.value })}
        className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
        required
        disabled={disabled}
      />
      <input
        type="text"
        placeholder="Country"
        value={address.country}
        onChange={(e) => onChange({ ...address, country: e.target.value })}
        className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
        required
        disabled={disabled}
      />
      <input
        type="text"
        placeholder="Pin Code"
        value={address.pinCode}
        onChange={(e) => onChange({ ...address, pinCode: e.target.value })}
        className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
        required
        disabled={disabled}
      />
    </div>
  </div>
);



 export const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { color: 'bg-gray-100 text-gray-800', label: 'Draft' },
      pending: { color: 'bg-yellow-100 text-yellow-800', label: 'Pending Approval' },
      approved: { color: 'bg-green-100 text-green-800', label: 'Approved' },
      rejected: { color: 'bg-red-100 text-red-800', label: 'Rejected' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };