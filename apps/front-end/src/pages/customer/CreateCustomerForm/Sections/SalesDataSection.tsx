import React, { useEffect } from "react";
import { FileText } from "lucide-react";
import SectionHeader from "../Shared/SectionHeader";
import SalesAreaAndGroupingSelector from "../../salesAreaSelector";
import { InputField } from "../../helper/components";

interface Props {
     isEditable: boolean;
     setMetadata: (key: string, value: any) => void;
     metadata: Record<string, any>;
     validationErrors: Record<string, string>;
     clearValidationError: (field: string) => void;
     hasSubmitted: boolean;
}

/* ---------- STATIC DROPDOWNS ---------- */
const groupingOptions = [
     { value: "ZSPT", label: "ZSPT - VSL Sold To Party" },
     { value: "ZSHT", label: "ZSHT - VSL Ship To Party" },
     { value: "ZEMP", label: "ZEMP - VSL Employee" },
     { value: "ZSEV", label: "ZSEV - VSL Service Vendor" },
     { value: "ZPLT", label: "ZPLT - VSL Plant Customer/Vendor" },
];

const partnerFunctionOptions = [
     { value: "SP", label: "SP - Sold-to party" },
     { value: "SH", label: "SH - Ship-to party" },
     { value: "BP", label: "BP - Bill-to party" },
     { value: "PY", label: "PY - Payer" },
];

const currencyOptions = [
     { value: "INR", label: "INR - Indian Rupee" },
     { value: "USD", label: "USD - US Dollar" },
];

const deliveryPriorityOptions = [
     { value: "01", label: "01 - Standard" },
     { value: "02", label: "02 - High" },
];

const paymentTermsOptions = [
     { value: "Z001", label: "Z001 - Immediate" },
     { value: "Z002", label: "Z002 - 30 Days" },
     { value: "Z003", label: "Z003 - 60 Days" },
];

const customerGroupOptions = [
     { value: "01", label: "01 - Domestic" },
     { value: "02", label: "02 - Export" },
];

const PlantCode = [
     { Plant: "1001", Name: "Falta Manufacturing Unit" },
     { Plant: "1015", Name: "TamilNadu Manufacturing Unit" },
     { Plant: "1017", Name: "TamilNadu Manufacturing Unit" },
     { Plant: "1025", Name: "FALTA ODM 6 UNIT" },
     { Plant: "1026", Name: "CHENNAI ODM 7 UNIT" },
     { Plant: "1027", Name: "FALTA ODM 8 UNIT" },
].map((p) => ({ value: p.Plant, label: `${p.Plant} - ${p.Name}` }));

const shippingConditions = [
     { value: "01", label: "01 - Standard Shipping" },
     { value: "02", label: "02 - Express Shipping" },
     { value: "03", label: "03 - Priority Shipping" },
];

const incotermsOptions = [
     { value: "EXW", label: "EXW - Ex Works" },
     { value: "FOB", label: "FOB - Free On Board" },
     { value: "CIF", label: "CIF - Cost, Insurance & Freight" },
     { value: "DDP", label: "DDP - Delivered Duty Paid" },
];

const priceListTypes = [
     { value: "01", label: "01 - Standard Price List" },
     { value: "02", label: "02 - Contract Price List" },
     { value: "03", label: "03 - Promotional Price List" },
];

const SalesDataSection: React.FC<Props> = ({
     isEditable,
     setMetadata,
     metadata,
     validationErrors,
     clearValidationError,
     hasSubmitted,
}) => {
     /* ---------- APPLY DEFAULTS ON MOUNT ---------- */
     useEffect(() => {
          const defaults: Record<string, string> = {
               customerAccountAssignmentGroup: "01",
               customerPricingProcedure: "",
               priceGroup: "01",
               priceList: "01",
               customerGroup: "01",
          };

          Object.entries(defaults).forEach(([key, value]) => {
               if (metadata[key] === undefined || metadata[key] === null) {
                    setMetadata(key, value);
               }
          });
     }, [metadata, setMetadata]);

     const handleFieldChange = (key: string, value: any) => {
          setMetadata(key, value);
          if (validationErrors[key]) {
               clearValidationError(key);
          }
     };

     /* ---------- INPUT FIELDS CONFIG ---------- */
     const inputFields = [
          // Grouping & Partner
          //{ key: "grouping", label: "Customer Grouping", type: "select", options: groupingOptions },
          //{ key: "partnerFunction", label: "Partner Function", type: "select", options: partnerFunctionOptions },
          // Core Sales Data
          { key: "currency", label: "Currency", type: "select", options: currencyOptions },
          {
               key: "deliveryPriority",
               label: "Delivery Priority",
               type: "select",
               options: deliveryPriorityOptions,
          },
          {
               key: "paymentTerms",
               label: "Payment Terms",
               type: "select",
               options: paymentTermsOptions,
          },

          // Dropdowns
          {
               key: "shippingCondition",
               label: "Shipping Condition",
               type: "select",
               options: shippingConditions,
          },
          { key: "incoterms", label: "Incoterms", type: "select", options: incotermsOptions },
          {
               key: "priceListType",
               label: "Price List Type",
               type: "select",
               options: priceListTypes,
          },
          { key: "supplyingPlant", label: "Supplying Plant", type: "select", options: PlantCode },
          {
               key: "reconciliationAccount",
               label: "Reconciliation Account",
               type: "text",
               required: true,
               disabled: false,
          },

          // === DISABLED FIELDS WITH DEFAULTS ===
          {
               key: "customerAccountAssignmentGroup",
               label: "Customer Account Assignment Group",
               type: "text",
               disabled: true,
          },

          // {
          //   key: "customerPricingProcedure",
          //   label: "Customer Pricing Procedure",
          //   type: "text",
          //   disabled: true
          // },
          {
               key: "priceGroup",
               label: "Price Group",
               type: "text",
               disabled: true,
          },
          {
               key: "priceList",
               label: "Price List",
               type: "text",
               disabled: true,
          },
          {
               key: "customerGroup",
               label: "Customer Group",
               type: "select",
               options: customerGroupOptions,
               disabled: true,
          },
     ];

     return (
          <section className="bg-gray-50 p-6 rounded-xl">
               <SectionHeader icon={<FileText className="w-5 h-5" />} title="Sales Data" />

               {/* Cascading Sales Org → Office → Group */}
               <div className="mt-6 mb-10">
                    <SalesAreaAndGroupingSelector
                         metadata={metadata}
                         setMetadata={setMetadata}
                         disabled={!isEditable}
                         validationErrors={validationErrors}
                         clearValidationError={clearValidationError}
                    />
               </div>

               {/* All other fields in responsive grid */}
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {inputFields.map((field) => (
                         <InputField
                              key={field.key}
                              label={field.label}
                              type={field.type}
                              options={field.type === "select" ? field.options : undefined}
                              value={metadata[field.key] ?? ""}
                              disabled={field.disabled || !isEditable}
                              onChange={(v) => handleFieldChange(field.key, v)}
                              hasError={!!validationErrors[field.key]}
                              errorMessage={validationErrors[field.key]}
                              required={field.required || field.key === "reconciliationAccount"}
                              index={0} // Add this if needed
                         />
                    ))}
               </div>
          </section>
     );
};

export default SalesDataSection;
