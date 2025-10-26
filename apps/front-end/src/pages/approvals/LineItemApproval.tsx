// LineItemApproval.tsx
import React, { useState, useEffect } from 'react';
import { useParams, useLocation } from "react-router-dom";
import { useApprovalStore, updateLineItem } from "../../store/approval.store";
import { useActivityStore } from "../../store/activity.store";
import { useAuthStore } from "../../store/auth.store";


interface LineItemApprovalProps {
  approvalId: string;
  orderId: string;
  customer: string;
  orderDate: string;
  totalValue: string;
  crdd: string;
  salesPerson: string;
  requestedBy: string;
  quantity: string;
  customerName: string;
  productCode: string;
  productName: string;
  oldQuantity: string;
  newQuantity: string;
  lcNumber: string;
  lcAmount: string;
  lcDate: string;
  lcExpiryDate: string;
}

const LineItemApproval: React.FC<LineItemApprovalProps> = ({
  orderId = "ORD-502",
  requestedBy = "Mukesh M",
  customerName = "Green Energy Pvt Ltd",
  productCode = "97756989",
  productName = "Hypersol",
  lcNumber = "",
  lcAmount = "₹33,79,419",
  lcDate = "01/07/2025",
  lcExpiryDate = "30/07/2025",
}) => {

  const { id: approvalId } = useParams<{ id: string }>();
  const [status, setStatus] = useState('');
  const [comment, setComment] = useState('');
  const [soNumber, setSonumber] = useState('');
  const [customer, setCustomer] = useState('');
  const [orderDate, setOrderDate] = useState('');
  const [totalValue, setTotalValue] = useState('');
  const [masterOrderQuantity, setMasterOrderQuantity] = useState('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [opportunityId, setOpportunityId] = useState('');
  const [salesPerson, setSalesPerson] = useState('');
  const [materialCode, setMaterialCode] = useState('');
  const [materialDescription, setMaterialDescription] = useState('');
  const [wattPeak, setWattPeak] = useState('');
  const [oldQuantity, setOldQuantity] = useState('');
  const [quantity,setQuantity] =useState('');
  const [newQuantity, setNewQuantity] = useState('');
  const [pricePerWP, setPricePerWP] = useState('');
  const [lineItemTotalValue, setlineItemTotalValue] = useState('');
  const [crdd, setCrdd] = useState('');
  console.log('approvalId', approvalId);
  const { activities, fetchActivities, addActivity } = useActivityStore();
  const user = useAuthStore((state) => state.user);
  const location = useLocation();
  const isUpdate = location.pathname.includes("line-item-update");



  const { selectedApproval, fetchApprovalById, updateStatus } = useApprovalStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [approved, setApproved] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [masterOrderTotalvalue, setMasterOrderTotalvalue]=useState('');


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

 
 /* const handleApprove = async () => {
    if (!selectedApproval) return;
    setIsApproving(true);

    try {
      const salesOrder = selectedApproval.orderId;
      const orderSplitId = selectedApproval.orderSplitId;
      const plant = selectedApproval?.details?.delivery?.shipFrom || "1001";

      // ✅ Split products by isNew
      const existingItems = selectedApproval.details.changedProducts.filter(p => !p.isNew);
      const newItems = selectedApproval.details.changedProducts.filter(p => p.isNew);

      // 🔹 1️⃣ Return immediately if any existing item has null salesOrderItem
      if (existingItems.some(p => !p.salesOrderItem)) {
        console.warn("Approval aborted: One or more existing items are missing salesOrderItem");
        setIsApproving(false);
        return; // Early return
      }

      // 🔹 2️⃣ Update existing SAP line items
      for (const p of existingItems) {
        console.log("Updating existing line item:", {
          salesOrder,
          salesOrderItem: p.salesOrderItem,
          newQuantity: p.newQuantity,
          orderSplitId,
          materialCode: p.materialCode,
          reason: p.reason
        });

        await useApprovalStore.getState().updateLineItem(
          salesOrder,
          p.salesOrderItem,
          Number(p.newQuantity),
          orderSplitId,
          p.materialCode,
          p.reason || "Quantity update",
          Number(approvalId)
        );
      }

      // 🔹 3️⃣ Approve new line items
      for (const p of newItems) {
        const payload = {
          SalesOrder: salesOrder,
          Material: p.materialCode,
          RequestedQuantity: String(p.newQuantity || 0),
          RequestedQuantityUnit: "EA",
          ProductionPlant: plant,
        };

        console.log("Approving new line item:", payload);

        await useApprovalStore.getState().updateStatus(
          Number(approvalId),
          "APPROVED",
          payload,
          salesOrder
        );
      }

      // ✅ Add a single activity log after processing all items
      await addActivityComment(
        "Line Item Approved",
        `Line Item ${approvalId} approved for sales order ${salesOrder}`
      );

      setStatus("Approved");
      setApproved(true);

    } catch (err) {
      console.error("Approval failed:", err);
    } finally {
      setIsApproving(false);
    }
  };*/

   const handleApprove = async () => {
  if (!selectedApproval) return;
  setIsApproving(true);

  try {
    const salesOrder = selectedApproval.orderId;
    const orderSplitId = selectedApproval.orderSplitId;
    const plant = selectedApproval?.details?.delivery?.shipFrom || "1001";

    // ✅ Split products correctly
    const existingItems = selectedApproval.details.changedProducts.filter(p => !p.isNew);
    const newItems = selectedApproval.details.changedProducts.filter(p => p.isNew);

    // 🛑 Sanity check logs
    console.log("Existing items (not sent to SAP):", existingItems);
    console.log("New items (to be sent to SAP):", newItems);

    // 🔹 1️⃣ Update existing SAP line items (only for already present ones)
    for (const p of existingItems) {
      // Only call updateLineItem, NOT updateStatus
      if (!p.salesOrderItem) {
        console.warn("Skipping existing line item missing salesOrderItem:", p);
        continue;
      }

       const payload = {
        salesOrder,
        salesOrderItem: p.salesOrderItem,
        newQuantity: Number(p.newQuantity),
        orderSplitId,
        materialCode: p.materialCode,
        reason: p.reason || "Quantity update",
        originalWp: p.originalWp ?? null,
        pricePerWp: p.pricePerWp ?? null,
      };

      console.log("Updating existing line item with payload:", payload);

      await useApprovalStore.getState().updateLineItem(
        salesOrder,
        p.salesOrderItem,
        Number(p.newQuantity),
        orderSplitId,
        p.materialCode,
        p.reason || "Quantity update",
        Number(approvalId),
        p.originalWp,
        p.pricePerWp
      );
    }

    // 🔹 2️⃣ Approve ONLY new line items
    for (const p of newItems) {
      const payload = {
        SalesOrder: salesOrder,
        Material: p.materialCode,
        RequestedQuantity: String(p.newQuantity || 0),
        RequestedQuantityUnit: "EA",
        ProductionPlant: plant,
        originalWp: p.originalWp ?? null,
        pricePerWp: p.pricePerWp ?? null,
      };

      console.log("Approving NEW line item:", payload);

      // ✅ Only send this for isNew === true
      await useApprovalStore.getState().updateStatus(
        Number(approvalId),
        "APPROVED",
        payload,
        salesOrder
      );
    }

    // ✅ Add a single activity log
    await addActivityComment(
      "Line Item Approved",
      `Line Item ${approvalId} approved for Sub-order ${salesOrder}`
    );

    setStatus("Approved");
    setApproved(true);

  } catch (err) {
    console.error("Approval failed:", err);
  } finally {
    setIsApproving(false);
  }
};




  const handleReject = async () => {
    setIsRejecting(true);

    try {
      if (approvalId && selectedApproval) {
        await updateStatus(Number(approvalId), "REJECTED");

        // ✅ Add activity log for line item rejection
        await addActivityComment(
          "Line Item Rejected",
          `Line Item ${approvalId} rejected for Sub-order ${selectedApproval.orderId}`
        );

        setStatus("Rejected");
        setRejected(true);
      }
    } catch (err) {
      console.error("Line Item rejection failed:", err);
    } finally {
      setIsRejecting(false);
    }
  };


  useEffect(() => {
    if (approvalId) {
      fetchApprovalById(approvalId); // fetch the approval from the store/backend
    }
  }, [approvalId, fetchApprovalById]);

function formatDate(dateString?: string) {
  if (!dateString) return "";

  // Case 1: ISO format (2025-10-24T05:26:23.793Z)
  if (!isNaN(Date.parse(dateString))) {
    return new Date(dateString).toLocaleDateString("en-GB"); // ✅ DD/MM/YYYY
  }

  // Case 2: DD/MM/YYYY format (24/10/2025)
  const parts = dateString.split("/");
  if (parts.length === 3) {
    const [day, month, year] = parts.map(Number);
    const d = new Date(year, month - 1, day);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-GB");
    }
  }

  console.warn("Invalid date format:", dateString);
  return "Invalid Date";
}


  useEffect(() => {
    console.log("selectedApproval changed:", selectedApproval);
    if (selectedApproval) {
      console.log("Selected approval data:", selectedApproval); // <-- log the full object
      console.log('selectedApproval?.paymentDownloadUrl', selectedApproval?.paymentDownloadUrl);
      console.log('selectedApproval.details.orderId', selectedApproval.orderId);
      setSonumber(selectedApproval.orderId || '');
      setCustomer(selectedApproval.customer || '')
      setOrderDate((selectedApproval.details.orderDate || ''));
      setTotalValue(selectedApproval.details.totalValue || '');
      setMasterOrderQuantity(selectedApproval.details.masterOrderQuantity || '')
      setMasterOrderTotalvalue(selectedApproval.details.masterOrderTotalvalue || '')
      console.log('requestedDate value:', selectedApproval?.requestedDate);
   setExpectedDeliveryDate(formatDate(selectedApproval.requestedDate));
      setOpportunityId(selectedApproval?.details.opportunityId || '');
      setQuantity(selectedApproval?.details.quantity || '');
       const salesPersonValue = 
      selectedApproval.salesPerson || 
      selectedApproval?.details?.salesPerson ||
      selectedApproval?.salesOrder?.salesPerson ||
      selectedApproval?.details?.masterOrder?.salesPerson ||
      "N/A";

    setSalesPerson(salesPersonValue);
console.log("Sales Person:", {
  fromApproval: selectedApproval.salesPerson,
  fromDetails: selectedApproval?.details?.salesPerson,
});

      setMaterialCode(selectedApproval?.details?.subOrder?.products[0]?.code || '');
      setMaterialDescription(selectedApproval?.details?.subOrder?.products[0]?.name || '');
      setWattPeak(selectedApproval?.details?.subOrder?.products[0]?.wattPeak || '');
      setOldQuantity(selectedApproval?.details?.subOrder?.products[0]?.oldQuantity || '');
      setNewQuantity(selectedApproval?.details?.subOrder?.products[0]?.quantity || '');
      setPricePerWP(selectedApproval?.details?.subOrder?.products[0]?.pricePerWp || '');
      setlineItemTotalValue(selectedApproval?.details?.subOrder?.products[0]?.totalValue || '');
      setCrdd(formatDate(selectedApproval?.details?.crdd || ''));
      setStatus(selectedApproval?.status);

      console.log('crdd', selectedApproval?.details?.masterOrder?.crdd);




    }
  }, [selectedApproval]);

  return (
    <div className="bg-[#EEEEEE] min-h-screen p-6 flex flex-col gap-6">
      {/* Heading with Back Button */}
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

        <h1 className="text-[19px] font-bold text-[#202020]">{isUpdate ? "Line Item Update Approval" : "Line Item Approval"}</h1>
      </div>

      {/* Main Content */}
      <div className="bg-white p-6 box-lg shadow-md">
        {/* Order Details Heading with Status */}
        <div className="flex items-center justify-between mb-3 pb-2">
          <h2 className="text-[16px] font-semibold text-[#0080F7]">
            Sub order detail
          </h2>
          <span
            className={`text-sm font-medium px-3 py-1 rounded-full ${status?.toLowerCase() === "pending"
                ? "text-[#1D4AB8] bg-[#D4E4FE]"
                : status?.toLowerCase() === "approved"
                  ? "text-[#060505] bg-[#E3F3E6]"
                  : "text-red-700 bg-red-100"
              }`}
          >
            {status}
          </span>

        </div>

        <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
          <div className="pl-0 pr-6">
            {/**
            *  <p className="text-sm text-gray-600">Request ID</p>
            <p className="text-sm text-gray-600">{approvalId}</p>
            */}
            <p className="text-sm text-gray-600">SO Number</p>
            <p className="text-sm text-gray-600">{soNumber}</p>

          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Customer</p>
            <p className="text-sm text-gray-600">{customer}</p>
          </div>

          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Order Date</p>
            <p className="text-sm text-gray-600">{orderDate}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Total Value</p>
            <p className="text-sm text-gray-600">₹{totalValue}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Quantity</p>
            <p className="text-sm text-gray-600">{quantity}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Expected Delivery date</p>
            <p className="text-sm text-gray-600">{expectedDeliveryDate}</p>
          </div>
        </div>

        {/* Separator */}
        <hr
          className="my-5 border-0"
          style={{
            borderTop: "1px dotted #D0D3D9",
            borderImage:
              "repeating-linear-gradient(to right, #D0D3D9 0, #D0D3D9 16px, transparent 16px, transparent 32px) 1",
          }}
        />

        <h2 className="text-[16px] font-semibold text-[#7D7D7D]">
          Master order detail
        </h2>

        <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
          <div className="pl-0 pr-6">
            {/**
            *  <p className="text-sm text-gray-600">Request ID</p>
            <p className="text-sm text-gray-600">{approvalId}</p>
            */}
            <p className="text-sm text-gray-600">Opportunity ID</p>
            <p className="text-sm text-gray-600">{opportunityId}</p>

          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Customer</p>
            <p className="text-sm text-gray-600">{customer}</p>
          </div>

          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Sales Person</p>
            <p className="text-sm text-gray-600">{salesPerson}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Total Value</p>
            <p className="text-sm text-gray-600">₹{masterOrderTotalvalue}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Quantity</p>
            <p className="text-sm text-gray-600">{masterOrderQuantity}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">CRDD</p>
            <p className="text-sm text-gray-600">{crdd}</p>
          </div>
        </div>

        {/* Payment Information */}

        {/* Separator */}


      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <table className="w-full border-collapse">
          <thead>
            <tr className="divide-x divide-gray-300">
              <th className="px-4 py-2 text-sm text-gray-600 text-center">Material Code</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">Material Description</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">Watt Peak</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">Old Quantity</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">New Quantity</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">Price per watt peak</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">Total (€)</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">Reason for change</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200">
            {selectedApproval?.details?.changedProducts?.map((product, index) => (
              <tr key={index}>
                <td className="py-2 px-3 text-center">{product.materialCode}</td>
                <td className="py-2 px-3 text-center">{product.materialDescription}</td>
                <td className="py-2 px-3 text-center">{product.wattPeak}</td>
                <td className="py-2 px-3 text-center">
                  {product.oldQuantity}
                  {(() => {
                    const oldQ = Number(product.oldQuantity) || 0;
                    const newQ = Number(product.newQuantity) || 0;
                    if (newQ < oldQ) {
                      return (
                        <span className="ml-2 text-red-600 text-sm font-medium">
                          (- {oldQ - newQ})
                        </span>
                      );
                    }
                    if (newQ > oldQ) {
                      return (
                        <span className="ml-2 text-[#3CB13B] text-sm font-medium">
                          (+ {newQ - oldQ})
                        </span>
                      );
                    }
                    return null;
                  })()}
                </td>
                <td className="py-2 px-3 text-center">{product.newQuantity}</td>
                <td className="py-2 px-3 text-center">{product.pricePerWp}</td>
                <td className="py-2 px-3 text-center">{product.total}</td>
                <td className="py-2 px-3 text-center">{product.reason || "—"}</td>
              </tr>
            ))}

            {/* Grand Total Row */}

            <tr className="font-semibold bg-gray-50">
              <td colSpan={6} className="py-3 px-3 text-right">Grand Total (₹)</td>
              <td colSpan={2} className="py-3 px-3 text-center">
                {selectedApproval?.details?.changedProducts?.reduce(
                  (sum, product) => sum + (Number(product.total) || 0),
                  0
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Action Buttons */}
      {status === "Pending" && (
        <div className="flex justify-center space-x-4 mt-4">
          <button
            onClick={handleReject}
            disabled={isRejecting || isApproving}
            className={`w-[200px] px-6 py-2 text-[#FFFFFF] font-medium rounded-md focus:outline-none focus:ring-2 ${isRejecting || isApproving
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-[#777777] hover:bg-[#666666]"
              }`}
          >
            {isRejecting ? "Processing..." : "Reject"}
          </button>

          <button
            onClick={handleApprove}
            disabled={isApproving || isRejecting}
            className={`w-[200px] px-6 py-2 text-[#FFFFFF] font-medium rounded-md focus:outline-none focus:ring-2 ${isApproving || isRejecting
                ? "bg-[#1177FF] cursor-not-allowed"
                : "bg-[#1177FF] hover:bg-[#0066CC]"
              }`}
          >
            {isApproving ? "Processing..." : "Approve"}
          </button>
        </div>
      )}



    </div>
  );
};

export default LineItemApproval;