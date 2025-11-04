import React from "react";
import { Building } from "lucide-react";
import SectionHeader from "../Shared/SectionHeader";
import { InputField } from "../../helper/components";

interface Props {
  isEditable: boolean;
  metadata: Record<string, any>;
  setMetadata: (key: string, value: any) => void;
}

const SoldToPartySection: React.FC<Props> = ({ isEditable, metadata, setMetadata }) => {
  const fields = [
    { key: "customerName", label: "Customer Name" },
    { key: "searchTerm", label: "Search Term" },
  ];

  return (
    <section className="bg-gray-50 p-6 rounded-xl">

      {/* Sold To Party Input Fields */}
      
      <SectionHeader icon={<Building className="w-5 h-5" />} title="Sold To Party" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {fields.map((field, i) => (
          <InputField
            key={field.key}
            label={field.label}
            value={metadata[field.key] || ""}
            onChange={(value) => setMetadata(field.key, value)}
            index={i}
            inputRef={undefined}
            disabled={!isEditable}
          />
        ))}
      </div>
    </section>
  );
};

export default SoldToPartySection;
