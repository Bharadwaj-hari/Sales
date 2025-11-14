import React, { useState, useEffect } from "react";
import { CheckCircle, XCircle, Eye } from "lucide-react";
import { useParams } from "react-router-dom";
import { useApprovalStore } from "../../store/approval.store";
import { useAuthStore } from "../../store/auth.store";
import { customerService } from "../customer/service/customer.service";
import PDFViewerSidebar from "../../components/common/pdfFileView/pdfView";
import { toast } from "react-toastify";
export const renderField = (
  label: string,
  value?: string | number | string[] | any,
) => {
  // Handle array values (like GST numbers)
  let displayValue = value;
  if (Array.isArray(value)) {
    displayValue = value.join(", ");
  } else if (value === null || value === undefined || value === "") {
    displayValue = "-";
  } else if (typeof value === "object") {
    displayValue = JSON.stringify(value);
  } else if (typeof value === "boolean") {
    displayValue = value ? "Yes" : "No";
  }

  return (
    <div key={label} className="flex flex-col p-2 w-1/4 min-w-[220px]">
      <span className="text-gray-500 text-sm">{label}</span>
      <span className="font-medium text-gray-800 break-words">
        {displayValue}
      </span>
    </div>
  );
};
const CustomerApproval: React.FC = () => {
  const { id: approvalId } = useParams<{ id: string }>();
  const { selectedApproval, fetchApprovalById, updateStatus } =
    useApprovalStore();
  const user = useAuthStore((state) => state.user);

  const [status, setStatus] = useState<"Pending" | "Approved" | "Rejected">(
    "Pending",
  );
  const [comment, setComment] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [pdfViewer, setPdfViewer] = useState<{
    isOpen: boolean;
    url: string;
    fileName: string;
  }>({
    isOpen: false,
    url: "",
    fileName: "",
  });
  const [loadingPdf, setLoadingPdf] = useState<string | null>(null);

  // Fetch approval data when component mounts
  useEffect(() => {
    if (approvalId) {
      fetchApprovalById(Number(approvalId));
    }
  }, [approvalId, fetchApprovalById]);

  // Update local state when selectedApproval changes
  useEffect(() => {
    if (selectedApproval) {
      setStatus(
        (selectedApproval.status as "Pending" | "Approved" | "Rejected") ||
          "Pending",
      );
      setComment(selectedApproval.comment || "");
    }
  }, [selectedApproval]);

  // Function to open PDF viewer with signed URL
  const openPdfViewer = async (fileUrl: string, fileName: string) => {
    try {
      setLoadingPdf(fileUrl);

      // Get signed URL for the PDF
      const signedUrl = await customerService.getSignedURL(fileUrl);

      setPdfViewer({
        isOpen: true,
        url: signedUrl,
        fileName: fileName || "Document",
      });
    } catch (error) {
      console.error("Failed to get signed URL:", error);
      alert("Failed to load document. Please try again.");
    } finally {
      setLoadingPdf(null);
    }
  };

  // Function to close PDF viewer
  const closePdfViewer = () => {
    setPdfViewer({ isOpen: false, url: "", fileName: "" });
  };

  const handleApprove = async () => {
    if (!user?.id || !approvalId) {
      alert("User not authenticated or approval ID missing");
      return;
    }

    setIsProcessing(true);
    try {
      await updateStatus(
        Number(approvalId),
        "APPROVED",
        undefined,
        selectedApproval?.orderId,
      );

      setStatus("Approved");
      await fetchApprovalById(Number(approvalId));
      toast.success("Customer approved successfully!");
    } catch (err) {
      console.error("Approval failed:", err);
      toast.error("Approval failed. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!user?.id || !approvalId) {
      alert("User not authenticated or approval ID missing");
      return;
    }

    if (!comment.trim()) {
      alert("Please provide a comment for rejection");
      return;
    }

    setIsProcessing(true);
    try {
      await updateStatus(
        Number(approvalId),
        "REJECTED",
        { comments: comment },
        selectedApproval?.orderId,
      );

      setStatus("Rejected");
      await fetchApprovalById(Number(approvalId));
      toast.success("Customer Rejected successfully!");
    } catch (err) {
      console.error("Rejection failed:", err);
      toast.error("Rejection Failed. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Render document link with PDF viewing capability
  const renderDocumentLink = (
    url: string,
    index: number,
    documentType: string,
  ) => {
    const fileName = `Document_${documentType}_${index + 1}.pdf`;

    return (
      <div key={index} className="flex flex-col p-2 w-1/3 min-w-[200px]">
        <span className="text-gray-500 text-sm">
          {documentType} {index + 1}
        </span>
        <button
          onClick={() => openPdfViewer(url, fileName)}
          disabled={loadingPdf === url}
          className="flex items-center gap-1 text-blue-600 hover:text-blue-800 hover:underline transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Eye className="w-4 h-4" />
          {loadingPdf === url ? "Loading..." : "View Document"}
        </button>
      </div>
    );
  };

  const renderSection = (
    title: string,
    fields: { label: string; key: string; nestedKey?: string }[],
  ) => {
    // Get customer data from the nested structure
    const customerData = selectedApproval?.details || {};
    const metadata = customerData.metadata || {};

    return (
      <div className="border rounded-xl border-gray-300 p-4 shadow-sm bg-white">
        <h3 className="font-semibold text-blue-600 mb-3">{title}</h3>
        <div className="flex flex-wrap">
          {fields.map((f, index) => {
            let value;
            if (f.nestedKey === "metadata") {
              value = metadata[f.key];
            } else if (f.nestedKey === "details") {
              value = customerData[f.key];
            } else if (f.nestedKey === "localInformation") {
              value = metadata.localInformation
                ? metadata.localInformation[f.key]
                : undefined;
            } else {
              // Try both locations
              value = customerData[f.key] || metadata[f.key];
            }

            return (
              <React.Fragment key={f.key}>
                {renderField(f.label, value)}
                {/* Add border after every 4 fields for better visual separation */}
                {(index + 1) % 4 === 0 && index !== fields.length - 1 && (
                  <div className="w-full border-b border-dotted my-2"></div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  };

  // Get documents for a specific address from the address array
  const getAddressDocuments = (address: any) => {
    const documents: { type: string; urls: string[] }[] = [];

    // Check for GST certificates in the address object
    if (
      address.gstCertificates &&
      Array.isArray(address.gstCertificates) &&
      address.gstCertificates.length > 0
    ) {
      documents.push({
        type: "GST Certificate",
        urls: address.gstCertificates,
      });
    }

    // Check for intransit certificates in the address object
    if (
      address.intransitCertificates &&
      Array.isArray(address.intransitCertificates) &&
      address.intransitCertificates.length > 0
    ) {
      documents.push({
        type: "Intransit Declaration Certificate",
        urls: address.intransitCertificates,
      });
    }

    return documents;
  };

  const renderAddressSection = (
    type: "billing" | "shipping",
    title: string,
  ) => {
    const customerData = selectedApproval?.details || {};
    const metadata = customerData.metadata || {};
    const addresses = metadata.addresses || customerData.addresses || [];
    const filteredAddresses = addresses.filter(
      (addr: any) => addr.type === type,
    );

    if (filteredAddresses.length === 0) {
      return (
        <div className="border rounded-xl border-gray-300 p-4 shadow-sm bg-white">
          <h3 className="font-semibold text-blue-600 mb-3">{title}</h3>
          <div className="text-center text-gray-500 py-4">
            No {type} addresses found
          </div>
        </div>
      );
    }

    return (
      <div className="border rounded-xl border-gray-300 p-4 shadow-sm bg-white">
        <h3 className="font-semibold text-blue-600 mb-3">{title}</h3>
        <div className="space-y-4">
          {filteredAddresses.map((address: any, index: number) => {
            const addressDocuments = getAddressDocuments(address);

            return (
              <div
                key={address.id || index}
                className="border rounded-lg p-4 bg-gray-50"
              >
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-medium text-gray-700">
                    {type.charAt(0).toUpperCase() + type.slice(1)} Address{" "}
                    {index + 1}
                    {address.isPrimary && (
                      <span className="ml-2 px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                        Primary
                      </span>
                    )}
                  </h4>
                </div>

                {/* Address Fields */}
                <div className="flex flex-wrap">
                  {renderField("Street Name", address.streetName)}
                  {renderField("House Number", address.houseNumber)}
                  {renderField("City", address.city)}
                  {renderField("Region", address.region)}
                  {renderField("Country", address.country)}
                  {renderField("Postal Code", address.postalCode)}
                  {/*{renderField("PO Box", address.poBox)}*/}
                  {renderField("GST Number", address.gstNumber)}
                </div>

                {/* Tax Information */}
                {address.taxDetails && (
                  <div className="mt-4 pt-4 border-t">
                    <h5 className="font-medium text-gray-700 mb-2">
                      Tax Information
                    </h5>
                    <div className="flex flex-wrap">
                      {renderField(
                        "TCS Applicable",
                        address.taxDetails.tcsApplicable ? "Yes" : "No",
                      )}
                      {renderField(
                        "TDS Applicable",
                        address.taxDetails.tdsApplicable ? "Yes" : "No",
                      )}
                      {address.taxDetails.taxCategory &&
                        renderField(
                          "Tax Category",
                          address.taxDetails.taxCategory,
                        )}

                      {/* Legacy tax categories for backward compatibility */}
                      {address.taxDetails.taxCategories &&
                        address.taxDetails.taxCategories.length > 0 && (
                          <>
                            {address.taxDetails.taxCategories.map(
                              (tax: any, taxIndex: number) => (
                                <div
                                  key={taxIndex}
                                  className="flex flex-col p-2 w-1/3 min-w-[200px]"
                                >
                                  <span className="text-gray-500 text-sm">
                                    {tax.CustomerTaxCategory}
                                  </span>
                                  <span className="font-medium text-gray-800">
                                    Classification:{" "}
                                    {tax.CustomerTaxClassification}
                                  </span>
                                </div>
                              ),
                            )}
                          </>
                        )}
                    </div>
                  </div>
                )}

                {/* Address-specific Documents */}
                {addressDocuments.length > 0 && (
                  <div className="mt-4 pt-4 border-t">
                    <h5 className="font-medium text-gray-700 mb-2">
                      Uploaded Documents
                    </h5>
                    <div className="space-y-3">
                      {addressDocuments.map((docGroup, docIndex) => (
                        <div key={docIndex}>
                          <h6 className="font-medium text-gray-600 text-sm mb-2">
                            {docGroup.type}
                          </h6>
                          <div className="flex flex-wrap">
                            {docGroup.urls.map(
                              (url: string, urlIndex: number) =>
                                renderDocumentLink(
                                  url,
                                  urlIndex,
                                  `${address.type.charAt(0).toUpperCase() + address.type.slice(1)} ${docGroup.type}`,
                                ),
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Check if actions should be disabled
  const isActionDisabled = status !== "Pending" || isProcessing;

  // Get customer data from the nested structure
  const customerData = selectedApproval?.details || {};
  const metadata = customerData.metadata || {};
  const customerName =
    customerData.customerName || selectedApproval?.customer || "N/A";
  const email = customerData.email || "N/A";
  const contactNo = customerData.contactNo || "N/A";
  console.log(metadata);
  // Get bank documents (these are not address-specific)
  const getBankDocuments = () => {
    if (
      metadata.bankProofDocument &&
      Array.isArray(metadata.bankProofDocument)
    ) {
      return metadata.bankProofDocument;
    }

    return [];
  };

  const bankDocuments = getBankDocuments();

  return (
    <div className="p-6 space-y-6">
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
      {/* PDF Viewer Modal */}
      {pdfViewer.isOpen && (
        <PDFViewerSidebar fileUrl={pdfViewer.url} onClose={closePdfViewer} />
      )}

      {/* Header */}
      <div className="flex justify-between items-center border-b pb-3">
        <h2 className="text-lg font-semibold text-gray-800">
          Customer Approval
        </h2>
        <div className="flex items-center gap-4">
          <span
            className={`px-4 py-1 rounded-full text-sm font-medium ${
              status === "Approved" || status === "APPROVED"
                ? "bg-green-100 text-green-700"
                : status === "Rejected" || status === "REJECTED"
                  ? "bg-red-100 text-red-700"
                  : "bg-yellow-100 text-yellow-700"
            }`}
          >
            {status}
            {isProcessing && " (Processing...)"}
          </span>
        </div>
      </div>

      {/* Approval Information */}
      <div className="border rounded-xl border-gray-300 p-4 shadow-sm bg-white">
        <h3 className="font-semibold text-blue-600 mb-3">
          Approval Information
        </h3>
        <div className="flex flex-wrap">
          {renderField("Approval ID", selectedApproval?.id)}
          {renderField("Request Type", selectedApproval?.requestType)}
          {renderField("Requested By", selectedApproval?.details?.requestedBy)}
          {renderField("Requested Date", selectedApproval?.requestedDate)}
          {renderField("Created At", formatDate(selectedApproval?.createdAt))}
          {renderField("Updated At", formatDate(selectedApproval?.updatedAt))}
        </div>
      </div>

      {/* Customer Basic Information */}
      <div className="border rounded-xl border-gray-300 p-4 shadow-sm bg-white">
        <h3 className="font-semibold text-blue-600 mb-3">
          Customer Basic Information
        </h3>
        <div className="flex flex-wrap">
          {renderField("Company Name", customerName)}
          {renderField("E-mail", email)}
          {renderField("Contact No", contactNo)}
          {/*{renderField("Status", customerData.status)}*/}

          {renderField("Requested By", customerData.requestedBy)}
        </div>
      </div>

      {/* Sold-to Party Information */}
      {renderSection("Sold-to Party Information", [
        { label: "Company Name", key: "customerName", nestedKey: "details" },
        { label: "Search Term", key: "searchTerm", nestedKey: "metadata" },
        // { label: "Search Term 1", key: "searchTerm1", nestedKey: "metadata" },
      ])}

      {/* Contact Information */}
      {renderSection("Contact Information", [
        { label: "E-mail", key: "email", nestedKey: "details" },
        { label: "Contact No", key: "contactNo", nestedKey: "details" },
        {
          label: "Preferred Communication",
          key: "preferredCommunication",
          nestedKey: "metadata",
        },
      ])}

      {/* Sales Data */}
      {renderSection("Sales Data", [
        // { label: "Company Code", key: "companyCode", nestedKey: "metadata" },
        {
          label: "Reconciliation Account",
          key: "reconciliationAccount",
          nestedKey: "metadata",
        },
        { label: "Payment Terms", key: "paymentTerms", nestedKey: "metadata" },
        {
          label: "Sales Organization",
          key: "salesOrganization",
          nestedKey: "metadata",
        },
        {
          label: "Sales District",
          key: "salesDistrict",
          nestedKey: "metadata",
        },

        { label: "Currency", key: "currency", nestedKey: "metadata" },
        //{ label: "Customer Pricing Procedure", key: "customerPricingProcedure", nestedKey: "metadata" },
        {
          label: "Delivery Priority",
          key: "deliveryPriority",
          nestedKey: "metadata",
        },
        {
          label: "Incoterms Classification",
          key: "incoterms",
          nestedKey: "metadata",
        },
        //{ label: "Customer Payment Terms", key: "customerPaymentTerms", nestedKey: "metadata" },
        {
          label: "Shipping Condition",
          key: "shippingCondition",
          nestedKey: "metadata",
        },
        { label: "Sales Group", key: "salesGroup", nestedKey: "metadata" },
        { label: "Sales Office", key: "salesOffice", nestedKey: "metadata" },
        {
          label: "Price List Type",
          key: "priceListType",
          nestedKey: "metadata",
        },
        {
          label: "Supplying Plant",
          key: "supplyingPlant",
          nestedKey: "metadata",
        },
        {
          label: "Customer Group",
          key: "customerGroup",
          nestedKey: "metadata",
        },
        {
          label: "Customer Account Assignment Group",
          key: "customerAccountAssignmentGroup",
          nestedKey: "metadata",
        },
        {
          label: "Credit Rule",
          key: "creditRule",
          //nestedKey: "metadata",
        },
        //{ label: "Partner Function", key: "partnerFunction", nestedKey: "metadata" },
        { label: "Price List", key: "priceList", nestedKey: "details" },
        { label: "Price Group", key: "priceGroup", nestedKey: "details" },
        { label: "Credit Segment", key: "creditSegment", nestedKey: "details" },
      ])}

      {/* Billing Addresses */}
      {renderAddressSection("billing", "Billing Addresses")}

      {/* Shipping Addresses */}
      {renderAddressSection("shipping", "Shipping Addresses")}

      {/* Bank Details */}
      <div className="border rounded-xl border-gray-300 p-4 shadow-sm bg-white">
        <h3 className="font-semibold text-blue-600 mb-3">Bank Details</h3>
        <div className="flex flex-wrap">
          {renderField("Bank Name", metadata.bankName)}
          {/* {renderField("Bank Country Key", metadata.bankCountryKey)} */}
          {renderField("Bank Number", metadata.accountNumber)}
          {renderField("Account Holder Name", metadata.accountHolderName)}
          {/* {renderField("Bank Account", metadata.accountNumber)} */}
          {/* {renderField("Bank Account Name", metadata.bankAccountName)}

          {renderField("Account Number", metadata.accountNumber)} */}
          {renderField("IFSC Code", metadata.ifscCode)}
          {renderField("Branch Name", metadata.branchName)}
        </div>

        {/* Bank Documents */}
        {bankDocuments.length > 0 && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="font-medium text-gray-700 mb-2">Bank Documents</h4>
            <div className="flex flex-wrap">
              {bankDocuments.map((url: string, index: number) =>
                renderDocumentLink(url, index, "Bank Document"),
              )}
            </div>
          </div>
        )}
      </div>

      {/* Local Information */}
      {metadata.localInformation && (
        <div className="border rounded-xl border-gray-300 p-4 shadow-sm bg-white">
          <h3 className="font-semibold text-blue-600 mb-3">
            Local Information
          </h3>
          <div className="flex flex-wrap">
            {renderField("PAN Number", metadata.localInformation.panNo)}
            {renderField(
              "Unregistered",
              metadata.localInformation.unregistered,
            )}
            {renderField(
              "Validation Date",
              new Date(metadata.localInformation.validDate).toLocaleDateString(
                "en-GB",
              ),
            )}
            {renderField("CIN", metadata.localInformation.cin)}
            {/* {renderField("Customer Account Group", metadata.customerAccountGroup)}
            {renderField("Grouping", metadata.grouping)} */}
          </div>
        </div>
      )}

      {/* Payment Information */}

      {/* Changed Products */}
      {customerData.changedProducts &&
        customerData.changedProducts.length > 0 && (
          <div className="border rounded-xl border-gray-300 p-4 shadow-sm bg-white">
            <h3 className="font-semibold text-blue-600 mb-3">
              Changed Products
            </h3>
            <div className="space-y-2">
              {customerData.changedProducts.map(
                (product: any, index: number) => (
                  <div key={index} className="border rounded-lg p-3 bg-gray-50">
                    <div className="flex flex-wrap">
                      {renderField("Product ID", product.id)}
                      {renderField("Product Name", product.name)}
                      {renderField("Quantity", product.quantity)}
                      {renderField("Price", product.price)}
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
        )}

      {customerData.soldToParty && (
        <div className="border rounded-xl border-gray-200 p-4 shadow-sm bg-white">
          <h3 className="font-semibold text-blue-600 mb-3">
            Sold To Party (SAP)
          </h3>
          <table className="min-w-full text-sm text-gray-700">
            <tbody>
              <tr className="border-b">
                <td className="font-medium py-2 w-1/3">Sold To Party Number</td>
                <td className="py-2">
                  {customerData.soldToParty.BusinessPartner}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* ---- SOLD TO PARTY ---- */}
      {customerData.soldToParty && (
        <div className="border rounded-xl border-gray-200 p-4 shadow-sm bg-white">
          <h3 className="font-semibold text-blue-600 mb-3">
            Sold To Party(SAP)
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
                const soldTo = customerData.soldToParty;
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
      {customerData.shipToParties && customerData.shipToParties.length > 0 && (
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
              {customerData.shipToParties.map((shipToParty, index) => {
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

      {/* Comment + Actions */}
      <div className="border rounded-xl p-4 bg-white shadow-sm">
        <h3 className="font-semibold text-gray-700 mb-2">Reviewer Comments</h3>
        <textarea
          className="w-full border rounded-lg p-2 text-sm focus:outline-none focus:ring focus:ring-blue-200"
          placeholder="Add your remarks..."
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          disabled={isActionDisabled}
        />

        {/* Action Buttons - Only show when pending */}
        {status === "Pending" || status === "PENDING" ? (
          <div className="flex justify-end mt-3 gap-3">
            <button
              onClick={handleReject}
              disabled={isActionDisabled}
              className={`flex items-center gap-1 border border-red-500 px-4 py-1.5 rounded-lg ${
                isActionDisabled
                  ? "bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed"
                  : "text-red-600 hover:bg-red-50"
              }`}
            >
              <XCircle size={18} />
              {"Reject"}
            </button>
            <button
              onClick={handleApprove}
              disabled={isActionDisabled}
              className={`flex items-center gap-1 border px-4 py-1.5 rounded-lg ${
                isActionDisabled
                  ? "bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed"
                  : "border-primary text-primary hover:bg-green-50"
              }`}
            >
              <CheckCircle size={18} />
              {isProcessing ? "Processing..." : "Approve"}
            </button>
          </div>
        ) : (
          <div className="text-center mt-3 p-3 bg-gray-50 rounded-lg">
            <p className="text-gray-600">
              This customer has been <strong>{status.toLowerCase()}</strong>.
              {comment && ` Comment: "${comment}"`}
            </p>
          </div>
        )}
      </div>

      {/* Loading state */}
      {!selectedApproval && (
        <div className="text-center p-8">
          <p className="text-gray-500">Loading customer data...</p>
        </div>
      )}
    </div>
  );
};

export default CustomerApproval;
