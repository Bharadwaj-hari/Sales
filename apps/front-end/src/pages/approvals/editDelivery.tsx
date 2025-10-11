// LineItemApproval.tsx
import React, { useState, useEffect } from 'react';
import { useParams } from "react-router-dom";
import { useApprovalStore } from "../../store/approval.store";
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

const EditDeliveryItems: React.FC<LineItemApprovalProps> = ({
  orderId = "ORD-502",
  requestedBy = "Mukesh M",
  quantity = "50",
  customerName = "Green Energy Pvt Ltd",
  productCode = "97756989",
  productName = "Hypersol",
  lcNumber = "",
  lcAmount = "₹33,79,419",
  lcDate = "01/07/2025",
  lcExpiryDate = "30/07/2025",
}) => {
  const { activities, fetchActivities, addActivity } = useActivityStore();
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
  const [newQuantity, setNewQuantity] = useState('');
  const [pricePerWP, setPricePerWP] = useState('');
  const [lineItemTotalValue, setlineItemTotalValue] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejected, setRejected] = useState(false);
  const user = useAuthStore((state) => state.user);
  const [crdd, setCrdd] = useState('');
  console.log('approvalId', approvalId);

  const { selectedApproval, fetchApprovalById, updateStatus, loading } = useApprovalStore();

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

  const handleApprove = async () => {
    let req = { incoterm: null, shipTo: null };
    if (selectedApproval?.details?.deliveryChanges?.incoterm) {
      req.incoterm = selectedApproval?.details?.deliveryChanges?.incoterm
    }

    if (selectedApproval?.details?.deliveryChanges?.shipTo) {
      req.shipTo = selectedApproval?.details?.deliveryChanges?.shipTo;
    }
    await updateStatus(Number(approvalId), "APPROVED", req, selectedApproval.orderId);

    await addActivityComment(
      "Delivery Edit Approved",
      `Delivery Edit Approval ${approvalId} approved for sales order ${selectedApproval.orderId}`
    );

    setStatus("APPROVED");
  };

  const handleReject = async () => {
    setIsRejecting(true);

    try {
      if (approvalId && selectedApproval) {
        await updateStatus(Number(approvalId), "REJECTED");

        // ✅ Add activity log for line item rejection
        await addActivityComment(
          "Delivery Edit Rejected",
          `Delivery Edit Approval ${approvalId} rejected for sales order ${selectedApproval.orderId}`
        );

        setStatus("REJECTED");
        setRejected(true);
      }
    } catch (err) {
      console.error("Price Change rejection failed:", err);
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
    const d = new Date(dateString);
    return d.toLocaleDateString("en-GB"); // gives DD/MM/YYYY
  }

  useEffect(() => {
    console.log("selectedApproval changed:", selectedApproval);
    if (selectedApproval) {
      console.log("Selected approval data:", selectedApproval); // <-- log the full object
      console.log('selectedApproval?.paymentDownloadUrl', selectedApproval?.paymentDownloadUrl);
      console.log('selectedApproval.details.orderId', selectedApproval.orderId);
      setSonumber(selectedApproval.orderId || '');
      setCustomer(selectedApproval.customer || '');
      setOrderDate(formatDate((selectedApproval.details.orderDate || '')));
      setTotalValue(selectedApproval.details.totalValue || '');
      setMasterOrderQuantity(selectedApproval.details.quantity || '')
      setExpectedDeliveryDate(selectedApproval.requestedDate);
      setOpportunityId(selectedApproval?.details.opportunityId || '');
      setSalesPerson(selectedApproval.salesPerson || '');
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

  // Check if approval is pending (show buttons only when pending)
  const isPending = status?.toLowerCase() === 'pending';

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

        <h1 className="text-[19px] font-bold text-[#202020]">Edit Order details</h1>
      </div>

      {/* Main Content */}
      <div className="bg-white p-6 box-lg shadow-md">
        {/* Order Details Heading with Status */}
        <div className="flex items-center justify-between mb-3 pb-2">
          <h2 className="text-[16px] font-semibold text-[#0080F7]">
            Sub order detail
          </h2>
          <span
            className={`text-sm font-medium px-3 py-1 rounded-full ${
              status?.toLowerCase() === "pending"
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
            <p className="text-sm text-gray-600">{totalValue}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Quantity</p>
            <p className="text-sm text-gray-600">{masterOrderQuantity}</p>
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
            <p className="text-sm text-gray-600">{totalValue}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Quantity</p>
            <p className="text-sm text-gray-600">{quantity}</p>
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
        <div>
        </div>
        <h1>Delivery Changes</h1>
        <div>
          {selectedApproval?.details?.deliveryChanges?.incoterm && (
            <div>
              <br></br>
              <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
                <div className="pl-0 pr-6">
                  <p className="text-sm text-gray-600">Incoterm</p>
                  <p className="text-sm text-gray-600">
                    {selectedApproval?.details?.deliveryChanges?.incoterm}
                  </p>
                </div>
              </div>
            </div>
          )}

          {selectedApproval?.details?.deliveryChanges?.shipTo && (
            <div>
              <br></br>
              <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
                <div className="pl-0 pr-6">
                  <p className="text-sm text-gray-600">Ship To</p>
                  <p className="text-sm text-gray-600">
                    {selectedApproval?.details?.deliveryChanges?.shipTo}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* {selectedApproval?.details?.deliveryChanges?.shipFrom && (
            <div>
              <br></br>
              <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
                <div className="pl-0 pr-6">
                  <p className="text-sm text-gray-600">ship From </p>
                  <p className="text-sm text-gray-600">
                    {selectedApproval?.details?.deliveryChanges?.shipFrom}
                  </p>
                </div>
              </div>
            </div>
          )} */}
        </div>
      </div>

      {/* Conditionally render Approve/Reject buttons only when status is Pending */}
      {isPending && (
        <div className="flex justify-center space-x-4 mt-6">
          <button
            onClick={handleReject}
            disabled={isRejecting}
            className={`w-[200px] px-6 py-2 font-medium rounded-md focus:outline-none focus:ring-2 ${
              isRejecting 
                ? 'bg-[#999999] text-[#CCCCCC] cursor-not-allowed' 
                : 'bg-[#777777] text-[#FFFFFF] hover:bg-[#666666]'
            }`}
          >
            {isRejecting ? 'Rejecting...' : 'Reject'}
          </button>
          <button
            onClick={handleApprove}
            className="w-[200px] px-6 py-2 bg-[#1177FF] text-[#FFFFFF] font-medium rounded-md hover:bg-[#0066CC] focus:outline-none focus:ring-2"
          >
            Approve
          </button>
        </div>
      )}

      {/* Show status message when not pending 
      {!isPending && (
        <div className="flex justify-center mt-6">
          <div className={`text-center p-4 rounded-md ${
            status?.toLowerCase() === 'approved' 
              ? 'bg-green-100 text-green-800' 
              : 'bg-red-100 text-red-800'
          }`}>
            <p className="font-medium">
              This delivery edit has been <strong>{status}</strong>
            </p>
            <p className="text-sm mt-1">
              {status?.toLowerCase() === 'approved' 
                ? 'The delivery changes have been approved and applied.' 
                : 'The delivery changes have been rejected.'}
            </p>
          </div>
        </div>
      )}*/}
    </div>
  );
};

export default EditDeliveryItems;