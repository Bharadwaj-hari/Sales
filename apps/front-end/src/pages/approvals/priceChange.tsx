// src/pages/approvals/PriceChangeApproval.tsx
import React, { useState } from 'react';

interface PriceChangeApprovalProps {
  approvalId?: string;
  orderId?: string;
  customer?: string;
  orderDate?: string;
  totalValue?: string;
  crdd?: string;
  salesPerson?: string;
  soNumber?: string;
  customerName?: string;
  quantity?: string;
  lcNumber?: string;
  lcAmount?: string;
  lcDate?: string;
  lcExpiryDate?: string;
}

const PriceChangeApproval: React.FC<PriceChangeApprovalProps> = ({
  approvalId = "00016509",
  orderId = "ORD-502",
  customer = "Adani solar",
  orderDate = "12/07/2025",
  totalValue = "₹33,79,419",
  crdd = "09/10/2025",
  salesPerson = "Sunil kumer(40045)",
  soNumber = "0896656",
  customerName = "Green Energy Pvt Ltd",
  quantity = "50",
  lcNumber = "LC-987564",
  lcAmount = "₹33,79,419",
  lcDate = "01/07/2025",
  lcExpiryDate = "30/07/2025",
}) => {
  const [status, setStatus] = useState('Pending');
  const [comment, setComment] = useState('');

  const handleApprove = () => setStatus('Approved');
  const handleReject = () => setStatus('Rejected');

  // Sample price change data
  const priceChanges = [
    {
      productCode: "97756989",
      productName: "Hypersol",
      quantity: "32",
      oldPrice: "₹15.25",
      newPrice: "₹17.25",
      oldTotal: "₹488.00",
      newTotal: "₹552.00",
      difference: "₹64.00",
      reason: "Customer negotiated."
    },
    {
      productCode: "97756069",
      productName: "Somera",
      quantity: "25",
      oldPrice: "₹15.25",
      newPrice: "₹17.25",
      oldTotal: "₹381.25",
      newTotal: "₹431.25",
      difference: "₹50.00",
      reason: "Product out of stock"
    }
  ];

  // Calculate grand totals
  const oldGrandTotal = priceChanges.reduce((sum, item) => 
    sum + parseFloat(item.oldTotal.replace('₹', '').replace(',', '')), 0);
  const newGrandTotal = priceChanges.reduce((sum, item) => 
    sum + parseFloat(item.newTotal.replace('₹', '').replace(',', '')), 0);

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

        <h1 className="text-[19px] font-bold text-[#202020]">Price Change Approval</h1>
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
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Sales</th>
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

        {/* Separator */}
        <hr className="my-4 border-t border-dashed border-gray-300" />

        {/* Request Details */}
        <h3 className="text-[16px] font-semibold text-[#0080F7] mb-3">Request ID</h3>
        
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <p className="text-sm text-gray-600">SO Number</p>
            <p className="text-sm text-gray-800">{soNumber}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Order Date</p>
            <p className="text-sm text-gray-800">15 Aug 2025</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Customer Name</p>
            <p className="text-sm text-gray-800">{customerName}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Quantity(MW)</p>
            <p className="text-sm text-gray-800">{quantity}</p>
          </div>
        </div>

        {/* Separator */}
        <hr className="my-4 border-t border-dashed border-gray-300" />

        {/* Price Change Details */}
        <h2 className="text-[16px] font-semibold text-[#0080F7] mb-3 pb-2">
          Price change
        </h2>
        
        <div className="overflow-x-auto mb-6">
          <table className="min-w-full border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Product Code</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Product Name</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Quantity</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Old Price (€)</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">New Price (€)</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Old Total (€)</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">New Total (€)</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Difference</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">Reason for change</th>
              </tr>
            </thead>
            <tbody>
              {priceChanges.map((item, index) => (
                <tr key={index}>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{item.productCode}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{item.productName}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{item.quantity}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{item.oldPrice}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{item.newPrice}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{item.oldTotal}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{item.newTotal}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{item.difference}</td>
                  <td className="border border-gray-300 px-4 py-2 text-sm">{item.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Separator */}
        <hr className="my-4 border-t border-dashed border-gray-300" />

        {/* Grand Total */}
        <h3 className="text-[16px] font-semibold text-[#0080F7] mb-3">Grand Total (€)</h3>
        
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <p className="text-sm text-gray-600">Old Total</p>
            <p className="text-sm text-gray-800">₹{oldGrandTotal.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">New Total</p>
            <p className="text-sm text-gray-800">₹{newGrandTotal.toFixed(2)}</p>
          </div>
        </div>

        {/* Separator */}
        <hr className="my-4 border-t border-dashed border-gray-300" />

        {/* Payment Details */}
        <h2 className="text-[16px] font-semibold text-[#0080F7] mb-3 pb-2">
          Payment Detail
        </h2>
        
        <div className="overflow-x-auto mb-6">
          <table className="min-w-full border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">LC Number</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">LC Amount</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">LC Date</th>
                <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium text-gray-600">LC Expiry Date</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-300 px-4 py-2 text-sm">{lcNumber}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm">{lcAmount}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm">{lcDate}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm">{lcExpiryDate}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Separator */}
        <hr className="my-4 border-t border-dashed border-gray-300" />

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

export default PriceChangeApproval;