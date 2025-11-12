import React, { useState, useRef, useEffect } from "react";
import { useCustomerStore } from "../../../store/customer.store";
import { customerService } from "../service/customer.service";
import { fileUploadService } from "../service/file-upload.service";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FileText,
  Banknote as Bank,
  Truck,
  Building,
  Edit3,
} from "lucide-react";

import SectionHeader from "./Shared/SectionHeader";
import { getStatusBadge } from "../helper/components";
import SalesDataSection from "./Sections/SalesDataSection";
import SoldToPartySection from "./Sections/SoldToPartySection";
import ContactSection from "./Sections/ContactSection";
import AddressSection from "./Sections/AddressSection";
import BankDetailsSection from "./Sections/BankDetailsSection";
import LocalInformationSection from "./Sections/LocalInformationSection";
import { useUserInfo } from "store/auth.store";
import { renderField } from "../../approvals/customerCreateApproval";
import { toast } from "react-toastify";
// import SoldToPartySection from "./Sections/SoldToPartySection";
// import ContactSection from "./Sections/ContactSection";
// import SalesDataSection from "./Sections/SalesDataSection";
// import BankDetailsSection from "./Sections/BankDetailsSection";
// import AddressSection from "./Sections/AddressSection";
// import { getStatusBadge } from "./helper/components";

interface ValidationErrors {
  salesData?: Record<string, string>;
  soldToParty?: Record<string, string>;
  contact?: Record<string, string>;
  address?: Record<string, string>;
  bankDetails?: Record<string, string>;
  localInformation?: Record<string, string>;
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
  const rowData = location.state || null;
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>(
    {},
  );
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (rowData) {
      console.log("Initializing form with rowData:", rowData);
      setField("customerName", rowData.customerName || "");
      setField("email", rowData.email || "");
      setField("contactNo", rowData.contactNo || "");

      if (rowData.metadata) {
        console.log("Setting metadata:", rowData.metadata);
        Object.entries(rowData.metadata).forEach(([key, value]) => {
          if (key !== "addresses") {
            setMetadata(
              key,
              value ||
                (key === "gstno" ? [] : key === "taxCategories" ? [] : ""),
            );
          }
        });

        if (rowData.metadata.addresses) {
          console.log("Setting addresses:", rowData.metadata.addresses);
          setMetadata("addresses", rowData.metadata.addresses);
          const newFileFields: Record<string, string[]> = {};
          rowData.metadata.addresses.forEach((addr) => {
            newFileFields[addr.id] = [
              `${addr.type}_intransitCertificate_${addr.id}`,
            ];
          });
        }
      }

      setIsEditing(rowData.status !== "approved");
    }

    return () => {
      console.log("Cleaning up form state");
      reset();
    };
  }, [rowData, setField, setMetadata, reset]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const user = useUserInfo();
  //const isEditable = !metadata.soldToParty &&!rowData || rowData.status === "draft" || rowData.status === "rejected" || isEditing;
  const currentStatus = rowData?.status || metadata.status;
  const isEditable =
    (!rowData ||
      currentStatus === "draft" ||
      currentStatus === "rejected" ||
      isEditing) &&
    !["pending", "approved"].includes(currentStatus);

  // Only show buttons if status is not pending/pending_approval and editable
  const canEditOrSubmit = !["pending", "approved"].includes(currentStatus);
  const validateForm = (): boolean => {
    const errors: ValidationErrors = {};
    let isValid = true;

    // Sales Data validation
    const salesDataErrors: Record<string, string> = {};
    if (!metadata.currency) {
      salesDataErrors.currency = "Currency is required";
      isValid = false;
    }
    if (!metadata.reconciliationAccount) {
      salesDataErrors.reconciliationAccount =
        "Reconciliation Account is required";
      isValid = false;
    }
    if (!metadata.salesOrganization) {
      salesDataErrors.salesOrganization = "Sales Organization is required";
      isValid = false;
    }
    if (!metadata.salesOffice) {
      salesDataErrors.salesOffice = "Sales Office is required";
      isValid = false;
    }
    if (!metadata.salesGroup) {
      salesDataErrors.salesGroup = "Sales Group is required";
      isValid = false;
    }
    if (!metadata.salesDistrict) {
      salesDataErrors.salesDistrict = "Sales District is required";
      isValid = false;
    }
    if (!metadata.creditSegment) {
      salesDataErrors.creditSegment = "Credit Segment is required";
      isValid = false;
    }
    if (!metadata.creditRule) {
      salesDataErrors.creditRule = "Credit Rule is required";
      isValid = false;
    }
    if (!metadata.deliveryPriority) {
      salesDataErrors.deliveryPriority = "Delivery Priority is required";
      isValid = false;
    }
    if (!metadata.paymentTerms) {
      salesDataErrors.paymentTerms = "Payment Terms is required";
      isValid = false;
    }
    if (!metadata.shippingCondition) {
      salesDataErrors.shippingCondition = "Shipping Condition is required";
      isValid = false;
    }
    if (!metadata.incoterms) {
      salesDataErrors.incoterms = "Incoterms is required";
      isValid = false;
    }
    if (!metadata.priceListType) {
      salesDataErrors.priceListType = "Price List Type is required";
      isValid = false;
    }
    if (!metadata.supplyingPlant) {
      salesDataErrors.supplyingPlant = "Supplying Plant is required";
      isValid = false;
    }
    if (Object.keys(salesDataErrors).length > 0) {
      errors.salesData = salesDataErrors;
    }

    // Sold To Party validation
    const soldToPartyErrors: Record<string, string> = {};
    if (!metadata.customerName) {
      soldToPartyErrors.customerName = "Customer Name is required";
      isValid = false;
    }
    if (!metadata.searchTerm) {
      soldToPartyErrors.searchTerm = "Search Term is required";
      isValid = false;
    }
    if (Object.keys(soldToPartyErrors).length > 0) {
      errors.soldToParty = soldToPartyErrors;
    }

    // Contact validation
    const contactErrors: Record<string, string> = {};
    if (!metadata.email) {
      contactErrors.email = "Email is required";
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(metadata.email)) {
      contactErrors.email = "Email is invalid";
      isValid = false;
    }
    if (!metadata.contactNo) {
      contactErrors.contactNo = "Contact Number is required";
      isValid = false;
    }
    if (Object.keys(contactErrors).length > 0) {
      errors.contact = contactErrors;
    }

    // Address validation
    const addressErrors: Record<string, string> = {};
    if (!metadata.addresses || metadata.addresses.length === 0) {
      addressErrors.general = "At least one address is required";
      isValid = false;
    } else {
      metadata.addresses.forEach((address: any, index: number) => {
        if (!address.streetName) {
          addressErrors[`address_${index}_streetName`] =
            "Street Name is required";
          isValid = false;
        }
        if (!address.city) {
          addressErrors[`address_${index}_city`] = "City is required";
          isValid = false;
        }
        if (!address.country) {
          addressErrors[`address_${index}_country`] = "Country is required";
          isValid = false;
        }
        if (!address.postalCode) {
          addressErrors[`address_${index}_postalCode`] =
            "Postal Code is required";
          isValid = false;
        }
      });
    }
    if (Object.keys(addressErrors).length > 0) {
      errors.address = addressErrors;
    }

    // Bank Details validation
    const bankDetailsErrors: Record<string, string> = {};
    if (!metadata.accountHolderName) {
      bankDetailsErrors.accountHolderName = "Account Holder Name is required";
      isValid = false;
    }
    if (!metadata.bankName) {
      bankDetailsErrors.bankName = "Bank Name is required";
      isValid = false;
    }
    if (!metadata.branchName) {
      bankDetailsErrors.branchName = "Branch Name is required";
      isValid = false;
    }
    if (!metadata.accountNumber) {
      bankDetailsErrors.accountNumber = "Account Number is required";
      isValid = false;
    }
    if (!metadata.ifscCode) {
      bankDetailsErrors.ifscCode = "IFSC Code is required";
      isValid = false;
    }
    if (!metadata.preferredCommunication) {
      bankDetailsErrors.preferredCommunication =
        "Preferred Mode of Communication is required";
      isValid = false;
    }
    if (!metadata.bankProofDocument) {
      bankDetailsErrors.bankProofDocument = "Bank Proof Document is required";
      isValid = false;
    }
    if (Object.keys(bankDetailsErrors).length > 0) {
      errors.bankDetails = bankDetailsErrors;
    }

    // Local Information validation
    const localInformationErrors: Record<string, string> = {};
    if (!metadata.localInformation?.panNo) {
      localInformationErrors.panNo = "PAN No is required";
      isValid = false;
    }
    if (!metadata.localInformation?.validDate) {
      localInformationErrors.validDate = "Validity Date is required";
      isValid = false;
    }
    if (!metadata.localInformation?.cin) {
      localInformationErrors.cin = "CIN is required";
      isValid = false;
    }
    // ADD IEC VALIDATION IF REQUIRED
    if (!metadata.localInformation?.iecNo) {
      localInformationErrors.iecNo = "IEC No is required";
      isValid = false;
    }

    if (Object.keys(localInformationErrors).length > 0) {
      errors.localInformation = localInformationErrors;
    }

    setValidationErrors(errors);
    return isValid;
  };

  const clearValidationError = (
    section: keyof ValidationErrors,
    field: string,
  ) => {
    setValidationErrors((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: undefined,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent, isDraft = false) => {
    e.preventDefault();

    if (!isDraft) {
      setHasSubmitted(true);
      if (!validateForm()) return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        customerName: metadata.customerName,
        email: metadata.email,
        contactNo: metadata.contactNo,
        status: isDraft ? "draft" : "pending",
        metadata: { ...metadata, requestedBy: user.email },
      };

      if (rowData && rowData.id) {
        payload.id = rowData.id; // Include the UUID for updates
      }

      console.log(payload); // If it's a re-submission after rejection
      if (rowData?.status === "rejected") {
        await customerService.resubmitForApproval(payload); // <-- call the approval endpoint
        toast.error("Submitted for approval again!");
      } else {
        await customerService.createCustomer(payload);
        toast.success(isDraft ? "Saved as Draft" : "Submitted Successfully!");
      }

      setIsEditing(false);
      setHasSubmitted(false);
      setValidationErrors({});
      if (!isDraft) navigate("/Customers");
    } catch (err) {
      console.error("Error saving customer:", err);
      alert("Error saving customer");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    // If editing an existing record, exit edit mode
    if (rowData && isEditing) {
      setIsEditing(false);
      // Reset form to original data
      if (rowData.metadata) {
        Object.entries(rowData.metadata).forEach(([key, value]) => {
          if (key !== "addresses") {
            setMetadata(key, value);
          }
        });
        if (rowData.metadata.addresses) {
          setMetadata("addresses", rowData.metadata.addresses);
        }
      }
      setValidationErrors({});
      setHasSubmitted(false);
    } else {
      // If creating a new record, reset the form completely
      reset();

      // Explicitly clear the sales organization fields that are managed by SalesAreaAndGroupingSelector
      setMetadata("salesOrganization", "");
      setMetadata("salesOffice", "");
      setMetadata("salesGroup", "");
      setMetadata("salesDistrict", "");
      setMetadata("creditSegment", "");
      setMetadata("creditRule", "");

      setValidationErrors({});
      setHasSubmitted(false);

      // Force remount of SalesDataSection
      setResetKey((prev) => prev + 1);
      console.log("Form cancelled - resetting to initial state");
    }
  };

  return (
    <div
      // onSubmit={(e) => handleSubmit(e)}
      className="max-w-7xl mx-auto bg-white p-8 rounded-2xl shadow-lg space-y-8"
    >
      <button
        onClick={() => window.history.back()}
        className="flex items-center text-gray-600 hover:text-gray-800"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5 mr-1"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 19l-7-7 7-7"
          />
        </svg>
        Back
      </button>
      <div className="flex justify-between items-center border-b pb-6">
        <div>
          <h1 className="text-3xl font-bold text-headingText">
            {rowData ? "Customer Details" : "Create New Customer"}
          </h1>
          <p className="text-gray-600 mt-1">
            {rowData
              ? `Customer ID: ${rowData.customerId}`
              : "Fill customer details below"}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {rowData && getStatusBadge(rowData.status)}
          {rowData?.status !== "approved" && !isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Edit3 className="w-4 h-4" /> Edit
            </button>
          )}
        </div>
      </div>

      {metadata.soldToParty && (
        <div className="border rounded-xl border-gray-200 p-4 shadow-sm bg-white">
          <h3 className="font-semibold text-blue-600 mb-3">
            Sold To Party (SAP)
          </h3>
          <table className="min-w-full text-sm text-gray-700 border">
            <thead className="bg-gray-100 text-left">
              <tr>
                <th className="px-4 py-2 w-1/5">Sold To Party</th>
                <th className="px-4 py-2 w-2/5">Address</th>
                <th className="px-4 py-2 w-1/5">City</th>
                <th className="px-4 py-2 w-1/5">Country</th>
                <th className="px-4 py-2 w-1/5">Phone</th>
                <th className="px-4 py-2 w-1/5">Email</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const soldTo = metadata.soldToParty;
                const address =
                  soldTo?.to_BusinessPartnerAddress?.results?.[0] || {};
                const phone =
                  address?.to_PhoneNumber?.results?.[0]?.PhoneNumber || "-";
                const email =
                  address?.to_EmailAddress?.results?.[0]?.EmailAddress || "-";
                const fullAddress = [
                  address?.StreetName,
                  address?.HouseNumber,
                  address?.PostalCode,
                  address?.Region,
                ]
                  .filter(Boolean)
                  .join(", ");

                return (
                  <tr className="border-t hover:bg-gray-50 transition">
                    <td className="px-4 py-2 font-medium">
                      {soldTo.BusinessPartner || "-"}
                    </td>
                    <td className="px-4 py-2">{fullAddress || "-"}</td>
                    <td className="px-4 py-2">{address?.CityName || "-"}</td>
                    <td className="px-4 py-2">{address?.Country || "-"}</td>
                    <td className="px-4 py-2">{phone}</td>
                    <td className="px-4 py-2">{email}</td>
                  </tr>
                );
              })()}
            </tbody>
          </table>
        </div>
      )}

      {/* ---- SHIP TO PARTIES ---- */}
      {metadata.shipToParties && metadata.shipToParties.length > 0 && (
        <div className="border rounded-xl border-gray-200 p-4 shadow-sm bg-white mt-5">
          <h3 className="font-semibold text-blue-600 mb-3">
            Ship To Parties (SAP)
          </h3>
          <table className="min-w-full text-sm text-gray-700 border">
            <thead className="bg-gray-100 text-left">
              <tr>
                <th className="px-4 py-2 w-1/6">Ship To Party</th>
                <th className="px-4 py-2 w-2/6">Address</th>
                <th className="px-4 py-2 w-1/6">City</th>
                <th className="px-4 py-2 w-1/6">Country</th>
                <th className="px-4 py-2 w-1/6">Phone</th>
                <th className="px-4 py-2 w-1/6">Email</th>
              </tr>
            </thead>
            <tbody>
              {metadata.shipToParties.map((shipToParty, index) => {
                // Safely access nested properties
                const address =
                  shipToParty?.businessPartner?.to_BusinessPartnerAddress
                    ?.results?.[0] || {};
                const phone =
                  address?.to_PhoneNumber?.results?.[0]?.PhoneNumber || "-";
                const email =
                  address?.to_EmailAddress?.results?.[0]?.EmailAddress || "-";

                // Build full address safely
                const fullAddress =
                  [
                    address?.StreetName,
                    address?.HouseNumber,
                    address?.PostalCode,
                    address?.CityName,
                  ]
                    .filter(Boolean)
                    .join(", ") || "-";

                return (
                  <tr
                    key={index}
                    className="border-t hover:bg-gray-50 transition"
                  >
                    <td className="px-4 py-2 font-medium">
                      {shipToParty.bp || shipToParty.customer || "-"}
                    </td>
                    <td className="px-4 py-2">{fullAddress}</td>
                    <td className="px-4 py-2">{address?.CityName || "-"}</td>
                    <td className="px-4 py-2">{address?.Country || "-"}</td>
                    <td className="px-4 py-2">{phone}</td>
                    <td className="px-4 py-2">{email}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {isEditable && metadata.comment && (
        <p className="text-sm text-red-600">{metadata.comment}</p>
      )}
      <SalesDataSection
        key={`sales-data-${resetKey}`}
        isEditable={isEditable}
        setMetadata={setMetadata}
        metadata={metadata}
        validationErrors={validationErrors.salesData || {}}
        clearValidationError={(field) =>
          clearValidationError("salesData", field)
        }
        hasSubmitted={hasSubmitted}
      />
      <SoldToPartySection
        isEditable={isEditable}
        setMetadata={setMetadata}
        metadata={metadata}
        validationErrors={validationErrors.soldToParty || {}}
        clearValidationError={(field) =>
          clearValidationError("soldToParty", field)
        }
        hasSubmitted={hasSubmitted}
      />
      <ContactSection
        isEditable={isEditable}
        setMetadata={setMetadata}
        metadata={metadata}
        validationErrors={validationErrors.contact || {}}
        clearValidationError={(field) => clearValidationError("contact", field)}
        hasSubmitted={hasSubmitted}
      />

      <AddressSection
        isEditable={isEditable}
        setMetadata={setMetadata}
        metadata={metadata}
        validationErrors={validationErrors.address || {}}
        clearValidationError={(field) => clearValidationError("address", field)}
        hasSubmitted={hasSubmitted}
      />
      <BankDetailsSection
        isEditable={isEditable}
        setMetadata={setMetadata}
        metadata={metadata}
        validationErrors={validationErrors.bankDetails || {}}
        clearValidationError={(field) =>
          clearValidationError("bankDetails", field)
        }
        hasSubmitted={hasSubmitted}
      />
      <LocalInformationSection
        isEditable={isEditable}
        setMetadata={setMetadata}
        metadata={metadata}
        validationErrors={validationErrors.localInformation || {}}
        clearValidationError={(field) =>
          clearValidationError("localInformation", field)
        }
        hasSubmitted={hasSubmitted}
      />

      <div className="flex justify-end gap-4">
        {canEditOrSubmit && !metadata.soldToParty && (
          <button
            type="button"
            onClick={handleCancel}
            className="px-6 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Reset
          </button>
        )}

        {canEditOrSubmit && (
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
              onClick={(e) => handleSubmit(e, false)}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? "Submitting..." : "Submit for Approval"}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default CreateCustomerForm;
