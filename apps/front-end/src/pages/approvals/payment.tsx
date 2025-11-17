import React, { useState, useEffect } from 'react';
import { useApprovalStore } from "../../store/approval.store";
import { useParams } from "react-router-dom";
import Document from "../../assets/Document.png";
import View from "../../assets/View.png";
import PDFViewerSidebar from '../../components/common/pdfFileView/pdfView';
import { useDocumentStore } from "../../store/document.store";
import { useActivityStore } from "../../store/activity.store";
import { useAuthStore } from "../../store/auth.store";
import Stepper from '../../components/common/Stepper/Stepper';
import PriceBreakupPopup, { PriceBreakupData } from '../PriceBreakupPopup';

interface PaymentApprovalProps {
  approvalId: string;
  orderId: string;
  customer: string;
  orderAmount: string;
  paymentRefNo: string;
  paymentDate: string;
  paymentMethod: string;
  lcNumber: string;
  lcAmount: string;
  bgNumber: string;
  bgAmount: string;
  validFrom: string;
  validTo: string;
}

// Format currency for display (for total values)
const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

// NEW: Format price per WP with exact decimals
const formatExactPrice = (price: number | string): string => {
  if (typeof price === 'string') {
    // Handle string prices like "12.0000"
    const num = parseFloat(price);
    return `₹${num.toFixed(2)}`; // Show exactly 2 decimal places
  }
  
  // Handle number prices like 24.5
  return `₹${price.toFixed(2)}`; // This will show 24.50 instead of rounding to 25
};

// NEW: Format number with exact decimals (without currency symbol)
const formatExactNumber = (value: number | string): string => {
  if (typeof value === 'string') {
    const num = parseFloat(value);
    return num.toFixed(2);
  }
  return value.toFixed(2);
};

const PaymentApproval: React.FC<PaymentApprovalProps> = () => {
  const { id: approvalId } = useParams<{ id: string }>();
  const { selectedApproval, fetchApprovalById, updateStatus } = useApprovalStore();
  const { signedUrl, fetchSignedUrl } = useDocumentStore();

  // Local states for form fields
  const [orderId, setOrderId] = useState('');
  const [customer, setCustomer] = useState('SunRise Energy');
  const [orderAmount, setOrderAmount] = useState('₹33,79,419');
  const [paymentRefNo, setPaymentRefNo] = useState('UTR-987123');
  const [paymentDate, setPaymentDate] = useState('08/05/2025');
  const [paymentMethod, setPaymentMethod] = useState('LC');
  const [lcNumber, setLcNumber] = useState('₹33,79,419');
  const [lcAmount, setLcAmount] = useState('₹33,79,419');
  const [bgNumber, setBgNumber] = useState('');
  const [bgAmount, setBgAmount] = useState('');
  const [validFrom, setValidFrom] = useState('15/11/2025');
  const [validTo, setValidTo] = useState('');
  const [orderDate, setOrderDate] = useState(' ');
  const [totalValue, setTotalValue] = useState('');
  const [quantity, setQuantity] = useState('');
  const [masterOrderTotalValue, setMasterOrderTotalValue] = useState('');
  const [masterOrderQuantity, setMasterOrderQuantity] = useState('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isPdfOpen, setIsPdfOpen] = useState(false);
  const [opportunityId, setOpportunityId] = useState('');
  const [CRDD, setCRDD] = useState('');
  const [lcCurrency, setLcCurrency] = useState('');
  const [salesPerson, setSalesPerson] = useState('');

  const { activities, fetchActivities, addActivity, loading } = useActivityStore();
  const user = useAuthStore((state) => state.user);

  const [comment, setComment] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);

  // ✅ Use derived status from selectedApproval instead of local state
  const status = selectedApproval?.status || 'Pending';

  // Get currentLineItems from approval details
  const currentLineItems = selectedApproval?.details?.subOrder?.currentLineItems || [];

  // Price Breakup Popup State
  const [showPriceBreakup, setShowPriceBreakup] = useState(false);
  const [selectedLineItem, setSelectedLineItem] = useState<any>(null);
  const [priceBreakups, setPriceBreakups] = useState<PriceBreakupData[]>([]);

  const formatDateToYYYYMMDD = (dateStr: string) => {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  };

  const formatLcAmount = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return Math.round(num).toString();
  };

  // Handle Price Breakup Button Click
  const handlePriceBreakupClick = (lineItem: any) => {
    setSelectedLineItem(lineItem);
    setShowPriceBreakup(true);
  };

  // Handle Price Breakup Save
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

  // Check if a line item has existing price breakup
  const getExistingPriceBreakup = (lineItem: any) => {
    return priceBreakups.find(pb => 
      pb.salesOrderNumber === orderId && 
      pb.productModule === lineItem.materialCode
    );
  };

  const handleApprove = async () => {
    setIsApproving(true);
    try {
      if (approvalId && selectedApproval?.orderId) {
        const lcData = {
          Lc_Number: lcNumber,
          Lc_Amount: formatLcAmount(lcAmount),
          Lc_currency: lcCurrency,
          Lc_expiry: formatDateToYYYYMMDD(validTo),
        };

        // ✅ Determine current status to know if this is R1 or R2
        const currentStatus = selectedApproval.status || 'Pending';
        const isFirstApproval = currentStatus === 'Pending';
        const isSecondApproval = currentStatus === 'Partial Approved' || currentStatus === 'PARTIAL_APPROVED';

        // ✅ Always send "APPROVED" to backend - backend will handle R1/R2 logic
        await updateStatus(Number(approvalId), "APPROVED", lcData, selectedApproval.orderId);

        // ✅ Refresh data to get updated status from backend
        await fetchApprovalById(Number(approvalId));

        // ✅ Add appropriate activity comment based on whether it's R1 or R2
        if (isFirstApproval) {
          await addActivityComment(
            "Payment Partially Approved",
            `PAYMENT Approval partially approved for Sub-order ${selectedApproval?.details?.subOrder?.id || selectedApproval.orderId}`
          );
        } else if (isSecondApproval) {
          await addActivityComment(
            "Payment Approved",
            `PAYMENT Approval fully approved for Sub-order ${selectedApproval?.details?.subOrder?.id || selectedApproval.orderId}`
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
          "Payment Rejected",
          `PAYMENT Approval rejected for split order ${selectedApproval?.details?.subOrder?.id || selectedApproval.orderId}`
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsRejecting(false);
    }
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

  // Determine which fields to show based on payment method
  const docType = selectedApproval?.details?.extractedData?.doc_type || paymentMethod;
  const isLC = docType === 'LC';
  const isBG = docType === 'BG';
  const isCash = docType === 'Cash';

  useEffect(() => {
    if (approvalId) {
      fetchApprovalById(Number(approvalId));
    }
  }, [approvalId]);

  function formatDate(dateString?: string) {
    if (!dateString) return "";
    const d = new Date(dateString);
    return d.toLocaleDateString("en-GB");
  }

  // Update local states when selectedApproval changes
  useEffect(() => {
    console.log("selectedApproval changed:", selectedApproval);
    if (selectedApproval) {
      console.log("Selected approval data:", selectedApproval);
      console.log('selectedApproval?.paymentDownloadUrl', selectedApproval?.paymentDownloadUrl);
      console.log('selectedApproval.details.orderId', selectedApproval.orderSplitId);

      // Update states for all fields - NO LOCAL STATUS STATE
      setComment(selectedApproval.comment || '');
      setOrderId(selectedApproval.orderId);
      setCustomer(selectedApproval.customer || '');
      setOrderAmount(selectedApproval.orderAmount || '');
      setPaymentRefNo(selectedApproval.paymentRefNo || '');
      setPaymentDate(formatDate(selectedApproval.details.extractedData?.dateOfIssue || ''));
      setPaymentMethod(docType || '');
      setLcNumber(selectedApproval.details.extractedData?.lcNumber);
      setLcAmount(selectedApproval.details.extractedData?.amount);
      setBgNumber(selectedApproval.bgNumber || '');
      setBgAmount(selectedApproval.bgAmount || '');
      setValidFrom(formatDate(selectedApproval.details.extractedData?.dateOfIssue || ''));
      setValidTo(formatDate(selectedApproval.details.extractedData?.latestShipmentDate || ''));
      setExpectedDeliveryDate(formatDate(selectedApproval.details.subOrder?.expectedDeliveryDate));
      setQuantity(selectedApproval?.details?.subOrder?.quantity || '');
      setMasterOrderQuantity(selectedApproval?.details?.masterOrder?.quantity || '');
      setOrderDate(selectedApproval?.details?.subOrder?.orderDate);
      setTotalValue(selectedApproval?.details?.subOrder?.totalValue || '');
      setMasterOrderTotalValue(selectedApproval?.details?.masterOrder?.totalValue || '');
      setOpportunityId(selectedApproval?.details?.masterOrder?.opportunityId || '');
      setCRDD(formatDate(selectedApproval?.details.masterOrder?.crdd));
      setLcCurrency(selectedApproval.details.extractedData?.mandatory?.currency.value || '');
      setSalesPerson(selectedApproval.salesPerson);
    }
  }, [selectedApproval]);

  const handleOpenPdf = async () => {
    if (selectedApproval?.paymentDownloadUrl) {
      await fetchSignedUrl(selectedApproval.paymentDownloadUrl);
      setIsPdfOpen(true);
    }
  };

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

  return (
    <div className="bg-[#EEEEEE] min-h-screen p-6">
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
        </button>
        <h1 className="text-[19px] font-bold text-[#202020]">Payment Approval</h1>
      </div>

      <div className="bg-white shadow-sm rounded-md p-4 mb-6">
        <Stepper
          currentStep={status === "Partial Approved" || status === "PARTIAL_APPROVED" ? 1 : (status === "Approved" || status === "APPROVED") ? 2 : 0}
          className="p-4"
          steps={[
            { title: "Approval 1" },
            { title: "Approval 2" },
          ]}
        />
      </div>

      {/* Main Content */}
      <div className="bg-white shadow-sm rounded-md p-4 mb-6">
        {/* Order Details Heading with Status */}
        <div className="flex items-center justify-between mb-3 pb-2">
          <h2 className="text-[16px] font-semibold text-[#0080F7]">
            Sub order detail
          </h2>
          <span
            className={`text-sm font-medium px-3 py-1 rounded-full ${status === "Pending"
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

        <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
          <div className="pl-0 pr-6">
            <p className="text-sm text-[#3D404A]-600">SO Number</p>
            <p className="text-sm text-gray-600">{orderId}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-[#3D404A]-600">Customer</p>
            <p className="text-sm text-gray-600">{customer}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-[#3D404A]-600">Order Date</p>
            <p className="text-sm text-gray-600">{orderDate}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-[#3D404A]-600">Total Value</p>
            <p className="text-sm text-gray-600">₹{totalValue}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-[#3D404A]-600">Quantity</p>
            <p className="text-sm text-gray-600">{quantity}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-[#3D404A]-600">Expected Delivery date</p>
            <p className="text-sm text-gray-600">{expectedDeliveryDate}</p>
          </div>
        </div>

        {/* Separator */}
        <hr
          className="my-5 border-0"
          style={{
            borderTop: "1px dotted #D0D3D9",
            borderImage: "repeating-linear-gradient(to right, #D0D3D9 0, #D0D3D9 16px, transparent 16px, transparent 32px) 1",
          }}
        />

        <h2 className="text-[16px] font-semibold text-[#7D7D7D]">
          Master order detail
        </h2>

        <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
          <div className="pl-0 pr-6">
            <p className="text-sm text-[#3D404A]-600">Opportunity ID</p>
            <p className="text-sm text-gray-600">{opportunityId}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-[#3D404A]-600">Customer</p>
            <p className="text-sm text-gray-600">{customer}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-[#3D404A]-600">Sales Person</p>
            <p className="text-sm text-gray-600">{salesPerson}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-[#3D404A]-600">Total Value</p>
            <p className="text-sm text-gray-600">₹{masterOrderTotalValue}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-[#3D404A]-600">Quantity</p>
            <p className="text-sm text-gray-600">{masterOrderQuantity}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-[#3D404A]-600">CRDD</p>
            <p className="text-sm text-gray-600">{CRDD}</p>
          </div>
        </div>
      </div>

      <div className="bg-white shadow-sm rounded-md p-4 mb-6">
        <h2 className="text-[16px] font-semibold text-[#0080F7] pb-2">
          Payment Information
        </h2>

        <div className="flex flex-col gap-1 m-4">
          {/* Row 1 - Payment details */}
          <div className="flex divide-x divide-gray-300 rounded-md mb-2 ml-1">
            <div className="pl-4 pr-6">
              <p className="text-sm text-[#3D404A]-600">Payment Method</p>
              <p className="text-sm text-gray-600 bg-[#E3E3E3] text-center">{paymentMethod}</p>
            </div>
            <div className="pl-4 pr-6">
              <p className="text-sm text-[#3D404A]-600">Payment Date</p>
              <p className="text-sm text-gray-600">{paymentDate}</p>
            </div>
            <div className="pl-4 pr-6">
              <p className="text-sm text-[#3D404A]-600">Payment Documents</p>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <img src={Document} alt="Document" className="w-4 h-4" />
                <span>Payment Receipt</span>
                <img src={View} alt="View" className="w-4 h-4 cursor-pointer" onClick={handleOpenPdf} />
              </div>
            </div>

            {isPdfOpen && signedUrl && (
              <PDFViewerSidebar fileUrl={signedUrl} onClose={() => setIsPdfOpen(false)} />
            )}

            {/* LC-specific fields */}
            {isLC && (
              <>
                <div className="pl-4 pr-6">
                  <p className="text-sm text-[#3D404A]-600">LC Number</p>
                  <p className="text-sm text-gray-500">{lcNumber}</p>
                </div>
                <div className="pl-2 pr-6">
                  <p className="text-sm text-[#3D404A]-600">LC Amount</p>
                  <p className="text-sm font-semibold text-[#3D404A] bg-[#E3F3E6] rounded-full px-3 py-1 inline-block">
                    ₹{lcAmount}
                  </p>

                </div>
              </>
            )}

            {/* BG-specific fields */}
            {isBG && (
              <>
                <div className="pl-4 pr-6">
                  <p className="text-sm text-[#3D404A]-600">BG Number</p>
                  <p className="text-sm text-gray-600">{bgNumber}</p>
                </div>
                <div className="pl-4 pr-6">
                  <p className="text-sm text-[#3D404A]-600">BG Amount</p>
                  <p className="text-sm text-gray-600">{bgAmount}</p>
                </div>
              </>
            )}

            {/* Cash-specific field */}
            {isCash && (
              <div className="pl-4 pr-6">
                <p className="text-sm text-[#3D404A]-600">Payment Amount</p>
                <p className="text-sm text-gray-600">{orderAmount}</p>
              </div>
            )}

            {/* Validity fields for LC and BG */}
            {(isLC || isBG) && (
              <>
                <div className="pl-4 pr-6">
                  <p className="text-sm text-[#3D404A]-600">Valid To</p>
                  <p className="text-sm text-gray-600">{validTo}</p>
                </div>
                <div className="pl-4 pr-6">
                  <p className="text-sm text-[#3D404A]-600">Valid From</p>
                  <p className="text-sm text-gray-600">{validFrom}</p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* NEW: Current Line Items Table */}
        {currentLineItems.length > 0 && (
          <div className="mt-6">
            <h3 className="text-[16px] font-semibold text-[#0080F7] mb-4">
              Current Line Items
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300 min-w-[800px]">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-700">
                      Sales Order Item
                    </th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-700">
                      Material Code
                    </th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-700">
                      Material Description
                    </th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-700">
                      Watt Peak
                    </th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-700">
                      Quantity
                    </th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-700">
                      Price Per Wp
                    </th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-700">
                      Total Value
                    </th>
                    <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-700">
                      Actions
                    </th>
                  </tr>
                </thead>
              
              
<tbody>
  {currentLineItems.map((item, index) => {
    const existingBreakup = getExistingPriceBreakup(item);
    
    return (
      <tr key={index} className="hover:bg-gray-50">
        <td className="border border-gray-300 px-4 py-2 text-sm">
          {item.salesOrderItem || 'N/A'}
        </td>
        <td className="border border-gray-300 px-4 py-2 text-sm">
          {item.materialCode}
        </td>
        <td className="border border-gray-300 px-4 py-2 text-sm">
          {item.materialDescription || 'N/A'}
        </td>
        <td className="border border-gray-300 px-4 py-2 text-sm">
          {item.wattPeak || 'N/A'}
        </td>
        <td className="border border-gray-300 px-4 py-2 text-sm text-right">
          {item.quantity}
        </td>
        <td className="border border-gray-300 px-4 py-2 text-sm text-right">
          {item.pricePerWp !== null && item.pricePerWp !== undefined 
            ? formatExactPrice(item.pricePerWp) // Use exact price formatting
            : 'N/A'
          }
        </td>
        <td className="border border-gray-300 px-4 py-2 text-sm text-right font-medium">
          {formatCurrency(item.totalValue)}
        </td>
        <td className="border border-gray-300 px-4 py-2 text-sm text-center">
          <button
            onClick={() => handlePriceBreakupClick(item)}
            className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 flex items-center gap-1 mx-auto"
          >
            {existingBreakup ? 'View/Edit' : 'Add'}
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
                {/* Optional: Add a summary row */}
                <tfoot>
                  <tr className="bg-gray-100">
                    <td colSpan={6} className="border border-gray-300 px-4 py-2 text-sm font-medium text-right">
                      Total:
                    </td>
                    <td className="border border-gray-300 px-4 py-2 text-sm font-medium text-right">
                      {formatCurrency(currentLineItems.reduce((sum, item) => sum + (item.totalValue || 0), 0))}
                    </td>
                    <td className="border border-gray-300 px-4 py-2 text-sm"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Comment Section */}
        <h2 className="text-lg font-semibold text-[#3D404A]-600 mb-3 pb-2 mt-6">
          Comment
        </h2>
        <textarea
          className="w-full p-3 color [#FCFCFC] border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          rows={3}
          placeholder=" "
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        ></textarea>

        {/* Action Buttons */}
        {/* ✅ UPDATED: Hide buttons when status is Approved, REJECTED, or Declined */}
        {!shouldHideButtons && (
          <div className="flex justify-center space-x-4 mt-4">
            <button
              onClick={handleReject}
              disabled={isRejectDisabled}
              className={`w-[200px] px-6 py-2 text-[#FFFFFF] font-medium rounded-md focus:outline-none focus:ring-2 ${isRejectDisabled
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-[#777777] hover:bg-[#666666]"
                }`}
            >
              {isRejecting ? "Processing..." : "Reject"}
            </button>

            <button
              onClick={handleApprove}
              disabled={isApproveDisabled}
              className={`w-[200px] px-6 py-2 text-[#FFFFFF] font-medium rounded-md focus:outline-none focus:ring-2 ${isApproveDisabled
                  ? "bg-[#1177FF] cursor-not-allowed"
                  : "bg-[#1177FF] hover:bg-[#0066CC]"
                }`}
            >
              {getApproveButtonText()}
            </button>
          </div>
        )}
      </div>

    {selectedLineItem && (
  <PriceBreakupPopup
    isOpen={showPriceBreakup}
    onClose={() => setShowPriceBreakup(false)}
    onSave={handleSavePriceBreakup}
    salesOrderNumber={orderId}
    customerName={customer}
    productModule={selectedLineItem.materialCode}
    pricePerWp={selectedLineItem.pricePerWp} // Pass the price per WP from payment approval
    confirmedSellingPrice={selectedLineItem.totalValue}
    existingData={getExistingPriceBreakup(selectedLineItem)}
  />
)}
    </div>
  );
};

export default PaymentApproval;