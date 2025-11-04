import React from "react";
import { Phone } from "lucide-react";
import SectionHeader from "../Shared/SectionHeader";
import { InputField } from "../../helper/components";

interface Props {
  isEditable: boolean;
  metadata: Record<string, any>;
  setMetadata: (key: string, value: any) => void;
}

const ContactSection: React.FC<Props> = ({ isEditable, metadata, setMetadata }) => {
  const fields = [
    { key: "email", label: "Email", type: "email" },
    { key: "contactNo", label: "Contact Number" },
  ];

  return (
    <section className="bg-gray-50 p-6 rounded-xl">
      <SectionHeader icon={<Phone className="w-5 h-5" />} title="Contact Details" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {fields.map((field, i) => (
          <InputField
            key={field.key}
            label={field.label}
            type={field.type}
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

export default ContactSection;
