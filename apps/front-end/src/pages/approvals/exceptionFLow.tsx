import React, { useState, useEffect } from "react";
import { useApprovalStore } from "../../store/approval.store";
import { useParams } from "react-router-dom";
import { useDocumentStore } from "../../store/document.store";
import Stepper from "../../components/common/Stepper/Stepper";
import { useActivityStore } from "../../store/activity.store";
import { useAuthStore } from "../../store/auth.store";

const ExceptionFlow: React.FC = () => {
  const { id: approvalId } = useParams<{ id: string }>();
  const { selectedApproval, fetchApprovalById, updateStatus } = useApprovalStore();
  const { fetchSignedUrl } = useDocumentStore();
  const { activities, fetchActivities, addActivity, loading } = useActivityStore();

  const [comment, setComment] = useState("");
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const user = useAuthStore((state) => state.user);

  // ✅ Use derived status from selectedApproval instead of local state
  const status = selectedApproval?.status || 'Pending';

  // --- Utility functions ---
  const formatDate = (dateString?: string) => {
    if (!dateString) return "";
    const d = new Date(dateString);
    return d.toLocaleDateString("en-GB"); // DD/MM/YYYY
  };

  const formatDateToYYYYMMDD = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(
      date.getDate()
    ).padStart(2, "0")}`;
  };

  const formatLcAmount = (amount?: string) => {
    if (!amount) return "";
    return Math.round(parseFloat(amount)).toString();
  };

  
  const addActivityComment = async (activityName: string, comment: string) => {
    try {
      await addActivity({
        activityUserId: user.id,
        activityName,
        comment,
        relationId: selectedApproval.orderSplitId,
      });
         fetchActivities(selectedApproval.orderSplitId);
    } catch (err) {
      console.error("Failed to add activity comment:", err);
    }
  };

  // --- Handlers ---
  const handleApprove = async () => {
    setIsApproving(true);
    try {
      if (approvalId && selectedApproval?.orderId) {
        // ✅ Determine current status to know if this is R1 or R2
        const currentStatus = selectedApproval.status || 'Pending';
        const isFirstApproval = currentStatus === 'Pending';
        const isSecondApproval = currentStatus === 'Partial Approved' || currentStatus === 'PARTIAL_APPROVED';

        // ✅ Always send "APPROVED" to backend - backend will handle R1/R2 logic
        await updateStatus(Number(approvalId), "APPROVED", {}, selectedApproval.orderId);
        
        // ✅ Refresh data to get updated status from backend
        await fetchApprovalById(Number(approvalId));

        // ✅ Add appropriate activity comment based on whether it's R1 or R2
        if (isFirstApproval) {
          await addActivityComment(
            "Exception Partially Approved",
            `EXCEPTIONAL APPROVAL partially approved for Sub-order ${selectedApproval?.details?.subOrder?.id || selectedApproval.orderId}`
          );
        } else if (isSecondApproval) {
          await addActivityComment(
            "Exception Approved",
            `EXCEPTIONAL APPROVAL fully approved for Sub-order ${selectedApproval?.details?.subOrder?.id || selectedApproval.orderId}`
          );
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsApproving(false);
    }
  };

  const handleReject = async () => {
    setIsRejecting(true);
    try {
      if (approvalId && selectedApproval?.orderId) {
        // ✅ Send reject status to backend
        await updateStatus(Number(approvalId), "REJECTED");
        
        // ✅ Refresh data to get updated status from backend
        await fetchApprovalById(Number(approvalId));

        // ✅ ADDED: Add rejection activity comment
        await addActivityComment(
          "Exception Rejected",
          `EXCEPTIONAL APPROVAL rejected for split order ${selectedApproval?.details?.subOrder?.id || selectedApproval.orderId}`
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsRejecting(false);
    }
  };

  // --- Fetch approval ---
  useEffect(() => {
    if (approvalId) {
      fetchApprovalById(Number(approvalId));
    }
  }, [approvalId]);

  // --- Update local state when approval changes ---
  useEffect(() => {
    if (selectedApproval) {
      setComment(selectedApproval.comment || "");
    }
  }, [selectedApproval]);

  // ✅ Get button text based on current status
  const getApproveButtonText = () => {
    if (isApproving) return "Processing...";
    
    switch (status) {
      case 'Pending':
        return "Approve";
      case 'Partial Approved':
      case 'PARTIAL_APPROVED':
        return "Approve";
      case 'Approved':
      case 'APPROVED':
        return "Approved";
      default:
        return "Approve";
    }
  };

  // ✅ Check if approve button should be disabled
  const isApproveDisabled = isApproving || isRejecting || status === 'Approved' || status === 'APPROVED' || status === 'REJECTED' || status === 'Declined';

  // ✅ Check if reject button should be disabled
  const isRejectDisabled = isRejecting || isApproving || status === 'Approved' || status === 'APPROVED' || status === 'REJECTED' || status === 'Declined';

  // ✅ Check if both buttons should be hidden (when rejected or fully approved)
  const shouldHideButtons = status === 'Approved' || status === 'APPROVED' || status === 'REJECTED' || status === 'Declined';

  const subOrder = selectedApproval?.details?.subOrder;
  const masterOrder = selectedApproval?.details?.masterOrder;
  const extracted = selectedApproval?.details?.extractedData?.mandatory;
  const product = subOrder?.products;
  const products = subOrder?.products || [];
  const details = selectedApproval?.details
  const quantityBySalesOrderItem = products.reduce((acc, item) => {
    if (!item.salesOrderItem) return acc;

    if (!acc[item.salesOrderItem]) acc[item.salesOrderItem] = 0;
    acc[item.salesOrderItem] += Number(item.quantity || 0);

    return acc;
  }, {});

  return (
    <div className="bg-[#EEEEEE] min-h-screen p-6">
      {/* Header */}
      <div className="mb-4 flex items-center space-x-3">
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
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          <span className="text-sm font-medium">Back</span>
        </button>
        <h1 className="text-[19px] font-bold text-[#202020]">Exception Approval</h1>
      </div>

      <div className="bg-white p-5 shadow-sm rounded-md m-4 ">
        <Stepper
          currentStep={status === "Partial Approved" || status === "PARTIAL_APPROVED" ? 1 : (status === "Approved" || status === "APPROVED") ? 2 : 0}
          className="p-4"
          steps={[
            { title: "Approval 1" },
            { title: "Approval 2" },
          ]}
        /> 
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md m-4">
        {/* Sub Order Details */}
        <div className="flex items-center justify-between mb-3 pb-2">
          <h2 className="text-[16px] font-semibold text-[#0080F7]">Sub Order Details</h2>
          <span
            className={`text-sm font-medium px-3 py-1 rounded-full ${
              status === "Pending"
                ? "text-[#1D4AB8] bg-[#D4E4FE]"
                : status === "Approved" || status === "APPROVED"
                ? "text-[#060505] bg-[#E3F3E6]"
                : status === "Partial Approved" || status === "PARTIAL_APPROVED"
                ? "text-yellow-700 bg-yellow-100"
                : status === "REJECTED" || status === "Declined"
                ? "text-red-700 bg-red-100"
                : "text-gray-700 bg-gray-100"
            }`}
          >
            {status}
          </span>
        </div>

        <div className="flex flex-wrap gap-6 p-4 mb-4">
          <div>
            <p className="text-sm text-gray-600">SO Number</p>
            <p className="text-sm">{selectedApproval?.orderId}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Customer</p>
            <p className="text-sm">{selectedApproval?.customer}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Order Date</p>
            <p className="text-sm">{(subOrder?.orderDate)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Value</p>
            <p className="text-sm">₹{details?.subOrderTotalValue}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Quantity</p>
            <p className="text-sm">
              {Object.entries(quantityBySalesOrderItem)
                .map(([salesOrderItem, qty]) => ` ${qty}`)
                .join(", ")}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Requested Delivery</p>
            <p className="text-sm">{formatDate(subOrder?.requestedDeliveryDate)}</p>
          </div>
        </div>
        

        {/* Master Order */}
        <hr className="my-5 border-dotted border-gray-300" />
        <h2 className="text-[16px] font-semibold text-[#7D7D7D]">Master Order Details</h2>
        <div className="flex flex-wrap gap-6 mb-4 p-4">
          <div>
            <p className="text-sm text-gray-600">Master ID</p>
            <p className="text-sm">{masterOrder?.id}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Customer</p>
            <p className="text-sm">{masterOrder?.customer}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Product</p>
            <p className="text-sm">{masterOrder?.product}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Quantity</p>
            <p className="text-sm">{masterOrder?.quantity}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Value</p>
            <p className="text-sm">₹{masterOrder?.totalValue}</p>
          </div>
        </div>  
      </div>

      <div className=" bg-white p-6 rounded-lg shadow-md mt-10 m-4">
        {product?.length > 0 && (
          <>
            <h2 className="text-[16px] font-semibold text-[#7D7D7D]">Product Details</h2>
            {product.map((p, i) => (
              <div
                key={i}
                className="flex flex-wrap gap-6 mb-4 p-4 border rounded-lg shadow-sm"
              >
                {[
                  { label: "Material Code", value: p.code },
                  { label: "Description", value: p.name },
                  { label: "Watt Peak", value: p.wattPeak },
                  { label: "Price Per Wp", value: p.pricePerWp },
                  { label: "Total Value", value: p.totalValue },
                ].map((item, index) => (
                  <div key={index}>
                    <p className="text-sm text-gray-600">{item.label}</p>
                    <p className="text-sm">{item.value}</p>
                  </div>
                ))}
              </div>
            ))}
          </>
        )}
      </div>

      {/* Comment + Actions */}
      {/* ✅ UPDATED: Hide buttons when status is Approved, REJECTED, or Declined */}
      {!shouldHideButtons && ( 
        <div className="flex flex-col gap-10 p-4 mt-6">
          <div className="flex justify-center space-x-4 mt-4">
            <button
              onClick={handleReject}
              disabled={isRejectDisabled}
              className={`w-[200px] px-6 py-2 text-white font-medium rounded-md focus:outline-none focus:ring-2 ${
                isRejectDisabled
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-[#777777] hover:bg-[#666666]"
              }`}
            >
              {isRejecting ? "Processing..." : "Reject"}
            </button>
            <button
              onClick={handleApprove}
              disabled={isApproveDisabled}
              className={`w-[200px] px-6 py-2 text-white font-medium rounded-md focus:outline-none focus:ring-2 ${
                isApproveDisabled
                  ? "bg-[#1177FF] cursor-not-allowed"
                  : "bg-[#1177FF] hover:bg-[#0066CC]"
              }`}
            >
              {getApproveButtonText()}
            </button>
          </div>
        </div>
      )}

      {/* ✅ ADDED: Show message when approval is rejected 
      {(status === 'REJECTED' || status === 'Declined') && (
        <div className="flex justify-center p-4 mt-6">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-md max-w-md text-center">
            <p className="font-medium">This approval has been rejected.</p>
            <p className="text-sm mt-1">No further actions can be taken.</p>
          </div>
        </div>
      )}*/}

      {/* ✅ ADDED: Show message when approval is fully approved 
      {(status === 'Approved' || status === 'APPROVED') && (
        <div className="flex justify-center p-4 mt-6">
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-md max-w-md text-center">
            <p className="font-medium">This approval has been fully approved.</p>
            <p className="text-sm mt-1">No further actions required.</p>
          </div>
        </div>
      )}*/}
    </div>
  );
};

export default ExceptionFlow;