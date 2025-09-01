export default function OrderDetailsCard() {
  return (
    <div className="border border-gray-200 bg-white p-6 rounded-lg shadow-md space-y-6">
      {/* Order Header with Actions */}
      
      
      <div className="flex flex-col md:flex-row justify-between items-start gap-1">
        <h3 className="font-medium text-gray-800">Order Details</h3>
          <div className="flex gap-2">
          <button className="px-4 py-2 text-sm font-medium text-blue-700 border border-blue-600 rounded hover:bg-blue-50">
            Generate Performa Invoice
          </button>
          <button className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700">
            + Split order
          </button>
        </div>
      </div>
      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
          
         <div className="space-y-4 pt-4 border-t border-gray-100">
        <h3 className="font-medium text-gray-800">Product Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-sm">
          <div className="space-y-1">
            <div className="text-gray-500">Product Code</div>
            <div className="text-blue-600 font-medium underline cursor-pointer">
              256789
            </div>
            <div className="text-xs text-blue-400 italic">Click here to view BOM details</div>
          </div>
          <div className="space-y-1">
            <div className="text-gray-500">Product Name</div>
            <div>Hypersol</div>
          </div>
          <div className="space-y-1">
            <div className="text-gray-500">Watt Peak</div>
            <div>545 kW</div>
          </div>
          <div className="space-y-1">
            <div className="text-gray-500">Quantity</div>
            <div>19,389.00</div>
          </div>
          <div className="space-y-1">
            <div className="text-gray-500">Sales Price Per Wp</div>
            <div>600.0000</div>
          </div>
        </div>
      </div>

        {/* Action Buttons */}
      
      </div>

      {/* Product Details */}
      <div className="space-y-4 pt-4 border-t border-gray-100">
        <h3 className="font-medium text-gray-800">Product Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-sm">
          <div className="space-y-1">
            <div className="text-gray-500">Product Code</div>
            <div className="text-blue-600 font-medium underline cursor-pointer">
              256789
            </div>
            <div className="text-xs text-blue-400 italic">Click here to view BOM details</div>
          </div>
          <div className="space-y-1">
            <div className="text-gray-500">Product Name</div>
            <div>Hypersol</div>
          </div>
          <div className="space-y-1">
            <div className="text-gray-500">Watt Peak</div>
            <div>545 kW</div>
          </div>
          <div className="space-y-1">
            <div className="text-gray-500">Quantity</div>
            <div>19,389.00</div>
          </div>
          <div className="space-y-1">
            <div className="text-gray-500">Sales Price Per Wp</div>
            <div>600.0000</div>
          </div>
        </div>
      </div>

      {/* Delivery Details */}
      <div className="space-y-4 pt-4 border-t border-gray-100">
        <h3 className="font-medium text-gray-800">Delivery Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
       
          <div className="space-y-1">
            <div className="text-gray-500">Incoterm</div>
            <div>CIF</div>
          </div>
          <div className="space-y-1">
            <div className="text-gray-500">Ship From</div>
            <div>Chennai</div>
          </div>
          <div className="space-y-1">
            <div className="text-gray-500">Ship To</div>
            <div>Jaipur</div>
          </div>
        </div>
      </div>

      {/* Payment Details */}
      <div className="space-y-4 pt-4 border-t border-gray-100">
        <h3 className="font-medium text-gray-800">Payment Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
          <div className="space-y-1">
            <div className="text-gray-500">Payment Term</div>
            <div>Z002</div>
          </div>
          <div className="space-y-1">
            <div className="text-gray-500">Billed To</div>
            <div>Adani solar Jharkhand (00876)</div>
          </div>
        </div>
      </div>

      {/* Total Amount Section */}
      <div className="bg-gray-100 rounded-md p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="font-medium text-gray-700">Total order amount</div>
          <div className="text-xl font-semibold text-gray-900">₹6,40,16,70,000</div>
        </div>
        <div className="space-y-1">
          <div>
            <span className="text-gray-500">Received amount</span>
            <div className="text-lg font-medium text-green-700">₹3,40,16,70,000</div>
          </div>
          <div>
            <span className="text-gray-500">Pending amount</span>
            <div className="text-lg font-semibold text-blue-600 underline cursor-pointer">
              ₹3,40,16,70,000
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}