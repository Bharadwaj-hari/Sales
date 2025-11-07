// src/components/sections/LocalInformationSection.tsx
import React from "react";

interface Props {
  isEditable: boolean;
  metadata: Record<string, any>;
  setMetadata: (key: string, value: any) => void;
   validationErrors: Record<string, string>;
  clearValidationError: (field: string) => void;
  hasSubmitted: boolean;
}

const LocalInformationSection: React.FC<Props> = ({
  isEditable,
  metadata,
  setMetadata,
   validationErrors,
  clearValidationError,
  hasSubmitted,
}) => {
  const localInfo = metadata.localInformation || {};

  const handleChange = (field: string, value: any) => {
    setMetadata("localInformation", {
      ...localInfo,
      [field]: value,
    });
    if (validationErrors[field]) {
      clearValidationError(field);
    }
  };

  return (
    <section className="border border-blue-400 rounded-md p-4 mt-6">
      <h3 className="text-blue-600 font-semibold mb-4">Local Information</h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* PAN No */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            PAN No <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            placeholder="Enter"
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
            value={localInfo.panNo || ""}
            onChange={(e) => handleChange("panNo", e.target.value.toUpperCase())}
            disabled={!isEditable}
            required
          />
            {validationErrors.panNo && (
            <p className="text-red-500 text-xs mt-1">{validationErrors.panNo}</p>
          )}
        </div>

        {/* CIN */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            CIN
          </label>
          <input
            type="text"
            placeholder="Enter"
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
            value={localInfo.cin || ""}
            onChange={(e) => handleChange("cin", e.target.value)}
            disabled={!isEditable}
              required
          />
           {validationErrors.cin && (
    <p className="text-red-500 text-xs mt-1">{validationErrors.cin}</p>
  )}
        </div>


        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Validity Date
          </label>
          <input
            type="date"
            required={true}
            placeholder="Enter"
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
            value={localInfo.validDate || ""}
            onChange={(e) => handleChange("validDate", e.target.value)}
            disabled={!isEditable}
          />
           {validationErrors.validDate && (
            <p className="text-red-500 text-xs mt-1">{validationErrors.validDate}</p>
          )}
        </div>

        {/* IEC No */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            IEC No
          </label>
          <input
            type="text"
            placeholder="Enter"
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
            value={localInfo.iecNo || ""}
            onChange={(e) => handleChange("iecNo", e.target.value)}
            disabled={!isEditable}
             required
          />
            {validationErrors.iecNo && (
    <p className="text-red-500 text-xs mt-1">{validationErrors.iecNo}</p>
  )}
        </div>
      </div>

      {/* Unregistered Checkbox */}
      <div className="mt-4 flex items-center">
        <input
          id="unregistered"
          type="checkbox"
          className="h-4 w-4 text-blue-600 border-gray-300 rounded"
          checked={!!localInfo.unregistered}
          onChange={(e) => handleChange("unregistered", e.target.checked)}
          disabled={!isEditable}
        />
        <label
          htmlFor="unregistered"
          className="ml-2 text-sm text-gray-700 select-none"
        >
          Unregistered
        </label>
      </div>
    </section>
  );
};

export default LocalInformationSection;
