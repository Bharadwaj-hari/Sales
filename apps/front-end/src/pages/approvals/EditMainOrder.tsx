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

const EditMainOrder: React.FC<LineItemApprovalProps> = ({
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
  const [masterTotalValue, setMasterTotalValue] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejected, setRejected] = useState(false);
  const[paymentTerm,setPaymemtTerm] =useState('');
  const [billedTo,setBilledTo]= useState('');
  const [totalOrder,setTotalOrder] = useState('');

  const [incoterm, setIncoterm]= useState('');
  const [shipFrom, setShipFrom] = useState('');
  const [shipto,setShipto] = useState('');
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
        relationId: selectedApproval.opportunityId,
      });
      fetchActivities(selectedApproval.opportunityId);
    } catch (err) {
      console.error("Failed to add activity comment:", err);
    }
  };

 
 const handleApprove = async () => {
  // Prepare the complete payload with all delivery and payment data
  const payload = {
    // Delivery details
    incoterm: selectedApproval?.details?.deliveryChanges?.incoterm || incoterm,
    shipTo: selectedApproval?.details?.deliveryChanges?.shipTo || shipto,
    shipFrom: selectedApproval?.details?.ship_from || shipFrom,
    
    // Payment details
    paymentTerm: selectedApproval?.details?.editedOrder?.payment?.term || paymentTerm,
    billedTo: selectedApproval?.details?.editedOrder?.payment?.billedTo || billedTo,
    totalOrder: selectedApproval?.details?.editedOrder?.payment?.totalAmount || totalOrder,
    
    // Product details
    materialCode: selectedApproval?.details?.material_code || materialCode,
    materialDescription: selectedApproval?.details?.materialDescription || materialDescription,
    wattPeak: selectedApproval?.details?.wattPeak || wattPeak,
    pricePerWP: selectedApproval?.details?.pricePerWP || pricePerWP,
    lineItemTotalValue: selectedApproval?.details?.lineItemTotalValue || lineItemTotalValue,
    
    // Quantity details
    oldQuantity: selectedApproval?.details?.subOrder?.products[0]?.oldQuantity || oldQuantity,
    newQuantity: selectedApproval?.details?.subOrder?.products[0]?.quantity || newQuantity,
    masterOrderQuantity: selectedApproval?.details?.quantity || masterOrderQuantity,
    
    // Order details
    customer: selectedApproval?.customer || customer,
    orderDate: selectedApproval?.details?.orderDate || orderDate,
    totalValue: selectedApproval?.orderAmount || totalValue,
    masterTotalValue: selectedApproval?.details?.total_price || masterTotalValue,
    crdd: selectedApproval?.details?.requested_delivery_date || crdd,
    salesPerson: selectedApproval?.details?.opportunity_owner || salesPerson,
    opportunityId: selectedApproval?.opportunityId || opportunityId,
    
    // Additional details from approval
    orderId: selectedApproval?.orderId,
    orderSplitId: selectedApproval?.orderSplitId,
    requestType: selectedApproval?.requestType
  };

  await updateStatus(Number(approvalId), "APPROVED", payload, selectedApproval.orderId);

  await addActivityComment(
    "Main Order Edit Approved",
    `Main Order Edit Approval ${approvalId} approved for sales order ${selectedApproval.orderId}`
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

        setStatus("Rejected");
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
      console.log('selectedApproval.details', selectedApproval.details);
      console.log("opportunity_owner:", selectedApproval.details.editedOrder.payment.term);


      setCustomer(selectedApproval.customer || '');
      setOrderDate(formatDate((selectedApproval.details.orderDate || '')));
      setMasterTotalValue(selectedApproval.details.total_price || '');
      setTotalValue(selectedApproval.orderAmount || '');
      setMasterOrderQuantity(selectedApproval.details.quantity || '')
      setExpectedDeliveryDate(selectedApproval.requestedDate);
      setOpportunityId(selectedApproval.opportunityId || '');
      setSalesPerson(selectedApproval.details.opportunity_owner || '');
      setMaterialCode(selectedApproval.details.material_code);
      setShipFrom(selectedApproval.details.ship_from);
       setShipto(selectedApproval.details.shipTo);
      setIncoterm(selectedApproval.details.incoterms);
      setOldQuantity(selectedApproval?.details?.subOrder?.products[0]?.oldQuantity || '');
      setNewQuantity(selectedApproval?.details?.subOrder?.products[0]?.quantity || '');
      setPaymemtTerm(selectedApproval.details.editedOrder.payment.term || '');
       setBilledTo(selectedApproval.details.editedOrder.payment.billedTo || '');
       setTotalOrder(selectedApproval.details.editedOrder.payment.totalAmount || '')

      setCrdd(formatDate(selectedApproval.details.requested_delivery_date || ''));
      setStatus(selectedApproval?.status);

      const products = selectedApproval?.details?.editedOrder?.order?.products || [];
      if (products.length > 0) {
        const product = products[0]; // <-- first product (or loop for all)
        setMaterialDescription(product.materialDescription || "");
        setWattPeak(product.wattPeak || "");
        setOldQuantity(product.oldQuantity || ""); // might be undefined
        setNewQuantity(product.quantity || "");
        setPricePerWP(product.pricePerWp || "");
        setlineItemTotalValue(product.totalValue || "");
      }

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

        <h1 className="text-[19px] font-bold text-[#202020]">Main Order details</h1>
      </div>

      {/* Main Content */}
      <div className="bg-white p-6 box-lg shadow-md">

        <div className="flex items-center justify-between mb-3 pb-2">
          <h2 className="text-[16px] font-semibold text-[#0080F7]">
            Master order detail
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
            <p className="text-sm text-gray-600">{masterTotalValue}</p>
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
        {/* Order Details Heading with Status */}


        {/* Separator */}
        <hr
          className="my-5 border-0"
          style={{
            borderTop: "1px dotted #D0D3D9",
            borderImage:
              "repeating-linear-gradient(to right, #D0D3D9 0, #D0D3D9 16px, transparent 16px, transparent 32px) 1",
          }}
        />

        <div className="flex items-center justify-between mb-3 pb-2">
          <h2 className="text-[16px] font-semibold text-[#0080F7]">
            Product details
          </h2>


        </div>

        <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
          <div className="pl-0 pr-6">
            {/**
            *  <p className="text-sm text-gray-600">Request ID</p>
            <p className="text-sm text-gray-600">{approvalId}</p>
            */}
            <p className="text-sm text-gray-600">Material Code</p>
            <p className="text-sm text-gray-600">{materialCode}</p>

          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Material Description</p>
            <p className="text-sm text-gray-600">{materialDescription}</p>
          </div>

          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Watt Peak</p>
            <p className="text-sm text-gray-600">{wattPeak}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Total Value</p>
            <p className="text-sm text-gray-600">{lineItemTotalValue}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Quantity</p>
            <p className="text-sm text-gray-600">{masterOrderQuantity}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Price Per wp</p>
            <p className="text-sm text-gray-600">{pricePerWP}</p>
          </div>
        </div>

      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
      
        <h1 className="text-[16px] font-semibold text-[#0080F7]">Delivery Details</h1>

        
            <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
          <div className="pl-0 pr-6">
            {/**
            *  <p className="text-sm text-gray-600">Request ID</p>
            <p className="text-sm text-gray-600">{approvalId}</p>
            */}
            <p className="text-sm text-gray-600">Inco Term</p>
            <p className="text-sm text-gray-600">{incoterm}</p>

          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Ship From</p>
            <p className="text-sm text-gray-600">{shipFrom}</p>
          </div>

          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Ship To</p>
            <p className="text-sm text-gray-600">{shipto}</p>
          </div>
        </div>

           <hr
          className="my-5 border-0"
          style={{
            borderTop: "1px dotted #D0D3D9",
            borderImage:
              "repeating-linear-gradient(to right, #D0D3D9 0, #D0D3D9 16px, transparent 16px, transparent 32px) 1",
          }}
        />

             <div className="flex items-center justify-between mb-3 pb-2">
          <h2 className="text-[16px] font-semibold text-[#0080F7]">Payment details</h2>
          </div>

            <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
          <div className="pl-0 pr-6">
            {/**
            *  <p className="text-sm text-gray-600">Request ID</p>
            <p className="text-sm text-gray-600">{approvalId}</p>
            */}
            <p className="text-sm text-gray-600">Paymemt Term</p>
            <p className="text-sm text-gray-600">{paymentTerm}</p>

          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Billed To</p>
            <p className="text-sm text-gray-600">{billedTo}</p>
          </div>

          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Total Order Amount</p>
            <p className="text-sm text-gray-600">{totalOrder}</p>
          </div>
        </div>

        <div>
        </div>
      </div>


      <div className="flex justify-center space-x-4 mt-6">
        <button
          onClick={handleReject}
          className="w-[200px] px-6 py-2 bg-[#777777] text-[#FFFFFF] font-medium rounded-md hover:bg-[#666666] focus:outline-none focus:ring-2"
        >
          Reject
        </button>
        <button
          onClick={handleApprove}
          className="w-[200px] px-6 py-2 bg-[#1177FF] text-[#FFFFFF] font-medium rounded-md hover:bg-[#0066CC] focus:outline-none focus:ring-2"
        >
          Approve
        </button>
      </div>
    </div>
  );
};

export default EditMainOrder;