import React from "react";
import { Building } from "lucide-react";
import SectionHeader from "../Shared/SectionHeader";
import { InputField } from "../../helper/components";

interface Props {
  isEditable: boolean;
  metadata: Record<string, any>;
  setMetadata: (key: string, value: any) => void;
   validationErrors: Record<string, string>;
  clearValidationError: (field: string) => void;
  hasSubmitted: boolean;
}

const SoldToPartySection: React.FC<Props> = ({ isEditable, metadata, setMetadata,  validationErrors,
  clearValidationError,
  hasSubmitted  }) => {
  const fields = [
    { key: "customerName", label: "Customer Name" },
    { key: "searchTerm", label: "Search Term" },
  ];

    const handleFieldChange = (key: string, value: any) => {
    setMetadata(key, value);
    if (validationErrors[key]) {
      clearValidationError(key);
    }
  };

  return (
    <section className="bg-gray-50 p-6 rounded-xl">
      <SectionHeader icon={<Building className="w-5 h-5" />} title="Sold To Party" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {fields.map((field, i) => (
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
    </section>
  );
};

export default SoldToPartySection;
