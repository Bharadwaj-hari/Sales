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

  const [status, setStatus] = useState("");
  const [comment, setComment] = useState("");
  const user = useAuthStore((state) => state.user);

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
    if (approvalId && selectedApproval?.orderId) {
      await updateStatus(Number(approvalId), status=="PARTIAL_APPROVED"?"APPROVED":"PARTIAL_APPROVED", {}, selectedApproval.orderId);
      setStatus(status==="PARTIAL_APPROVED"?"APPROVED":"PARTIAL_APPROVED");
        await addActivityComment(
        "Exception approval Approved",
        `Exceptional Approval ${approvalId} approved for split order ${selectedApproval?.details?.subOrder?.id || orderId}`
      );
      
    }
  };

  const handleReject = async () => {
    if (approvalId) {
      await updateStatus(Number(approvalId), "REJECTED");
    }
  };

  // --- Fetch approval ---
  useEffect(() => {
    if (approvalId) {
      fetchApprovalById(Number(approvalId));
    }
  }, [approvalId,updateStatus]);

  // --- Update local state when approval changes ---
  useEffect(() => {
    if (selectedApproval) {
      setStatus(selectedApproval.status );
      setComment(selectedApproval.comment || "");
    }
  }, [selectedApproval]);

  const subOrder = selectedApproval?.details?.subOrder;
  const masterOrder = selectedApproval?.details?.masterOrder;
  const extracted = selectedApproval?.details?.extractedData?.mandatory;

  const product = subOrder?.products;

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
                    currentStep={status==="PARTIAL_APPROVED"?1:(status==="Approved"||status==="APPROVED")?2:0}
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
                : status === "Approved"
                ? "text-[#060505] bg-[#E3F3E6]"
                : "text-red-700 bg-red-100"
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
            <p className="text-sm">{formatDate(subOrder?.orderDate)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Value</p>
            <p className="text-sm">{subOrder?.totalValue}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Quantity</p>
            <p className="text-sm">{subOrder?.quantity}</p>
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
            <p className="text-sm">{masterOrder?.totalValue}</p>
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
      {!(status==="APPROVED"||status==="Approved") && ( <div className="flex flex-col gap-10 p-4 mt-6">
        {/* <h2 className="text-lg font-semibold text-gray-700">Comment</h2>
        <textarea
          className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        ></textarea> */}

        <div className="flex justify-center space-x-4 mt-4">
          <button
            onClick={handleReject}
            className="w-[200px] px-6 py-2 bg-[#777777] text-white rounded-md hover:bg-gray-600"
          >
            Reject
          </button>
          <button
            onClick={handleApprove}
            className="w-[200px] px-6 py-2 bg-[#1177FF] text-white rounded-md hover:bg-blue-600"
          >
            Approve
          </button>
        </div>

      </div> )}
    </div>
  );
};

export default ExceptionFlow;
