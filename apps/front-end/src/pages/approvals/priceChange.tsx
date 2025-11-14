// LineItemApproval.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from "react-router-dom";
import { useApprovalStore } from "../../store/approval.store";
import { useActivityStore } from "../../store/activity.store";
import { useAuthStore } from "../../store/auth.store";
import PriceBreakupPopup, { PriceBreakupData } from '../PriceBreakupPopup';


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

const PriceChangeApproval: React.FC<LineItemApprovalProps> = ({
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
  const [status, setStatus] = useState('Pending');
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
  const [quantity, setQuantity] = useState('');
  const [crdd, setCrdd] = useState('');
  console.log('approvalId', approvalId);
  const user = useAuthStore((state) => state.user);
  const { activities, fetchActivities, addActivity } = useActivityStore();

  const { selectedApproval, fetchApprovalById, updateStatus, loading } = useApprovalStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [approved, setApproved] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [masterOrderTotalvalue, setMasterOrderTotalvalue] = useState('');
  const [showPriceBreakup, setShowPriceBreakup] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [priceBreakups, setPriceBreakups] = useState<PriceBreakupData[]>([]);

    const handlePriceBreakupClick = (product: any) => {
    setSelectedProduct(product);
    setShowPriceBreakup(true);
  };

  // Function to save Price Breakup data
  const handleSavePriceBreakup = async (data: PriceBreakupData) => {
    try {
      // Here you would typically save to your backend
      console.log('Saving price breakup:', data);
      
      // For now, we'll just update local state
      const existingIndex = priceBreakups.findIndex(pb => 
        pb.salesOrderNumber === data.salesOrderNumber && 
        pb.productModule === data.productModule
      );

      if (existingIndex >= 0) {
        // Update existing
        const updated = [...priceBreakups];
        updated[existingIndex] = data;
        setPriceBreakups(updated);
      } else {
        // Add new
        setPriceBreakups(prev => [...prev, data]);
      }

      // You can also add an activity comment
      await addActivityComment(
        "Price Breakup Updated",
        `Price breakup updated for product ${data.productModule} in order ${data.salesOrderNumber}`
      );

      // Show success message
      alert('Price breakup saved successfully!');
    } catch (error) {
      console.error('Error saving price breakup:', error);
      alert('Failed to save price breakup');
    }
  };

  // Function to check if a product has existing price breakup
  const getExistingPriceBreakup = (product: any) => {
    return priceBreakups.find(pb => 
      pb.salesOrderNumber === soNumber && 
      pb.productModule === product.materialCode
    );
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
  console.log('pricechange approval', selectedApproval);

  const handleApprove = async () => {
    setIsApproving(true);

    if (!selectedApproval) return;


    const salesOrder = selectedApproval.orderId;
    const plant = selectedApproval?.details?.delivery?.shipFrom || "1001";


    // Loop over changed products and build payloads
    const payloads = selectedApproval.details.changedProducts.map((p, index) => {
      const salesOrderItem = p.salesOrderItem;
      console.log('salesOrderItem', salesOrderItem);
      return {
        SalesOrder: salesOrder,
        SalesOrderItem: salesOrderItem,
        Material: p.materialCode,
        RequestedQuantity: String(p.newQuantity || 0),
        RequestedQuantityUnit: "EA",
        ProductionPlant: plant,
      };
    });

    console.log("Price Change Approval Payloads:", payloads);

    try {
      // Send all payloads one by one
      for (const payload of payloads) {
        await updateStatus(
          Number(approvalId), // requestId
          "APPROVED",
          payload,
          selectedApproval.orderId
        );
      }

      // ✅ Add activity log for line item approval
      await addActivityComment(
        "Price Change Approved",
        `PRICE CHANGE Approval approved for  SubOrder ${selectedApproval.orderId}`
      );

      setStatus("Approved");
      setApproved(true);
    } catch (err) {
      console.error("Approval update failed:", err);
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
          "Price Change Rejected",
          `PRICE CHANGE  Approval rejected for SubOrder ${selectedApproval.orderId}`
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
      console.log('selectedApproval.details.orderId', selectedApproval.orderId);
      setSonumber(selectedApproval.orderId || '');
      setCustomer(selectedApproval.customer || '');
      setOrderDate((selectedApproval.details.orderDate || ''));
      setQuantity(selectedApproval?.details.totalquantity || '');
      setTotalValue(selectedApproval.details.totalValue || '');
      setMasterOrderQuantity(selectedApproval.details.masterOrderQuantity || '');
      setMasterOrderTotalvalue(selectedApproval.details.masterOrderTotalvalue || '')
      setExpectedDeliveryDate(formatDate(selectedApproval?.details?.crdd || ''));
      setOpportunityId(selectedApproval?.details.opportunityId || '');
      setSalesPerson(selectedApproval.salesPerson || '');
      setMaterialCode(selectedApproval?.details?.subOrder?.products[0]?.code || '');
      setMaterialDescription(selectedApproval?.details?.subOrder?.products[0]?.name || '');
      setWattPeak(selectedApproval?.details?.subOrder?.products[0]?.wattPeak || '');
      setOldQuantity(selectedApproval?.details?.subOrder?.products[0]?.oldQuantity || '');
      setNewQuantity(selectedApproval?.details?.subOrder?.products[0]?.quantity || '');
      setPricePerWP(selectedApproval?.details?.subOrder?.products[0]?.pricePerWp || '');
      setlineItemTotalValue(selectedApproval?.details?.subOrder?.products[0]?.totalValue || '');
      setCrdd(formatDate(selectedApproval?.details?.masterCrdd || ''));
      console.log('crdd', selectedApproval?.details?.masterCrdd);
      setStatus(selectedApproval?.status);

    }
  }, [selectedApproval]);

  const grandTotals = useMemo(() => {
    if (!selectedApproval?.details?.changedProducts) {
      return { oldTotal: 0, newTotal: 0, difference: 0 };
    }

    const oldTotal = selectedApproval.details.changedProducts.reduce(
      (sum, product) => sum + (product.oldTotal || 0),
      0
    );

    const newTotal = selectedApproval.details.changedProducts.reduce(
      (sum, product) => sum + (product.newTotal || 0),
      0
    );

    const difference = newTotal - oldTotal;

    return { oldTotal, newTotal, difference };
  }, [selectedApproval?.details?.changedProducts]);

  // Format currency function
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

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

        <h1 className="text-[19px] font-bold text-[#202020]">Price Change Approval</h1>
      </div>

      {/* Main Content */}
      <div className="bg-white p-6 box-lg shadow-md">
        {/* Order Details Heading with Status */}
        <div className="flex items-center justify-between mb-3 pb-2">
          <h2 className="text-[16px] font-semibold text-[#0080F7]">
            Sub order detail
          </h2>
          <span
            className={`text-sm font-medium px-3 py-1 rounded-full ${status === "Pending"
                ? "text-[#1D4AB8] bg-[#D4E4FE]"
                : status === "Approved"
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
              <th className="px-4 py-2 text-sm text-gray-600 text-center">Quantity</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">Old Price</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">New Price</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">Old Total (₹)</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">New Total (₹)</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">Difference</th>
              <th className="px-4 py-2 text-sm text-gray-600 text-center">Reason for change</th>
               <th className="px-4 py-2 text-sm text-gray-600 text-center">Price Breakup</th>
            </tr>
          </thead>

           <tbody className="divide-y divide-gray-200">
            {selectedApproval?.details?.changedProducts?.map((product, index) => {
              const existingBreakup = getExistingPriceBreakup(product);
              
              return (
                <tr key={index}>
                  <td className="py-2 px-3 text-center">{product.materialCode}</td>
                  <td className="py-2 px-3 text-center">{product.materialDescription}</td>
                  <td className="py-2 px-3 text-center">{product.newQuantity}</td>
                  <td className="py-2 px-3 text-center">₹{product.oldPricePerWp}</td>
                  <td className="py-2 px-3 text-center">₹{product.pricePerWp}</td>
                  <td className="py-2 px-3 text-center">₹{product.oldTotal}</td>
                  <td className="py-2 px-3 text-center">₹{product.newTotal}</td>
                  <td className="py-2 px-3 text-center font-semibold">
                    ₹{Math.abs((product.newTotal) - (product.oldTotal))}
                  </td>
                  <td className="py-2 px-3 text-center">{product.reason || "—"}</td>
                  <td className="py-2 px-3 text-center">
                    <button
                      onClick={() => handlePriceBreakupClick(product)}
                      className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 flex items-center gap-1"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01m12 .01a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {existingBreakup ? 'View/Edit' : 'Create'}
                    </button>
                    {existingBreakup && (
                      <div className="text-xs text-green-600 mt-1">
                        ✓ Saved
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>

          <tfoot>
            <tr className=" border-t-2 border-gray-300 font-semibold">
              {/* Show 'Grand Total' only under Material Code column */}
              <td className="py-3 px-3 text-center text-gray-700 text-sm font-bold">
                Grand Total (₹)
              </td>
              <td></td>
              <td></td>
              <td></td>
              <td></td>
              <td className="py-3 px-3 text-center text-gray-700 text-sm font-bold">
                {formatCurrency(grandTotals.oldTotal)}
              </td>
              <td className="py-3 px-3 text-center text-gray-700 text-sm font-bold">
                {formatCurrency(grandTotals.newTotal)}
              </td>
              <td className="py-3 px-3 text-center text-sm font-bold text-black">
                {formatCurrency(Math.abs(grandTotals.difference))}
              </td>
            </tr>
          </tfoot>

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

       {selectedProduct && (
        <PriceBreakupPopup
          isOpen={showPriceBreakup}
          onClose={() => setShowPriceBreakup(false)}
          onSave={handleSavePriceBreakup}
          salesOrderNumber={soNumber}
          customerName={customer}
          productModule={selectedProduct.materialCode}
          confirmedSellingPrice={selectedProduct.pricePerWp * selectedProduct.newQuantity}
          existingData={getExistingPriceBreakup(selectedProduct)}
        />
      )}

    </div>
  );
};

export default PriceChangeApproval;