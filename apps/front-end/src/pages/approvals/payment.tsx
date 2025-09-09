import React, { useState,useEffect } from 'react';
import { useApprovalStore } from "../../store/approval.store";
import { useParams } from "react-router-dom";
import Document from "../../assets/Document.png";
import View from "../../assets/View.png";
import PDFViewerSidebar from '../../components/common/pdfFileView/pdfView';
import { useDocumentStore } from "../../store/document.store";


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
const { selectedApproval, fetchApprovalById, loading } = useApprovalStore();
  const { signedUrl, fetchSignedUrl } = useDocumentStore();
const [orderId, setOrderId] = useState('ORD-502');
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
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isPdfOpen, setIsPdfOpen] = useState(false);


  const [status, setStatus] = useState('Pending');
  const [comment, setComment] = useState('');

  const handleApprove = () => setStatus('Approved');
  const handleReject = () => setStatus('Rejected');

  // Determine which fields to show based on payment method
  const isLC = paymentMethod === 'LC';
  const isBG = paymentMethod === 'BG';
  const isCash = paymentMethod === 'Cash';

  useEffect(() => {
  if (approvalId) {
    fetchApprovalById(Number(approvalId));
  }
}, [approvalId]);


// Update local states when selectedApproval changes
useEffect(() => {
  if (selectedApproval) {
    console.log("Selected approval data:", selectedApproval); // <-- log the full object
    console.log('selectedApproval?.paymentDownloadUrl',selectedApproval?.paymentDownloadUrl);

    // Update states for all fields
    setStatus(selectedApproval.status || 'Pending');
    setComment(selectedApproval.comment || '');
    setOrderId(selectedApproval.orderId || '');
    setCustomer(selectedApproval.customer || '');
    setOrderAmount(selectedApproval.orderAmount || '');
    setPaymentRefNo(selectedApproval.paymentRefNo || '');
    setPaymentDate(selectedApproval.paymentDate || '');
    setPaymentMethod(selectedApproval.paymentMethod || '');
    setLcNumber(selectedApproval.lcNumber || '');
    setLcAmount(selectedApproval.lcAmount || '');
    setBgNumber(selectedApproval.bgNumber || '');
    setBgAmount(selectedApproval.bgAmount || '');
    setValidFrom(selectedApproval.validFrom || '');
    setValidTo(selectedApproval.validTo || '');
    setOrderDate(selectedApproval.details.order.orderDate);
    setTotalValue(selectedApproval.details.order.totalValue)
    setQuantity(selectedApproval.details.order.products[0].quantity);
    setMasterOrderTotalValue(selectedApproval.details.order.totalValue);
    setMasterOrderQuantity(selectedApproval.details.order.products[0].quantity);
    
  }
}, [selectedApproval]);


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
          <span className="text-sm font-medium">Back</span>
        </button>

        <h1 className="text-[19px] font-bold text-[#202020]">Payment Approval</h1>
      </div>

      {/* Main Content */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        {/* Order Details Heading with Status */}
        <div className="flex items-center justify-between mb-3 pb-2">
          <h2 className="text-[16px] font-semibold text-[#0080F7]">
            Sub order detail
          </h2>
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

        <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
          <div className="pl-0 pr-6">
           {/**
            *  <p className="text-sm text-gray-600">Request ID</p>
            <p className="text-sm text-gray-600">{approvalId}</p>
            */}
             <p className="text-sm text-gray-600">SO Number</p>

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
            <p className="text-sm text-gray-600">{quantity}</p>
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

          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Customer</p>
            <p className="text-sm text-gray-600">{customer}</p>
          </div>

           <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Sales Person</p>
            <p className="text-sm text-gray-600">{orderDate}</p>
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
            <p className="text-sm text-gray-600">{quantity}</p>
          </div>
        </div>

        {/* Payment Information */}

        {/* Separator */}
      

      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">

              <h2 className="text-[16px] font-semibold text-[#0080F7] pb-2">
          Payment Information
        </h2>

      <div  className="flex flex-col gap-4">
          {/* Row 1 - Payment details */}
        <div className="flex divide-x divide-gray-300 rounded-md mb-2 ml-1">
          <div className="pl-0 pr-6">
            <p className="text-sm text-gray-600">Payment Reference No</p>
            <p className="text-sm text-gray-600">{paymentRefNo}</p>
          </div>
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
    <span>{paymentDate}</span>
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
        <div className="flex justify-center space-x-4 mt-4">
          <button
            onClick={handleReject}
            className="w-[200px] px-6 py-2 bg-[#777777] text-[#FFFFFF] font-medium rounded-md hover:bg-[#777777]  focus:outline-none focus:ring-2 "
          >
            Reject
          </button>
          <button
            onClick={handleApprove}
            className="w-[200px] px-6 py-2 bg-[#1177FF] text-[#FFFFFF] font-medium rounded-md hover:bg-[#1177FF] focus:outline-none focus:ring-2 "
          >
            Approve
          </button>
        </div>

      </div>
    </div>
  );
};

export default PaymentApproval;