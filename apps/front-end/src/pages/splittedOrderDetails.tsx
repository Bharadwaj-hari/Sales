import { useState } from "react";
import Stepper from "../components/common/Stepper/Stepper";
import Comment from "../assets/Comment icon.png";
import axios from "axios";
import { toast } from "react-toastify";
import { useAuthStore } from "../store/auth.store";

interface SubOrderData {
  subOrder: {
    id: string;
    customer: string;
    orderDate: string;
    totalValue: number;
    product: {
      code: string;
      name: string;
      wattPeak: string;
      quantity: number;
      pricePerWp: number;
    };
  };
  masterOrder: {
    id: string;
    customer: string;
    orderDate: string;
    product: string;
    quantity: number;
    totalValue: number;
  };
  delivery: {
    incoterm: string;
    shipFrom: string;
    shipTo: string;
  };
  payment: {
    term: string;
    billedTo: string;
    type: string;
    lcNumber: string;
    validity: string;
    totalAmount: number;
    received: number;
  };
}

export default function SubOrderFullDetails() {
  const [isEditing, setIsEditing] = useState(false);
   const [file, setFile] = useState<File | null>(null);
  const [extractedData, setExtractedData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
   const [uploading, setUploading] = useState(false);
  const user = useAuthStore((state) => state.user);
  const [subOrderData, setSubOrderData] = useState<SubOrderData>({
    subOrder: {
      id: "00016509-1",
      customer: "Adani Solar",
      orderDate: "18/07/2025",
      totalValue: 500000,
      product: {
        code: "098665",
        name: "Hypersol",
        wattPeak: "450 kW",
        quantity: 19399,
        pricePerWp: 600,
      },
    },
    masterOrder: {
      id: "00016509",
      customer: "Adani Solar",
      orderDate: "12/07/2025",
      product: "Hypersol (098665)",
      quantity: 19399,
      totalValue: 3379419,
    },
    delivery: {
      incoterm: "CIF",
      shipFrom: "Chennai",
      shipTo: "Jaipur",
    },
    payment: {
      term: "Z002",
      billedTo: "Adani Solar Jharkhand (00876)",
      type: "LC",
      lcNumber: "0997877657",
      validity: "09/12/2025",
      totalAmount: 6401670000,
      received: 3401670000,
    },
  });

  const [editData, setEditData] = useState<SubOrderData>(subOrderData);

  // Handle edit button click
  const handleEdit = () => {
    setEditData(subOrderData);
    setIsEditing(true);
  };

  // Handle save button click
  const handleSave = () => {
    setSubOrderData(editData);
    setIsEditing(false);
  };

  // Handle cancel button click
  const handleCancel = () => {
    setEditData(subOrderData);
    setIsEditing(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  // Handle input changes for editable fields
  const handleInputChange = (section: keyof SubOrderData, field: string, value: any) => {
    setEditData(prev => {
      if (section === 'subOrder' && field.startsWith('product.')) {
        const productField = field.split('.')[1];
        return {
          ...prev,
          subOrder: {
            ...prev.subOrder,
            product: {
              ...prev.subOrder.product,
              [productField]: value
            }
          }
        };
      }
      
      return {
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value
        }
      };
    });
  };

 const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  if (!e.target.files?.length) return;

  const file = e.target.files[0];
  setUploading(true);
  toast.info("Document uploaded successfully, extraction in progress…");

  try {
    const formData = new FormData();
    formData.append("files", file);
    formData.append("orderSplitId", subOrderData.subOrder.id.toString());
    formData.append("userId", user.id);  // 👈 pulled from auth store
    console.log('user',user);

    await axios.post(
      `${import.meta.env.VITE_API_BASE_URL}/documents/upload`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${localStorage.getItem("token")}`, // still needed for 401
        },
      }
    );

    // extraction step (unchanged)
    const extractionForm = new FormData();
    extractionForm.append("file", file);

    const extractRes = await axios.post(
      `${import.meta.env.VITE_API_BASE_URL}/extractdata`,
      extractionForm,
      { headers: { "Content-Type": "multipart/form-data" } }
    );

    setExtractedData(extractRes.data);
    toast.success("Extraction successful!");
  } catch (err) {
    console.error(err);
    toast.error("Upload or extraction failed!");
  } finally {
    setUploading(false);
  }
};

  return (
    <div className="bg-[#f9f9f9] rounded-lg space-y-6 p-4">
      {/* Stepper */}
      <div className="bg-white p-4 shadow-sm rounded-md">
        <Stepper
          currentStep={1}
          steps={[
            { title: "Order Placed" },
            { title: "In Production" },
            { title: "Sub Orders Created" },
            { title: "Dispatch" },
            { title: "Shipped" },
          ]}
        />
      </div>

      {/* Sub Order Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-blue-800">Sub order detail</h3>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <button 
                  onClick={handleSave}
                  className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700"
                >
                  Save
                </button>
                <button 
                  onClick={handleCancel}
                  className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button 
                  onClick={handleEdit}
                  className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50"
                >
                  Edit
                </button>
                <button className="px-3 py-1 text-sm border rounded text-blue-600 hover:bg-blue-50">
                  Generate Performa Invoice
                </button>
                <button className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">
                  Create SO
                </button>
              </>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
          <div>
            <div className="text-gray-500">Order ID</div>
            <div>{subOrderData.subOrder.id}</div>
          </div>
          <div>
            <div className="text-gray-500">Customer</div>
            {isEditing ? (
              <input
                type="text"
                value={editData.subOrder.customer}
                onChange={(e) => handleInputChange('subOrder', 'customer', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.subOrder.customer}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">Order date</div>
            {isEditing ? (
              <input
                type="text"
                value={editData.subOrder.orderDate}
                onChange={(e) => handleInputChange('subOrder', 'orderDate', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.subOrder.orderDate}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">Total Value</div>
            {isEditing ? (
              <input
                type="number"
                value={editData.subOrder.totalValue}
                onChange={(e) => handleInputChange('subOrder', 'totalValue', Number(e.target.value))}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>₹{subOrderData.subOrder.totalValue.toLocaleString("en-IN")}</div>
            )}
          </div>
        </div>
      </div>

      {/* Product Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-blue-800">Product Details</h3>
          <button className="px-3 py-1 text-sm border rounded text-blue-600 hover:bg-blue-50">
            Add Line Item
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 text-sm">
          <div>
            <div className="text-gray-500">Product Code</div>
            <div className="text-blue-600 underline cursor-pointer">
              {subOrderData.subOrder.product.code}
            </div>
            <div className="text-xs italic text-blue-400">
              Click here to view BOM details
            </div>
          </div>
          <div>
            <div className="text-gray-500">Product Name</div>
            {isEditing ? (
              <input
                type="text"
                value={editData.subOrder.product.name}
                onChange={(e) => handleInputChange('subOrder', 'product.name', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.subOrder.product.name}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">Watt Peak</div>
            {isEditing ? (
              <input
                type="text"
                value={editData.subOrder.product.wattPeak}
                onChange={(e) => handleInputChange('subOrder', 'product.wattPeak', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.subOrder.product.wattPeak}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">Quantity</div>
            {isEditing ? (
              <input
                type="number"
                value={editData.subOrder.product.quantity}
                onChange={(e) => handleInputChange('subOrder', 'product.quantity', Number(e.target.value))}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.subOrder.product.quantity}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">Sales Price Per Wp</div>
            {isEditing ? (
              <input
                type="number"
                value={editData.subOrder.product.pricePerWp}
                onChange={(e) => handleInputChange('subOrder', 'product.pricePerWp', Number(e.target.value))}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.subOrder.product.pricePerWp}</div>
            )}
          </div>
        </div>
      </div>

      {/* Master Order Detail */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <h3 className="font-medium text-blue-800 mb-4">Master Order Detail</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 text-sm">
          <div>
            <div className="text-gray-500">Order ID</div>
            <div>{subOrderData.masterOrder.id}</div>
          </div>
          <div>
            <div className="text-gray-500">Customer</div>
            <div>{subOrderData.masterOrder.customer}</div>
          </div>
          <div>
            <div className="text-gray-500">Order date</div>
            <div>{subOrderData.masterOrder.orderDate}</div>
          </div>
          <div>
            <div className="text-gray-500">Quantity</div>
            <div>{subOrderData.masterOrder.quantity}</div>
          </div>
          <div>
            <div className="text-gray-500">Product</div>
            <div>{subOrderData.masterOrder.product}</div>
          </div>
          <div>
            <div className="text-gray-500">Total Value</div>
            <div>₹{subOrderData.masterOrder.totalValue.toLocaleString("en-IN")}</div>
          </div>
        </div>
      </div>

      {/* Delivery Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <h3 className="font-medium text-blue-800 mb-4">Delivery Details</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-sm">
          <div>
            <div className="text-gray-500">Incoterm</div>
            {isEditing ? (
              <input
                type="text"
                value={editData.delivery.incoterm}
                onChange={(e) => handleInputChange('delivery', 'incoterm', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.delivery.incoterm}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">Ship From</div>
            {isEditing ? (
              <input
                type="text"
                value={editData.delivery.shipFrom}
                onChange={(e) => handleInputChange('delivery', 'shipFrom', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.delivery.shipFrom}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">Ship To</div>
            {isEditing ? (
              <input
                type="text"
                value={editData.delivery.shipTo}
                onChange={(e) => handleInputChange('delivery', 'shipTo', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div className="text-red-500">{subOrderData.delivery.shipTo}</div>
            )}
          </div>
        </div>
      </div>

      {/* Payment Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <h3 className="font-medium text-blue-800 mb-4">Payment Details</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-sm">
          <div>
            <div className="text-gray-500">Payment Term</div>
            {isEditing ? (
              <input
                type="text"
                value={editData.payment.term}
                onChange={(e) => handleInputChange('payment', 'term', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.payment.term}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">Billed To</div>
            {isEditing ? (
              <input
                type="text"
                value={editData.payment.billedTo}
                onChange={(e) => handleInputChange('payment', 'billedTo', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.payment.billedTo}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">Payment Type</div>
            {isEditing ? (
              <input
                type="text"
                value={editData.payment.type}
                onChange={(e) => handleInputChange('payment', 'type', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.payment.type}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">LC/BC Number</div>
            {isEditing ? (
              <input
                type="text"
                value={editData.payment.lcNumber}
                onChange={(e) => handleInputChange('payment', 'lcNumber', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.payment.lcNumber}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">Validity date</div>
            {isEditing ? (
              <input
                type="text"
                value={editData.payment.validity}
                onChange={(e) => handleInputChange('payment', 'validity', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.payment.validity}</div>
            )}
          </div>
        </div>

        {/* Totals */}
        <div className="mt-4 border-t pt-4 text-sm">
          <div className="flex justify-between py-1">
            <span className="font-medium text-gray-600">Total order amount</span>
            {isEditing ? (
              <input
                type="number"
                value={editData.payment.totalAmount}
                onChange={(e) => handleInputChange('payment', 'totalAmount', Number(e.target.value))}
                className="border rounded p-1 w-40 text-right"
              />
            ) : (
              <span className="font-bold text-gray-900 text-lg">
                ₹{subOrderData.payment.totalAmount.toLocaleString("en-IN")}
              </span>
            )}
          </div>

          <div className="flex justify-between py-1">
            <span className="font-medium text-gray-600">Received amount</span>
            {isEditing ? (
              <input
                type="number"
                value={editData.payment.received}
                onChange={(e) => handleInputChange('payment', 'received', Number(e.target.value))}
                className="border rounded p-1 w-40 text-right"
              />
            ) : (
              <span className="font-bold bg-gray-100 px-2 py-0.5 rounded">
                ₹{subOrderData.payment.received.toLocaleString("en-IN")}
              </span>
            )}
          </div>

          <div className="flex justify-between py-1">
            <span className="font-medium text-gray-600">Pending amount</span>
            <span className="font-bold text-blue-600 underline cursor-pointer">
              ₹{(subOrderData.payment.totalAmount - subOrderData.payment.received).toLocaleString("en-IN")}
            </span>
          </div>

           <div className="border-t border-gray-200 my-6"></div>

          <div>
            <h3 className="font-medium text-blue-800 mb-4">Payment Document</h3>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center bg-[#F9F9F9] hover:border-gray-400 transition-colors duration-200 cursor-pointer w-150 h-32 flex flex-col items-center justify-center">
              <button className="px-4 py-2 text-[#1177FF] rounded-md transition-colors duration-200 font-medium">
                Drag & Drop
              </button>
              <p className="text-gray-500 my-4">Or</p>
              <button className="px-4 py-2 text-[#1177FF] rounded-md transition-colors duration-200 font-medium">
                Upload Document 
              </button>
            </div>
          </div>

            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center bg-[#F9F9F9]">
        <input
          type="file"
          className="hidden"
          id="docUpload"
          onChange={handleFileUpload}
          disabled={uploading}
        />
        <label
          htmlFor="docUpload"
          className="cursor-pointer px-4 py-2 text-[#1177FF] rounded-md font-medium hover:bg-blue-50"
        >
          {uploading ? "Uploading..." : "Upload Document"}
        </label>
        <p className="text-gray-500 mt-2">Or drag & drop your document</p>
      </div>

      {/* Show extracted data */}
      {extractedData && (
        <div className="mt-6 bg-white p-4 rounded shadow-sm">
          <h3 className="font-medium text-blue-800 mb-4">Extracted Data</h3>
          <pre className="bg-gray-100 p-3 rounded text-sm overflow-x-auto">
            {JSON.stringify(extractedData, null, 2)}
          </pre>
        </div>
      )}
          
        </div>
      </div>


  {/* Comment Input */}
<div className="bg-white p-4 rounded-md shadow-sm">
  <h3 className="font-medium text-blue-800 mb-4">Activity</h3>
  
  {/* Activity Items */}
  <div className="space-y-1">
    {/* Activity Item 1 */}
    <div className="flex items-start justify-between gap-3 relative">
      {/* Vertical line connector */}
      <div className="absolute left-4 top-8 w-0.5 h-8 bg-gray-300"></div>
      <div className="flex items-start gap-3 flex-1">
        <div className="relative">
          <div className="bg-blue-100 rounded-full p-2 mt-1 z-10 relative">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
        </div>
        <div className="font-medium text-gray-800">Sunil Kumar created SO</div>
      </div>
      <div className="text-xs text-gray-500 whitespace-nowrap">On 12/09/2025 • 48h ago</div>
    </div>

    {/* Activity Item 2 */}
    <div className="flex items-start justify-between gap-3 relative">
      {/* Vertical line connector */}
      <div className="absolute left-4 top-8 w-0.5 h-8 bg-gray-300"></div>
      <div className="flex items-start gap-3 flex-1">
        <div className="relative">
          <div className="bg-blue-100 rounded-full p-2 mt-1 z-10 relative">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
        </div>
        <div className="font-medium text-gray-800">Sharma Approve payment</div>
      </div>
      <div className="text-xs text-gray-500 whitespace-nowrap">On 12/09/2025 • 48h ago</div>
    </div>

    {/* Activity Item 3 */}
    <div className="flex items-start justify-between gap-3 relative">
      <div className="flex items-start gap-3 flex-1">
        <div className="relative">
          <div className="bg-blue-100 rounded-full p-2 mt-1 z-10 relative">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
        </div>
        <div className="font-medium text-gray-800">Praveen M created the sub order</div>
      </div>
      <div className="text-xs text-gray-500 whitespace-nowrap">On 15/09/2025 • 1h ago</div>
    </div>
  </div>

  {/* Comment Input */}
  <div className="mt-6 pt-4 border-t border-gray-200">
    <div className="text-sm font-medium text-gray-700 mb-2">Write a comment</div>
    <div className="flex gap-2">
      <input 
        type="text" 
        placeholder="Type your comment..." 
        className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
      <button className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors">
        Send
      </button>
    </div>
  </div>

  {/* Sort Option */}
  <div className="mt-4 flex justify-end">
    <div className="text-xs text-gray-500 flex items-center gap-1">
      <span>Newest on top</span>
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    </div>
  </div>
</div>


      {/* Horizontal separator line */}

      {/* Payment Document Upload Section */}
     
    </div>
  );
}