import { useState, useEffect } from "react";
import Stepper from "./../components/common/Stepper/Stepper";
import Loader from "./../components/common/Spinner/Spinner";
import { useNavigate, useParams } from "react-router-dom";
import { useSalesStore } from "store/sales.store";
import OrderSplitModal from "./OrderSplitModel";
import SubOrdersDashboard from "./SubOrderList";
import { getAccountInformation } from "../Service/sales.service";
import ActivityTimeline, { ActivityItem } from "./activity";
import { toast } from "react-toastify";
import { useAuthStore } from "../store/auth.store";
import { useDocumentStore } from "../store/document.store";
import { useApprovalStore } from "../store/approval.store";
import { approvalService } from "Service/approval.service";

interface Product {
  code: string;
  name: string;
  wattPeak: string;
  quantity: number;
  pricePerWp: number;
  totalValue: number;
}

interface OrderData {
  order: {
    id: string;
    customer: string;
    orderDate: string;
    totalValue: number;
    products: Product[];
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

function transformOrder(master: any): OrderData {
  const products = master.lineItems.map((item: any) => {
    const productCode = item?.material_code || "N/A";
    const productName = master.quote_name || "N/A";
    const wattPeak = master.total_watt_peak_order ? `${master.total_watt_peak_order} Wp` : "N/A";
    
    const quantity = Number(item?.quantity) || 0;
    const pricePerWp = Number(item?.sales_price_per_wp) || 0;
    const totalValue = quantity * pricePerWp;

    return {
      code: productCode,
      name: productName,
      wattPeak: wattPeak,
      quantity: quantity,
      pricePerWp: pricePerWp,
      totalValue: totalValue
    };
  });
//
  const totalValue = products.reduce((sum: number, product: Product) => sum + product.totalValue, 0);

  return {
    order: {
      id: master.quote_Id || "N/A",
      customer: master.opportunity?.account?.account_name || "N/A",
      orderDate: master.document_date || "N/A",
      totalValue: totalValue,
      products: products,
    },
    delivery: {
      incoterm: master.incoterms || "N/A",
      shipFrom: master.ship_from || "N/A",
      shipTo: master.ship_to || "N/A",
    },
    payment: {
      term: master.payment_term_cost || "N/A",
      billedTo: master.opportunity?.account?.bill_to_name || "N/A",
      type: "LC",
      lcNumber: "N/A",
      validity: "N/A",
      totalAmount: totalValue,
      received: 0,
    },
  };
}

export default function OrderDetailsCard() {
  const [showModal, setShowModal] = useState(false);
  const [account, setAccount] = useState({});
  const { id } = useParams();
  const navigate = useNavigate();
  const { getDataPerOrder, orderSelected: orderData } = useSalesStore();
  const { uploadFile, uploading, extractedData,updateExtractedData } = useDocumentStore();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showExtractedData, setShowExtractedData] = useState(false);
  const user = useAuthStore((state) => state.user);
  const [isEditingExtracted, setIsEditingExtracted] = useState(false);
  const [editExtractedData, setEditExtractedData] = useState<any>(null);
  const sendApprovalRequest = useApprovalStore((state) => state.sendApprovalRequest);
  const [approvalRequested, setApprovalRequested] = useState(false);
  
  const [orderDataTransformed, setOrderDataTransformed] = useState<OrderData | null>(null);
  const [editData, setEditData] = useState<OrderData | null>(null);
  const [originalTotal, setOriginalTotal] = useState<number | null>(null);
  const [lineItemChanged, setLineItemChanged] = useState(false);
  const [totalValueChanged, setTotalValueChanged] = useState(false);
  const [approvalRequests, setApprovalRequests] = useState<any[]>([]);
  const { approvals, loading, fetchApprovals } = useApprovalStore();

  useEffect(() => {
    if (id) getDataPerOrder(id);
  }, [id, showModal]);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      try {
        const response = await getAccountInformation(id.toString());
        console.log('sales response',response)
        setAccount(response?.data);
      } catch (error) {
        console.error('Error fetching order details:', error);
      }
    };
    fetchOrderDetails();
  }, [id]);

  useEffect(() => {
    fetchApprovals();
  }, [fetchApprovals]);

  useEffect(() => {
  if (extractedData) {
    setEditExtractedData({ ...extractedData });
  } else {
    setEditExtractedData({
      paymentType: "",
      lcNumber: "",
      dateOfIssue: "",
      amount: 0,
      latestShipmentDate: "",
      pendingAmount: 0,
    });
  }
}, [extractedData]);


 
 const paymentApprovals = approvals
  .filter(a => a.orderId === orderDataTransformed?.order.id && a.requestType === "PAYMENT")
  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

const latestApproval = paymentApprovals[0]; // Most recent


  useEffect(() => {
    if (orderData) {
      const output = transformOrder(orderData);
      console.log('output',orderData);
      setOrderDataTransformed(output);
      setEditData(output);
    }
  }, [orderData]);

  useEffect(() => {
    if (extractedData) {
      setEditExtractedData(extractedData);
    }
  }, [extractedData]);

  useEffect(() => {
    if (!extractedData) {
      setShowExtractedData(false);
    }
  }, [extractedData]);

  const items: ActivityItem[] = [
    {
      id: 1,
      at: "08/25/2025 02:30 PM",
      user: { name: "Kavya Kadapatti", initials: "KK", color: "ring-emerald-500" },
      kind: "created",
      title: "created this",
    },
    {
      id: 2,
      at: "08/26/2025 09:46 AM",
      user: { name: "Shashank K", initials: "SK", color: "ring-green-500" },
      kind: "status",
      title: "Status changed from New to In Progress",
      meta: "Assignee set to darshan hegde",
    },
    {
      id: 3,
      at: "08/28/2025 09:49 AM",
      user: { name: "darshan hegde", initials: "DH", color: "ring-sky-500" },
      kind: "assignment",
      title: "Assignee changed from darshan hegde to Bharadwaj Haribal",
    },
    {
      id: 4,
      at: "08/28/2025 11:21 AM",
      user: { name: "darshan hegde", initials: "DH", color: "ring-sky-500" },
      kind: "dates",
      title: "Finish date set to 08/28/2025",
      meta: "Start date set to 08/28/2025 • Duration set to 1 day",
    },
    {
      id: 5,
      at: "09/02/2025 10:32 AM",
      user: { name: "darshan hegde", initials: "DH", color: "ring-sky-500" },
      kind: "status",
      title: "Status changed from In Progress to Closed",
    },
    {
      id: 6,
      at: "08/25/2025 03:10 PM",
      user: { name: "Shashank K", initials: "SK", color: "ring-green-500" },
      kind: "system",
      body: "Updated automatically by changing values within child work package ",
      link: { href: "#1155", label: "#1155" },
    },
  ];

  const navigateToBom = (material_id: string) => {
    navigate('/bom/' + material_id);
  };

  const handleEdit = () => {
    setEditData(orderDataTransformed);
    setOriginalTotal(orderDataTransformed?.order.totalValue || 0);
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (editData) {
      if (lineItemChanged && totalValueChanged) {
        toast.warn("⚠️ Only one type of request (Line Item OR Price Change) can be sent at a time.");
        return;
      }

      setOrderDataTransformed(editData);
      setIsEditing(false);

      let requestType: string | null = null;

      if (totalValueChanged) {
        requestType = "PRICE CHANGE";
      }
      if (lineItemChanged) {
        requestType = "LINE ITEM";
      }

      if (requestType) {
        try {
          await sendApprovalRequest({
            opportunityId: orderData.opportunity.opportunity_id, 
            requestType,
            requestedBy: user.id,
            status: "Pending",
            customer: editData.order.customer,
            orderAmount: editData.order.totalValue.toString(),
            orderId: editData.order.id,
            details: editData,
          });
          toast.success(`${requestType} approval request sent successfully!`);
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Failed to send approval request");
        }
      }

      setLineItemChanged(false);
      setTotalValueChanged(false);
      setOriginalTotal(null);
      toast.success("Changes saved successfully!");
    }
  };

  const handleCancel = () => {
    setEditData(orderDataTransformed);
    setIsEditing(false);
    setLineItemChanged(false);
    setTotalValueChanged(false);
    setOriginalTotal(null);
    toast.info("Changes discarded");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length || !user?.id) return;
    const file = e.target.files[0];

    const opportunityId = orderData?.opportunity?.opportunity_id;
    if (!opportunityId) {
      toast.error("Missing opportunity information");
      return;
    }

    try {
      await uploadFile(file, opportunityId, user.id);
      setShowExtractedData(true);
      toast.success("File uploaded successfully!");
    } catch (error) {
      toast.error("Failed to upload file");
      console.error("Upload error:", error);
    }
  };

  const handleExtractedChange = (field: string, value: string) => {
    setEditExtractedData((prev: any) => ({
      ...prev,
      [field]: value,
    }));
  };

const handleExtractedSave = async () => {
  if (!editExtractedData) {
    toast.error("No extracted data to save");
    return;
  }

  try {
    const savedData = {
      ...editExtractedData,
      opportunityId: orderData?.opportunity?.opportunity_id,
      orderId: orderDataTransformed?.order.id,
    };

    // Save to backend
    await updateExtractedData(savedData);

    // ✅ Update local state
    setEditExtractedData(savedData);

    // ✅ Update the store so showExtractedData reads updated values
    updateExtractedData(savedData); // this should update `extractedData` inside your store

    setIsEditingExtracted(false);
    setShowExtractedData(true);
    toast.success("Extracted data saved successfully!");
  } catch (error) {
    toast.error("Failed to save extracted data");
    console.error("Save error:", error);
  }
};




  const handleExtractedCancel = () => {
    setEditExtractedData(extractedData);
    setIsEditingExtracted(false);
    toast.info("Extracted data changes discarded");
  };

 const handleSendRequestForApproval = async () => {
  if (isEditingExtracted) {
    await handleExtractedSave();
  }

  if (!id || !user?.id || !orderDataTransformed) {
    toast.error("Missing order or user information");
    return;
  }

  const details = {
    order: editData?.order,
    delivery: editData?.delivery,
    payment: editData?.payment,
    extractedData: editExtractedData || extractedData || {},
  };

  try {
    await sendApprovalRequest({
      opportunityId: orderData.opportunity.opportunity_id, 
      requestType: "PAYMENT",
      requestedBy: user.id,
      status: "Pending",
      customer: orderDataTransformed.order.customer,
      orderAmount: orderDataTransformed.order.totalValue.toString(),
      orderId: orderDataTransformed.order.id,
      details,
    });

    // ✅ Refetch approvals immediately after sending
    await fetchApprovals();
    
    setApprovalRequested(true);
    toast.success("Approval request sent successfully!");
  } catch (error: any) {
    toast.error(error.response?.data?.message || "Failed to send approval request");
  }
};


  const handleInputChange = (section: keyof OrderData, field: string, value: any) => {
    setEditData(prev => {
      if (!prev) return prev;

      if (section === 'order' && field === 'totalValue') {
        setTotalValueChanged(true);
      }
      
      if (section === 'order' && field.startsWith('products.')) {
        const parts = field.split('.');
        const productIndex = parseInt(parts[1]);
        const productField = parts[2];
        
        const updatedProducts = [...prev.order.products];
        updatedProducts[productIndex] = {
          ...updatedProducts[productIndex],
          [productField]: value
        };
        
        const totalValue = updatedProducts.reduce((sum, product) => sum + product.totalValue, 0);
        
        return {
          ...prev,
          order: {
            ...prev.order,
            products: updatedProducts,
            totalValue: totalValue
          },
          payment: {
            ...prev.payment,
            totalAmount: totalValue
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

  const handleAddLineItem = () => {
    setLineItemChanged(true);
    setEditData(prev => {
      if (!prev) return prev;
      
      const newProduct: Product = {
        code: "",
        name: "",
        wattPeak: "0 Wp",
        quantity: 0,
        pricePerWp: 0,
        totalValue: 0
      };
      
      const updatedProducts = [...prev.order.products, newProduct];
      const totalValue = updatedProducts.reduce((sum, product) => sum + product.totalValue, 0);
      
      return {
        ...prev,
        order: {
          ...prev.order,
          products: updatedProducts,
          totalValue: totalValue
        },
        payment: {
          ...prev.payment,
          totalAmount: totalValue
        }
      };
    });
  };

  const handleRemoveLineItem = (index: number) => {
    setLineItemChanged(true);
    setEditData(prev => {
      if (!prev) return prev;
      
      const updatedProducts = [...prev.order.products];
      updatedProducts.splice(index, 1);
      
      const totalValue = updatedProducts.reduce((sum, product) => sum + product.totalValue, 0);
      
      return {
        ...prev,
        order: {
          ...prev.order,
          products: updatedProducts,
          totalValue: totalValue
        },
        payment: {
          ...prev.payment,
          totalAmount: totalValue
        }
      };
    });
  };

  if (!orderData) return <div><Loader></Loader></div>;

  return (
    <div className=" box-lg space-y-6 p-4">
      {/* Stepper 
      <div className="bg-white p-4 shadow-sm rounded-md">
        <Stepper
          currentStep={0}
          steps={[
            { title: "Order Created" },
            { title: "Payment received" },
            { title: "SO Created" },
            { title: "Dispatch order" },
          ]}
        />
      </div>*/}

      {/* Order Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3 mb-4">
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
          <h3 className="font-medium text-[#0080F7]">Order Details</h3>
          </div>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <button 
                  onClick={handleSave}
                  className="px-3 py-1 text-sm bg-[#0080F7] text-white rounded hover:bg-green-700"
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
                <button className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700" onClick={() => setShowModal(true)}>
                  + Split order
                </button>
              </>
            )}
          </div>
        </div>
        
        <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
          <div className="pl-0 pr-6">
            <p className="text-sm text-gray-600">Opportunity ID</p>
            <p className="text-sm text-[#3D404A]">{orderData.opportunity.opportunity_id}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Customer</p>
            <p className="text-sm text-[#3D404A]">{orderData.opportunity.opportunity_name}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Quantity</p>
            <p className="text-sm text-gray-600">{orderData.lineItems[0]?.quantity}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Total Value</p>
            {isEditing ? (
              <input
                type="text"
                value={editData?.order.totalValue || 0}
                onChange={(e) => handleInputChange('order', 'totalValue', e.target.value)}
                disabled={lineItemChanged}
                className={`border rounded p-1 w-full ${lineItemChanged ? "bg-gray-100 cursor-not-allowed" : ""}`}
              />
            ) : (
              <p className="text-sm text-gray-600">₹{orderData.total_price}</p>
            )}
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">CRDD</p>
            <p className="text-sm text-gray-600">
              {new Date(orderData.requested_delivery_date)
                .toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}
            </p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Sales Person</p>
            <p className="text-sm text-gray-600">{orderData.opportunity.opportunity_owner}</p>
          </div>
        </div>
      </div>

      {/* Product Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-[#0080F7]">Product Details</h3>
          {isEditing && (
            <button 
              onClick={handleAddLineItem}
              disabled={totalValueChanged}
              className={`px-3 py-1 text-sm border rounded ${
                totalValueChanged ? "bg-gray-200 text-gray-400 cursor-not-allowed" : "text-blue-600 hover:bg-blue-50"
              }`}
            >
              Add Line Item
            </button>
          )}
        </div>

        {editData?.order.products.map((product, index) => (
          <div key={index} className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1 p-3 border">
            <div className="pl-0 pr-6">
              <p className="text-sm text-gray-600">Material Code</p>
              {isEditing ? (
                <input
                  type="text"
                  value={product.code}
                  onChange={(e) => handleInputChange('order', `products.${index}.code`, e.target.value)}
                  className="border rounded p-1 w-full"
                />
              ) : (
                <p 
                  className="text-sm text-[#1906C4] font-medium underline cursor-pointer" 
                  onClick={() => navigateToBom(product.code)}
                >
                  {product.code}
                </p>
              )}
              <p className="text-xs text-blue-400 italic">
                Click here to view BOM details
              </p>
            </div>
            <div className="pl-4 pr-6">
              <p className="text-sm text-gray-600">Material Description</p>
              {isEditing ? (
                <input
                  type="text"
                  value={product.name}
                  onChange={(e) => handleInputChange('order', `products.${index}.name`, e.target.value)}
                  className="border rounded p-1 w-full"
                />
              ) : (
                <p className="text-sm text-[#3D404A]">{product.name}</p>
              )}
            </div>
            <div className="pl-4 pr-6">
              <p className="text-sm text-gray-600">Watt Peak</p>
              {isEditing ? (
                <input
                  type="text"
                  value={product.wattPeak}
                  onChange={(e) => handleInputChange('order', `products.${index}.wattPeak`, e.target.value)}
                  className="border rounded p-1 w-full"
                />
              ) : (
                <p className="text-sm text-gray-600">{product.wattPeak}</p>
              )}
            </div>
            <div className="pl-4 pr-6">
              <p className="text-sm text-gray-600">Quantity</p>
              {isEditing ? (
                <input
                  type="number"
                  value={product.quantity}
                  onChange={(e) => handleInputChange('order', `products.${index}.quantity`, Number(e.target.value))}
                  className="border rounded p-1 w-full"
                />
              ) : (
                <p className="text-sm text-gray-600">{product.quantity}</p>
              )}
            </div>
            <div className="pl-4 pr-6">
              <p className="text-sm text-gray-600">Sales per price wp</p>
              {isEditing ? (
                <input
                  type="number"
                  value={product.pricePerWp}
                  onChange={(e) => handleInputChange('order', `products.${index}.pricePerWp`, Number(e.target.value))}
                  className="border rounded p-1 w-full"
                />
              ) : (
                <p className="text-sm text-gray-600">{product.pricePerWp}</p>
              )}
            </div>
            <div className="pl-4 pr-6">
              <p className="text-sm text-gray-600">Total Value</p>
              <p className="text-sm text-gray-600">₹{product.totalValue.toLocaleString("en-IN")}</p>
              {isEditing && (
                <button 
                  onClick={() => handleRemoveLineItem(index)}
                  className="mt-2 px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {orderData.splitOrders.length > 0 && 
        <SubOrdersDashboard subOrders={orderData.splitOrders}></SubOrdersDashboard>
      }

      {/* Delivery Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <h3 className="font-medium text-blue-800 mb-4">Delivery Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-gray-500">Incoterm</div>
            {isEditing ? (
              <input
                type="text"
                value={editData?.delivery.incoterm || ""}
                onChange={(e) => handleInputChange('delivery', 'incoterm', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{orderData.incoterms}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">Ship From</div>
            {isEditing ? (
              <input
                type="text"
                value={editData?.delivery.shipFrom || ""}
                onChange={(e) => handleInputChange('delivery', 'shipFrom', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{orderData.ship_from}</div>
            )}
          </div>
          <div>
            <div className="text-gray-500">Ship To</div>
            {isEditing ? (
              <input
                type="text"
                value={editData?.delivery.shipTo || ""}
                onChange={(e) => handleInputChange('delivery', 'shipTo', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{orderData.ship_to}</div>
            )}
          </div>
        </div>
      </div>

      {/* Payment Details */}
      <div className="bg-white rounded-md shadow-sm p-4">
        <h2 className="text-sm font-medium text-[#0080F7] mb-4">
          Payment Details
        </h2>

        <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
          <div className="pl-0 pr-6">
            <p className="text-sm text-gray-600">Payment term</p>
            {isEditing ? (
              <input
                type="text"
                value={editData?.payment.term || ""}
                onChange={(e) => handleInputChange('payment', 'term', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <p className="text-sm text-[#3D404A]">{orderData.payment_term_cost}</p>
            )}
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Billed to</p>
            {isEditing ? (
              <input
                type="text"
                value={editData?.payment.billedTo || ""}
                onChange={(e) => handleInputChange('payment', 'billedTo', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <p className="text-sm text-[#3D404A]">{orderData.opportunity.account.bill_to_name}</p>
            )}
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Total Order amount</p>
            {isEditing ? (
              <span className="font-bold text-gray-900 text-lg">
                ₹{editData?.payment.totalAmount.toLocaleString("en-IN")}
              </span>
            ) : (
              <p className="text-sm text-gray-600"> ₹{Number(orderData.total_price).toLocaleString("en-IN")}</p>
            )}
          </div>
        </div>

        {/* Totals */}
        <div className="mt-4 border-t pt-4 text-sm">
          <div className="flex justify-between py-1">
            <span className="font-medium text-gray-600">Total order amount</span>
            {isEditing ? (
              <span className="font-bold text-gray-900 text-lg">
                ₹{editData?.payment.totalAmount.toLocaleString("en-IN")}
              </span>
            ) : (
              <span className="font-bold text-gray-900 text-lg">
                ₹{Number(orderData.total_price).toLocaleString("en-IN")}
              </span>
            )}
          </div>

          <div className="flex justify-between py-1">
            <span className="font-medium text-gray-600">Received amount</span>
            {isEditing ? (
              <input
                type="number"
                value={editData?.payment.received || 0}
                onChange={(e) => handleInputChange('payment', 'received', Number(e.target.value))}
                className="border rounded p-1 w-40 text-right"
              />
            ) : (
              <span className="font-bold bg-gray-100 px-2 py-0.5 rounded">
                ₹{editData?.payment.received.toLocaleString("en-IN")}
              </span>
            )}
          </div>

          <div className="flex justify-between py-1">
            <span className="font-medium text-gray-600">Pending amount</span>
            <span className="font-bold text-blue-600 underline cursor-pointer">
              ₹{(Number(orderData.total_price) - 0).toLocaleString("en-IN")}
            </span>
          </div>

          {/*


          <div className="border-t border-gray-200 my-6"></div>

          <h3 className="font-medium text-blue-800 mb-4">Payment Document</h3>

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center bg-[#F9F9F9] hover:border-gray-400 transition-colors duration-200 cursor-pointer w-[80%] h-32 flex flex-col items-center justify-center">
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

          {showExtractedData && extractedData && (
            <div className="mt-6 bg-white p-4 rounded shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium text-blue-800">Extracted Data</h3>
                
                {!isEditingExtracted ? (
                  <button
                    onClick={() => setIsEditingExtracted(true)}
                    className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50"
                  >
                    Edit Extracted Data
                  </button>
                ) : (
                  <div className="flex gap-2">
                   {/*
                    <button
                      onClick={handleExtractedSave}
                      className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700"
                    >
                      Save Extracted Data
                    </button>
                    }
                    <button
                      onClick={handleExtractedCancel}
                      className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              <div className="flex gap-8 text-sm">
                <div className="flex-1 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 font-medium">Payment Type</span>
                    {isEditingExtracted ? (
                      <input
                        type="text"
                        value={editExtractedData?.paymentType || ""}
                        onChange={(e) => handleExtractedChange("paymentType", e.target.value)}
                        className="border rounded p-1 w-40 text-right"
                      />
                    ) : (
                      <span>{extractedData?.paymentType || editExtractedData?.paymentType}</span>
                    )}
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 font-medium">LC Number</span>
                    {isEditingExtracted ? (
                      <input
                        type="text"
                        value={editExtractedData?.lcNumber || ""}
                        onChange={(e) => handleExtractedChange("lcNumber", e.target.value)}
                        className="border rounded p-1 w-40 text-right"
                      />
                    ) : (
                      <span>{extractedData?.lcNumber || editExtractedData?.lcNumber}</span>
                    )}
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 font-medium">Date of Issue</span>
                    {isEditingExtracted ? (
                      <input
                        type="date"
                        value={editExtractedData?.dateOfIssue || ""}
                        onChange={(e) => handleExtractedChange("dateOfIssue", e.target.value)}
                        className="border rounded p-1 w-40 text-right"
                      />
                    ) : (
                      <span>{extractedData?.dateOfIssue || editExtractedData?.dateOfIssue}</span>
                    )}
                  </div>
                </div>

                <div className="w-px bg-gray-300"></div>

                <div className="flex-1 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 font-medium">Amount</span>
                    {isEditingExtracted ? (
                      <input
                        type="number"
                        value={editExtractedData?.amount || ""}
                        onChange={(e) => handleExtractedChange("amount", e.target.value)}
                        className="border rounded p-1 w-40 text-right"
                      />
                    ) : (
                      <span>₹{extractedData?.amount || editExtractedData?.amount}</span>
                    )}
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 font-medium">Latest Shipment Date</span>
                    {isEditingExtracted ? (
                      <input
                        type="date"
                        value={editExtractedData?.latestShipmentDate || ""}
                        onChange={(e) => handleExtractedChange("latestShipmentDate", e.target.value)}
                        className="border rounded p-1 w-40 text-right"
                      />
                    ) : (
                      <span>{extractedData?.latestShipmentDate || editExtractedData?.latestShipmentDate}</span>
                    )}
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 font-medium">Pending Amount</span>
                    {isEditingExtracted ? (
                      <input
                        type="number"
                        value={editExtractedData?.pendingAmount || ""}
                        onChange={(e) => handleExtractedChange("pendingAmount", e.target.value)}
                        className="border rounded p-1 w-40 text-right"
                      />
                    ) : (
                      <span className="font-semibold text-red-500">
                        ₹{extractedData?.pendingAmount?.toLocaleString("en-IN") || editExtractedData?.pendingAmount?.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                {approvalRequested ? (
                  <div className="p-3 rounded bg-green-50 border border-green-200 text-green-700 w-full text-center">
                    ✅ Approval request has been sent successfully and is pending review.
                  </div>
                ) : (
                  <>
                    <button
                      onClick={handleSendRequestForApproval}
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                    >
                      Send Request for Approval
                    </button>
                    <button
                      onClick={() => setShowExtractedData(false)}
                      className="px-4 py-2 text-sm font-medium border rounded text-gray-600 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

        
          {paymentApprovals.map((approval) => (
            <div key={approval.id} className="p-4 rounded-md space-y-4">
              {approval.details?.extractedData && (
                <div className="mt-2 border-t pt-3 text-sm text-gray-700">
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      approval.status === "Pending"
                        ? "bg-yellow-100 text-yellow-700"
                        : approval.status === "Approved"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {approval.status}
                  </span>
                  <div className="flex gap-8">
                    <div className="flex-1 space-y-3">
                      {["paymentType", "lcNumber", "dateOfIssue"].map((field) => (
                       
              <div key={field} className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">
                  {field
                    .replace(/([A-Z])/g, " $1")
                    .replace(/^./, (str) => str.toUpperCase())}
                </span>
                <span>{approval.details.extractedData[field]}</span>
                
              </div>
            ))}
          </div>

          <div className="w-px bg-gray-300"></div>

          <div className="flex-1 space-y-3">
         {["amount", "latestShipmentDate", "pendingAmount"].map((field) => {
  const value = approval.details.extractedData[field];
  if (field === "pendingAmount" && value === undefined) return null;

  return (
    <div key={field} className="flex justify-between items-center">
      <span className="text-gray-500 font-medium">
        {field
          .replace(/([A-Z])/g, " $1")
          .replace(/^./, (str) => str.toUpperCase())}
      </span>
      <span
        className={field === "pendingAmount" ? "font-semibold text-red-500" : ""}
      >
        {field === "amount" || field === "pendingAmount"
          ? `₹${value}`
          : value}
      </span>
    </div>
  );
})}

          </div>
        </div>
      </div>
    )}
  </div>
))}  




           */}

        </div>
      </div>

      {/*<div className="flex justify-between py-1">
        <ActivityTimeline items={items} newestAtBottom className="bg-white p-4"/>
      </div>*/}

      {showModal && (
        <OrderSplitModal
          orderId={orderData.quote_Id}
          customerName={orderData.opportunity.account.account_name}
          salesPerson={orderData?.opportunity?.opportunity_owner} 
          orderDate="2023-08-15"
          originalMaterials={orderData.lineItems.map((v) => {
            return {
              materialCode: v.material_code,
              quantity: v.quantity,
              grand_total: orderData.grand_total,
              pricePerWp: v.sales_price_per_wp,
            };
          })}
          onClose={() => setShowModal(false)} 
          accountInfo={account}
          isOpen={showModal} 
        />
      )}
    </div>
  );
}