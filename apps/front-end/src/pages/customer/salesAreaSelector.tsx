import React, { useState, useEffect } from "react";

interface Props {
  metadata: Record<string, any>;
  setMetadata: (key: string, value: any) => void;
  disabled?: boolean;
}

/* ---------- MAPPING (Sales Org → Offices → Groups) ---------- */
interface Mapping {
  [salesOrg: string]: {
    offices: { value: string; label: string }[];
    groups: Record<string, { value: string; label: string }[]>;
  };
}

const salesMapping: Mapping = {
  IN01: {
    offices: [
      { value: "I001", label: "I001 - IN: Module Eastern" },
      { value: "I002", label: "I002 - IN: Module Western" },
      { value: "I003", label: "I003 - IN: Module Northern" },
      { value: "I004", label: "I004 - IN: Module Southern" },
      { value: "I005", label: "I005 - IN: Module Others" },
    ],
    groups: {
      I001: [
        { value: "A01", label: "A01 - IN: Module ER SE1" },
        { value: "A02", label: "A02 - IN: Module ER SE2" },
      ],
      I002: [
        { value: "A03", label: "A03 - IN: Module WR SE1" },
        { value: "A04", label: "A04 - IN: Module WR SE2" },
      ],
      I003: [
        { value: "A05", label: "A05 - IN: Module NR SE1" },
        { value: "A06", label: "A06 - IN: Module NR SE2" },
      ],
      I004: [
        { value: "A07", label: "A07 - IN: Module SR SE1" },
        { value: "A08", label: "A08 - IN: Module SR SE2" },
      ],
      I005: [
        { value: "A09", label: "A09 - IN: Module OR SE1" },
        { value: "A10", label: "A10 - IN: Module OR SE2" },
      ],
    },
  },
};

/* ---------- OTHER DROPDOWNS (backend required) ---------- */
const creditSegmentOptions = [
  { value: "IN01DICD", label: "IN01DICD - VSL India: ModulesDirect Sales(V006)" },
  { value: "IN01DIFI", label: "IN01DIFI - VSL India: ModulesDirect Finance(V001)" },
  { value: "IN01DTCD", label: "IN01DTCD - VSL India: ModulesDistributor(V007)" },
  { value: "IN01EXCD", label: "IN01EXCD - VSL India: ModulesExport(V008)" },
  { value: "IN01ICCD", label: "IN01ICCD - VSL India: ModulesIntercompany(V009)" },
  { value: "IN01INCD", label: "IN01INCD - VSL India: ModulesInstitutional(V010)" },
  { value: "IN01STCD", label: "IN01STCD - VSL India: ModulesStock Transfer(V011)" },
];

const ruleOptions = [
  { value: "D", label: "D - B2B-EXIST Rule for Existing Customers - Business Area" },
  { value: "B2B-NEW", label: "B2B-NEW - Rule for New Business Customers" },
  { value: "B2C-EXIST", label: "B2C-EXIST - Rule for Existing Customers - Private" },
  { value: "B2C-NEW", label: "B2C-NEW - Rule for New Private Customers" },
  { value: "STANDARD", label: "STANDARD - Standard Rule with no automatic calculation" },
];

const SalesAreaAndGroupingSelector: React.FC<Props> = ({
  metadata,
  setMetadata,
  disabled = false,
}) => {
  /* ---------- Cascading state ---------- */
  const [salesOrg, setSalesOrg] = useState<string>(metadata.salesOrganization ?? "");
  const [salesOffice, setSalesOffice] = useState<string>(metadata.salesOffice ?? "");
  const [salesGroup, setSalesGroup] = useState<string>(metadata.salesGroup ?? "");

  const [availableOffices, setAvailableOffices] = useState<{ value: string; label: string }[]>([]);
  const [availableGroups, setAvailableGroups] = useState<{ value: string; label: string }[]>([]);

  /* ---------- Sync with metadata ---------- */
  useEffect(() => {
    if (salesOrg && salesMapping[salesOrg]) {
      setAvailableOffices(salesMapping[salesOrg].offices);
      setSalesOffice("");
      setSalesGroup("");
      setAvailableGroups([]);
      setMetadata("salesOrganization", salesOrg);
    } else {
      setAvailableOffices([]);
      setAvailableGroups([]);
    }
  }, [salesOrg, setMetadata]);

  useEffect(() => {
    if (salesOrg && salesOffice && salesMapping[salesOrg]?.groups[salesOffice]) {
      setAvailableGroups(salesMapping[salesOrg].groups[salesOffice]);
      setSalesGroup("");
      setMetadata("salesOffice", salesOffice);
    } else {
      setAvailableGroups([]);
    }
  }, [salesOffice, salesOrg, setMetadata]);

  useEffect(() => {
    if (salesGroup) setMetadata("salesGroup", salesGroup);
  }, [salesGroup, setMetadata]);

  /* ---------- Helper for generic changes ---------- */
  const handleChange = (key: string, value: string) => setMetadata(key, value);

  return (
    <div className="space-y-6">

      {/* ---------- 1. Cascading Sales Org → Office → Group ---------- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-white rounded-lg border">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Sales Organization
          </label>
          <select
            value={salesOrg}
            onChange={(e) => setSalesOrg(e.target.value)}
            disabled={disabled}
            className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
          >
            <option value="">Select Sales Org</option>
            {Object.keys(salesMapping).map((org) => (
              <option key={org} value={org}>
                {org} - VSL India: Modules
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Sales Office
          </label>
          <select
            value={salesOffice}
            onChange={(e) => setSalesOffice(e.target.value)}
            disabled={!salesOrg || disabled}
            className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
          >
            <option value="">Select Sales Office</option>
            {availableOffices.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Sales Group
          </label>
          <select
            value={salesGroup}
            onChange={(e) => setSalesGroup(e.target.value)}
            disabled={!salesOffice || disabled}
            className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
          >
            <option value="">Select Sales Group</option>
            {availableGroups.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ---------- 2. All other required fields (no duplicates) ---------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

        {/* Sales District */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Sales District
          </label>
          <input
            type="text"
            value={metadata.salesDistrict ?? ""}
            onChange={(e) => handleChange("salesDistrict", e.target.value)}
            disabled={disabled}
            className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
          />
        </div>

        {/* Credit Segment */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Credit Segment
          </label>
          <select
            value={metadata.creditSegment ?? ""}
            onChange={(e) => handleChange("creditSegment", e.target.value)}
            disabled={disabled}
            className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
          >
            <option value="">Select Credit Segment</option>
            {creditSegmentOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {/* Rule */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Credit Rule
          </label>
          <select
            value={metadata.rule ?? ""}
            onChange={(e) => handleChange("rule", e.target.value)}
            disabled={disabled}
            className="w-full p-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
          >
            <option value="">Select Rule</option>
            {ruleOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

       

     

      </div>
    </div>
  );
};

export default SalesAreaAndGroupingSelector;