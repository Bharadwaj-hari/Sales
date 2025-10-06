import React, { useState,useEffect } from 'react';
import { useApprovalStore } from "../../store/approval.store";
import { useParams } from "react-router-dom";
import Document from "../../assets/Document.png";
import View from "../../assets/View.png";
import PDFViewerSidebar from '../../components/common/pdfFileView/pdfView';
import { useDocumentStore } from "../../store/document.store";
import { useActivityStore } from "../../store/activity.store";
import { useAuthStore } from "../../store/auth.store";
import Stepper from '../../components/common/Stepper/Stepper';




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

const PaymentApproval: React.FC<PaymentApprovalProps> = ({
//  approvalId = "00016509",
}) => {
 const { id: approvalId } = useParams<{ id: string }>();
const { selectedApproval, fetchApprovalById,updateStatus } = useApprovalStore();
  const { signedUrl, fetchSignedUrl } = useDocumentStore();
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
const [validTo, setValidTo] = useState('09/07/2025');
const [orderDate,setOrderDate] = useState(' ');
const [totalValue,setTotalValue]= useState('');
const [quantity,setQuantity]= useState('');
const [masterOrderTotalValue,setMasterOrderTotalValue] = useState('');
const [masterOrderQuantity,setMasterOrderQuantity] = useState('');
const [expectedDeliveryDate,setExpectedDeliveryDate]=useState('');
const [pdfUrl, setPdfUrl] = useState<string | null>(null);
const [isPdfOpen, setIsPdfOpen] = useState(false);
const [opportunityId,setOpportunityId] = useState('');
const [CRDD,setCRDD]= useState('');
const [lcCurrency,setLcCurrency] =useState('');
const [salesPerson,setSalesPerson] = useState('');
 const { activities, fetchActivities, addActivity, loading } = useActivityStore();
 const user = useAuthStore((state) => state.user);


  const [status, setStatus] = useState('');
  const [comment, setComment] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
const [isRejecting, setIsRejecting] = useState(false);
const [approved, setApproved] = useState(false);
const [rejected, setRejected] = useState(false);

  const formatDateToYYYYMMDD = (dateStr: string) => {
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

const formatLcAmount = (amount: string | number) => {
  // Convert string to number, remove decimals, then back to string
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return Math.round(num).toString(); // round to nearest integer
};



const handleApprove = async () => {
  setIsApproving(true);
  try {
    if (approvalId && orderId) {
      const lcData = {
        Lc_Number: lcNumber,
        Lc_Amount: formatLcAmount(lcAmount),
        Lc_currency: lcCurrency,
        Lc_expiry: formatDateToYYYYMMDD(validTo),
      };
      await updateStatus(Number(approvalId), status==="PARTIAL_APPROVED"?"APPROVED":"PARTIAL_APPROVED", lcData, orderId);
      await addActivityComment(
        "Payment Approved",
        `Approval ${approvalId} approved for split order ${selectedApproval?.details?.subOrder?.id || orderId}`
      );

      setStatus(status==="PARTIAL_APPROVED"?"APPROVED":"PARTIAL_APPROVED");
      setApproved(true);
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
    if (approvalId && orderId) {
      await updateStatus(Number(approvalId), "REJECTED");

      await addActivityComment(
        "Payment Rejected",
        `Approval ${approvalId} rejected for split order ${selectedApproval?.details?.subOrder?.id || orderId}`
      );

      setStatus("Rejected");
      setRejected(true);
    }
  } catch (err) {
    console.error(err);
  } finally {
    setIsRejecting(false);
  }
};

console.log('selectedApproval',selectedApproval);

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
  // Determine which fields to show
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
  return d.toLocaleDateString("en-GB"); // gives DD/MM/YYYY
}

// Update local states when selectedApproval changes
useEffect(() => {
   console.log("selectedApproval changed:", selectedApproval);
  if (selectedApproval) {
    console.log("Selected approval data:", selectedApproval); // <-- log the full object
    console.log('selectedApproval?.paymentDownloadUrl',selectedApproval?.paymentDownloadUrl);
    console.log('selectedApproval.details.orderId',selectedApproval.orderSplitId);

    // Update states for all fields
    setStatus(selectedApproval.status || 'Pending');
    setComment(selectedApproval.comment || '');
    setOrderId(selectedApproval.orderId);
    setCustomer(selectedApproval.customer || '');
    setOrderAmount(selectedApproval.orderAmount || '');
    setPaymentRefNo(selectedApproval.paymentRefNo || '');
    setPaymentDate(selectedApproval.details.extractedData?.dateOfIssue|| '');
    setPaymentMethod(docType || '');
    setLcNumber(selectedApproval.details.extractedData?.lcNumber);
    setLcAmount(selectedApproval.details.extractedData?.amount);
    setBgNumber(selectedApproval.bgNumber || '');
    setBgAmount(selectedApproval.bgAmount || '');
    setValidFrom(selectedApproval.validFrom || '15/11/2025');
    setValidTo(selectedApproval.validTo || '09/07/2025');
    setExpectedDeliveryDate(formatDate(selectedApproval.details.subOrder?.expectedDeliveryDate));
    setQuantity(selectedApproval?.details?.subOrder?.quantity || '');
    setMasterOrderQuantity(selectedApproval?.details?.masterOrder?.quantity || '');
    setOrderDate(formatDate(selectedApproval?.details?.subOrder?.orderDate));
    setTotalValue(selectedApproval?.details?.subOrder?.totalValue || '');
    setMasterOrderTotalValue(selectedApproval?.details?.masterOrder?.totalValue || '');
    setOpportunityId(selectedApproval?.details?.masterOrder?.opportunityId || '');
    setCRDD(formatDate(selectedApproval?.details.masterOrder?.crdd));
    setLcCurrency(selectedApproval.details.extractedData?.mandatory?.currency.value || '');
    setSalesPerson(selectedApproval.salesPerson);

  }
}, [selectedApproval]);

//

  const handleOpenPdf = async () => {
    if (selectedApproval?.paymentDownloadUrl) {
      await fetchSignedUrl(selectedApproval.paymentDownloadUrl);
      setIsPdfOpen(true);
    }
  };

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
           <div className="bg-white  shadow-sm rounded-md p-4 mb-6">
               <Stepper
                    currentStep={status==="PARTIAL_APPROVED"?1:(status==="Approved"||status==="APPROVED")?2:0}
                    className="p-4"
                    steps={[
                        { title: "Approval 1" },
                        { title: "Approval 2" },

                    ]}
                /> 
            </div>
      {/* Main Content */}
      <div className="bg-white  shadow-sm rounded-md p-4 mb-6 ">
        {/* Order Details Heading with Status */}
        <div className="flex items-center justify-between mb-3 pb-2">
          <h2 className="text-[16px] font-semibold text-[#0080F7]">
            Sub order detail
          </h2>
<span
  className={`text-sm font-medium px-3 py-1 rounded-full ${
    status === "Pending"
      ? "text-[#1D4AB8] bg-[#D4E4FE]"
      : status === "Approved" || status === "APPROVED"
      ? "text-[#060505] bg-[#E3F3E6]"
      : status === "PARTIAL_APPROVED"
      ? "text-yellow-700 bg-yellow-100"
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
             <p className="text-sm text-gray-600">{orderId}</p>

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
            <p className="text-sm text-gray-600">{masterOrderTotalValue}</p>
          </div>
           <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Quantity</p>
            <p className="text-sm text-gray-600">{masterOrderQuantity}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">CRDD</p>
            <p className="text-sm text-gray-600">{CRDD}</p>
          </div>
        </div>

        {/* Payment Information */}

        {/* Separator */}
      

      </div>

      <div className="bg-white  shadow-sm rounded-md p-4 mb-6">

              <h2 className="text-[16px] font-semibold text-[#0080F7] pb-2">
          Payment Information
        </h2>

      <div  className="flex flex-col gap-1 m-4 ">
          {/* Row 1 - Payment details */}
        <div className="flex divide-x divide-gray-300 rounded-md mb-2 ml-1">
          {/*<div className="pl-0 pr-6">
            <p className="text-sm text-gray-600">Payment Reference No</p>
            <p className="text-sm text-gray-600">{paymentRefNo}</p>
          </div>*/}
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Payment Method</p>
            <p className="text-sm text-gray-600 bg-[#E3E3E3] text-center">{paymentMethod}</p>
          </div>

            <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Payment Date</p>
            <p className="text-sm text-gray-600">{paymentDate}</p>
          </div>

          <div className="pl-4 pr-6">

             <p className="text-sm text-gray-600">Payment Document</p>
            <div className="flex items-center gap-2 text-sm text-gray-600">
                
    <img src={Document} alt="Document" className="w-4 h-4" />
    <span>Payment Receipt</span>
    <img src={View} alt="View" className="w-4 h-4 cursor-pointer"  onClick={handleOpenPdf} />
  </div>

          </div>
            
             {isPdfOpen && signedUrl && (
        <PDFViewerSidebar fileUrl={signedUrl} onClose={() => setIsPdfOpen(false)} />
      )}
        
          
          {/* LC-specific fields */}
          {isLC && (
            <>
              <div className="pl-4 pr-6">
                <p className="text-sm text-gray-600">LC Number</p>
                <p className="text-sm text-gray-600">{lcNumber}</p>
              </div>
              <div className="pl-4 pr-6">
                <p className="text-sm text-gray-600">LC Amount</p>
                <p className="text-sm text-gray-600">{lcAmount}</p>
              </div>
            </>
          )}
          
          {/* BG-specific fields */}
          {isBG && (
            <>
              <div className="pl-4 pr-6">
                <p className="text-sm text-gray-600">BG Number</p>
                <p className="text-sm text-gray-600">{bgNumber}</p>
              </div>
              <div className="pl-4 pr-6">
                <p className="text-sm text-gray-600">BG Amount</p>
                <p className="text-sm text-gray-600">{bgAmount}</p>
              </div>
            </>
          )}
          
          {/* Cash-specific field */}
          {isCash && (
            <div className="pl-4 pr-6">
              <p className="text-sm text-gray-600">Payment Amount</p>
              <p className="text-sm text-gray-600">{orderAmount}</p>
            </div>
          )}
          
          {/* Validity fields for LC and BG */}
          {(isLC || isBG) && (
            <>
              <div className="pl-4 pr-6">
                <p className="text-sm text-gray-600">Valid To</p>
                <p className="text-sm text-gray-600">{validTo}</p>
              </div>
              <div className="pl-4 pr-6">
                <p className="text-sm text-gray-600">Valid From</p>
                <p className="text-sm text-gray-600">{validFrom}</p>
              </div>
            </>
          )}
        </div>
      </div>

           {/* Comment Section */}
        <h2 className="text-lg font-semibold text-gray-700 mb-3 pb-2">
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
   {/* Action Buttons */}
{!(status === "APPROVED" || status === "Approved" || status === "REJECTED" || rejected) && (
  <div className="flex justify-center space-x-4 mt-4">
    <button
      onClick={handleReject}
      disabled={isRejecting || isApproving}
      className={`w-[200px] px-6 py-2 text-[#FFFFFF] font-medium rounded-md focus:outline-none focus:ring-2 ${
        isRejecting || isApproving
          ? "bg-gray-400 cursor-not-allowed"
          : "bg-[#777777] hover:bg-[#666666]"
      }`}
    >
      {isRejecting ? "Processing..." : "Reject"}
    </button>

    <button
      onClick={handleApprove}
      disabled={isApproving || isRejecting}
      className={`w-[200px] px-6 py-2 text-[#FFFFFF] font-medium rounded-md focus:outline-none focus:ring-2 ${
        isApproving || isRejecting
          ? "bg-[#1177FF] cursor-not-allowed"
          : "bg-[#1177FF] hover:bg-[#0066CC]"
      }`}
    >
      {isApproving ? "Processing..." : "Approve"}
    </button>
  </div>
)}

      </div>
    </div>
  );
};

export default PaymentApproval;