// LineItemApproval.tsx
import React, { useState,  useEffect } from 'react';
import { useParams } from "react-router-dom";
import { useApprovalStore } from "../../store/approval.store";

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
  customer = "Adani solar",
  orderDate = "12/07/2025",
  totalValue = "₹33,79,419",
  crdd = "09/10/2025",
  salesPerson = "Sunil Kumar(40045)",
  requestedBy = "Mukesh M",
  quantity = "50",
  customerName = "Green Energy Pvt Ltd",
  productCode = "97756989",
  productName = "Hypersol",
  oldQuantity = "100",
  newQuantity = "75",
  lcNumber = "",
  lcAmount = "₹33,79,419",
  lcDate = "01/07/2025",
  lcExpiryDate = "30/07/2025",
}) => {

   const { id: approvalId } = useParams<{ id: string }>();
  const [status, setStatus] = useState('Pending');
  const [comment, setComment] = useState('');
  console.log('approvalId' ,approvalId);
  const { selectedApproval, fetchApprovalById,updateStatus, loading } = useApprovalStore();

  const handleApprove = () => setStatus('Approved');
  const handleReject = () => setStatus('Rejected');

  useEffect(() => {
     console.log("selectedApproval changed:", selectedApproval);
    if (selectedApproval) {
      console.log("Selected approval data:", selectedApproval); // <-- log the full object
      console.log('selectedApproval?.paymentDownloadUrl',selectedApproval?.paymentDownloadUrl);
      console.log('selectedApproval.details.orderId',selectedApproval.orderId);
      }
}, [selectedApproval]);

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

        <h1 className="text-[19px] font-bold text-[#202020]">Line Item Approval</h1>
      </div>

      {/* Main Content */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        {/* Master Order Details */}
        <h2 className="text-[16px] font-semibold text-[#0080F7] mb-3 pb-2">
          Master order Details
        </h2>
        
        <div className="overflow-x-auto mb-6">
          <table className="min-w-full border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Opportunity ID</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Customer</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Order date</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Total Value</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">CRDD</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Sales Person</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-300 px-4 py-2 text-sm">{approvalId}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm">{customer}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm">{orderDate}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm">{totalValue}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm">{crdd}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm">{salesPerson}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Order Details */}
        <h2 className="text-[16px] font-semibold text-[#0080F7] mb-3 pb-2">
          Order Details
        </h2>
        
        <div className="flex flex-col mb-6">
          <div className="flex mb-2">
            <div className="w-1/2">
              <p className="text-sm text-gray-600">Request ID</p>
              <p className="text-sm text-gray-800">{approvalId}</p>
            </div>
            <div className="w-1/2">
              <p className="text-sm text-gray-600">Order ID</p>
              <p className="text-sm text-gray-800">{orderId}</p>
            </div>
          </div>
          
          <div className="overflow-x-auto mb-4">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600"></th>
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">K</th>
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Ne</th>
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Customer Name</th>
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Quantity(MW)</th>
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Requested by</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-gray-300 px-4 py-2 text-sm"></td>
                  <td className="border border-gray-300 px-4 py-2 text-sm"></td>
                  <td className="border border-gray-300 px-4 py-2 text-sm"></td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{customerName}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{quantity}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{requestedBy}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Product Code */}
        <h2 className="text-[16px] font-semibold text-[#0080F7] mb-3 pb-2">
          Product Code
        </h2>
        
        <div className="flex flex-col mb-6">
          <div className="flex mb-2">
            <div className="w-1/2">
              <p className="text-sm text-gray-600">Product Name</p>
              <p className="text-sm text-gray-800">{productName}</p>
            </div>
            <div className="w-1/4">
              <p className="text-sm text-gray-600">Old Quantity</p>
              <p className="text-sm text-gray-800">{oldQuantity}</p>
            </div>
            <div className="w-1/4">
              <p className="text-sm text-gray-600">New Q</p>
              <p className="text-sm text-gray-800">{newQuantity}</p>
            </div>
          </div>
          
          <div className="overflow-x-auto mb-4">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600"></th>
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">A</th>
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Price per watt peak</th>
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Total (R)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{productCode}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{productName}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">32</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">₹552.00</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 px-4 py-2 text-sm">97756089</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">Somera</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">25</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">₹431.25</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Payment Detail */}
        <h2 className="text-[16px] font-semibold text-[#0080F7] mb-3 pb-2">
          Payment Detail
        </h2>
        
        <div className="flex flex-col mb-6">
          <div className="flex mb-2">
            <div className="w-1/2">
              <p className="text-sm text-gray-600">LC Number</p>
              <p className="text-sm text-gray-800">{lcNumber}</p>
            </div>
            <div className="w-1/2">
              <p className="text-sm text-gray-600">LC Amount</p>
              <p className="text-sm text-gray-800">{lcAmount}</p>
            </div>
          </div>
          
          <div className="overflow-x-auto mb-4">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600"></th>
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">LC Date:</th>
                  <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">LC Expiry Date:</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-gray-300 px-4 py-2 text-sm"></td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{lcDate}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{lcExpiryDate}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Separator */}
        <hr
          className="my-15 border-0 mb-6"
          style={{
            borderTop: "1px dotted #D0D3D9",
            borderImage:
              "repeating-linear-gradient(to right, #D0D3D9 0, #D0D3D9 16px, transparent 16px, transparent 32px) 1",
          }}
        />

        {/* Status Indicator */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-[16px] font-semibold text-[#0080F7]">
            Approval Status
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

        {/* Comment Section */}
        <h2 className="text-lg font-semibold text-gray-700 mb-3 pb-2">
          Comment
        </h2>
        <textarea
          className="w-full p-3 color [#FCFCFC] border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          rows={3}
          placeholder="Add your comments here"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        ></textarea>

        {/* Action Buttons */}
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
    </div>
  );
};

export default LineItemApproval;