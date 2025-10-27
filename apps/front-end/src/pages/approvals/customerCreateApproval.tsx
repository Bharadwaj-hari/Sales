import React, { useState, useEffect } from "react";
import { CheckCircle, XCircle } from "lucide-react";
import { useParams } from "react-router-dom";
import { useApprovalStore } from "../../store/approval.store";
import { useAuthStore } from "../../store/auth.store";

const CustomerApproval: React.FC = () => {
  const { id: approvalId } = useParams<{ id: string }>();
  const { selectedApproval, fetchApprovalById, updateStatus } = useApprovalStore();
  const user = useAuthStore((state) => state.user);
  
  const [status, setStatus] = useState<"Pending" | "Approved" | "Rejected">("Pending");
  const [comment, setComment] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch approval data when component mounts
  useEffect(() => {
    if (approvalId) {
      fetchApprovalById(Number(approvalId));
    }
  }, [approvalId, fetchApprovalById]);

  // Update local state when selectedApproval changes
  useEffect(() => {
    if (selectedApproval) {
      setStatus(selectedApproval.status as "Pending" | "Approved" | "Rejected" || "Pending");
      setComment(selectedApproval.comment || "");
    }
  }, [selectedApproval]);

  const handleApprove = async () => {
    if (!user?.id || !approvalId) {
      alert("User not authenticated or approval ID missing");
      return;
    }

    setIsProcessing(true);
    try {
      // Use the updateStatus function from approval store
      await updateStatus(
        Number(approvalId), 
        "APPROVED", 
        undefined, // No LC data needed for customer approval
        selectedApproval?.orderId // Pass orderId if needed
      );
      
      setStatus("Approved");
      // Refresh the approval data to get updated status from backend
      await fetchApprovalById(Number(approvalId));
      
      alert("Customer approved successfully!");
      
    } catch (err) {
      console.error("Approval failed:", err);
      alert("Approval failed. Please try again.");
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
      // Use the updateStatus function from approval store
      await updateStatus(
        Number(approvalId), 
        "REJECTED", 
        undefined, // No LC data needed for customer approval
        selectedApproval?.orderId // Pass orderId if needed
      );
      
      setStatus("Rejected");
      // Refresh the approval data to get updated status from backend
      await fetchApprovalById(Number(approvalId));
      
      alert("Customer rejected successfully!");
      
    } catch (err) {
      console.error("Rejection failed:", err);
      alert("Rejection failed. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const renderField = (label: string, value?: string | number) => (
    <div key={label} className="flex flex-col p-2 w-1/4 min-w-[220px]">
      <span className="text-gray-500 text-sm">{label}</span>
      <span className="font-medium text-gray-800">{value || "-"}</span>
    </div>
  );

  const renderSection = (title: string, fields: { label: string; key: string }[]) => {
    // Get customer data from selectedApproval metadata or details
    const customerData = selectedApproval?.metadata || selectedApproval?.details || {};
    
    return (
      <div className="border rounded-xl border-gray-300 p-4 shadow-sm bg-white">
        <h3 className="font-semibold text-blue-600 mb-3">{title}</h3>
        <div className="flex flex-wrap border-b border-dotted pb-3 mb-3">
          {fields.slice(0, 6).map((f) => renderField(f.label, customerData?.[f.key]))}
        </div>
        <div className="flex flex-wrap">
          {fields.slice(6).map((f) => renderField(f.label, customerData?.[f.key]))}
        </div>
      </div>
    );
  };

  // Check if actions should be disabled
  const isActionDisabled = status !== "Pending" || isProcessing;

  // Get customer data from selectedApproval
  const customerData = selectedApproval?.metadata || selectedApproval?.details || {};
  const customerName = customerData.customerName || selectedApproval?.customer || "N/A";
  const email = customerData.email || "N/A";
  const contactNo = customerData.contactNo || "N/A";

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center border-b pb-3">
        <h2 className="text-lg font-semibold text-gray-800">Customer Approval</h2>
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

      {/* Customer Basic Info */}
      <div className="border rounded-xl border-gray-300 p-4 shadow-sm bg-white">
        <h3 className="font-semibold text-blue-600 mb-3">Customer Basic Information</h3>
        <div className="flex flex-wrap">
          {renderField("Company Name", customerName)}
          {renderField("E-mail", email)}
          {renderField("Contact No", contactNo)}
        </div>
      </div>

      {/* General Info */}
      {renderSection("General Information", [
        { label: "Company Name", key: "customerName" },
        { label: "E-mail", key: "email" },
        { label: "Contact No", key: "contactNo" },
        { label: "Contact Person", key: "contactPerson" },
        { label: "Address", key: "address" },
        { label: "City", key: "city" },
        { label: "District", key: "district" },
        { label: "Country", key: "country" },
        { label: "Pin Code", key: "pinCode" },
        { label: "PAN No", key: "panno" },
        { label: "CIN", key: "cin" },
        { label: "IEC No", key: "iecno" },
        { label: "GST No", key: "gstno" },
      ])}

      {/* Billing Address */}
      {renderSection("Billing Address", [
        { label: "Address", key: "billing_address" },
        { label: "City", key: "billing_city" },
        { label: "District", key: "billing_district" },
        { label: "Country", key: "billing_country" },
        { label: "Pin Code", key: "billing_pincode" },
      ])}

      {/* Shipping Address */}
      {renderSection("Shipping Address", [
        { label: "Address", key: "shipping_address" },
        { label: "City", key: "shipping_city" },
        { label: "District", key: "shipping_district" },
        { label: "Country", key: "shipping_country" },
        { label: "Pin Code", key: "shipping_pincode" },
      ])}

      {/* Bank Details */}
      {renderSection("Customer Bank Details", [
        { label: "Bank Name", key: "bankname" },
        { label: "Account No", key: "accountno" },
        { label: "Branch", key: "branch" },
        { label: "Account Holder Name", key: "accountholdername" },
        { label: "IFSC Code", key: "ifsccode" },
        { label: "MICR Code", key: "micrcode" },
      ])}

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
        {(status === "Pending" || status === "PENDING") ? (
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
              {isProcessing ? "Processing..." : "Reject"}
            </button>
            <button
              onClick={handleApprove}
              disabled={isActionDisabled}
              className={`flex items-center gap-1 border px-4 py-1.5 rounded-lg ${
                isActionDisabled
                  ? "bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed"
                  : "border-green-600 text-green-700 hover:bg-green-50"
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