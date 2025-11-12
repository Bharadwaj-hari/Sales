import { useState, useEffect ,useRef} from "react";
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
import { useActivityStore } from "../store/activity.store";
import Activity from "../../src/assets/Activity.png"
import Comment from "../../src/assets/Comment.png"
import _ from "lodash";
import axios from "axios";
import { useProformaInvoiceStore } from "../store/performaInvoice.store";

interface Product {
  code: string;
  name: string;
  wattPeak: string;
  quantity: number;
  pricePerWp: number;
  totalValue: number;
  materialDescription: string;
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

function transformOrder(master: any,prices: any[] = []): OrderData {
  const products = master.lineItems.map((item: any) => {
    const productCode = item?.material_code || "N/A";
    const productName = master.quote_name || "N/A";
     const matchedPrice = prices.find(p => p.material.toLowerCase() === productCode.toLowerCase());
        console.log('prices', matchedPrice);
    //const wattPeak = master.total_watt_peak_order ? `${master.total_watt_peak_order} Wp` : "N/A";
    const wattPeak =  item?.wattPeak;
     const materialDescription = item?.material_description || "N/A";
    console.log('wattPeak',wattPeak);
    const quantity = Number(item?.quantity) || 0;
    const pricePerWp = Number(item?.sales_price_per_wp) || 0;
    const totalValue = quantity * pricePerWp;

    return {
      code: productCode,
      name: productName,
      wattPeak: wattPeak,
      quantity: quantity,
      pricePerWp: pricePerWp,
      totalValue: totalValue,
      materialDescription: materialDescription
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
const [account, setAccount] = useState({
  salesOffices: [],
  salesGroups: [],
  soldToParties: [],
  billToParties: [],
  shipToParties: [],
  paymentTerms: [],
  salesPerson: ""
});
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
  const [comment, setComment] = useState("");
  
  const [orderDataTransformed, setOrderDataTransformed] = useState<OrderData | null>(null);
  const [editData, setEditData] = useState<OrderData | null>(null);
  const [originalTotal, setOriginalTotal] = useState<number | null>(null);
  const [lineItemChanged, setLineItemChanged] = useState(false);
  const [totalValueChanged, setTotalValueChanged] = useState(false);
  const [approvalRequests, setApprovalRequests] = useState<any[]>([]);
  const { approvals, loading, fetchApprovals,fetchPrices,prices } = useApprovalStore();
    const { activities, fetchActivities, addActivity } = useActivityStore();
    const [processedSuborders, setProcessedSuborders] = useState<Set<string>>(new Set());
    const lastProcessedCount = useRef(0);
    const  {createInvoice}  = useProformaInvoiceStore();

  useEffect(() => {
    if (id) getDataPerOrder(id);
  }, [id, showModal]);

  useEffect(() => {
  if (orderData?.opportunity?.opportunity_id) {
    fetchActivities(orderData.opportunity.opportunity_id);
  }
}, [orderData?.opportunity?.opportunity_id, fetchActivities]);

  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);


  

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

  console.log('activities',activities);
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

 

   const addActivityComment = async (activityName: string, comment: string,soNumber: string,splitOrderId?: string) => {
       if (!orderData?.opportunity?.opportunity_id || !user?.id) return;
        const latestSubOrder = orderData.splitOrders[orderData.splitOrders.length - 1];
    try {
      await addActivity({
        activityUserId: user.id,
        activityName,
         comment: `SO Number: ${soNumber} created` ,
        relationId: orderData.opportunity.opportunity_id,
      });

         if (splitOrderId) {
      await addActivity({
        activityUserId: user.id,
        activityName,
        comment: `SO Number: ${soNumber} created`,
        relationId: splitOrderId, // This will make it appear in suborder details
      });
    }
      fetchActivities(orderData.opportunity.opportunity_id);
    } catch (err) {
      console.error("Failed to add activity comment:", err);
    }
  };



 
 const paymentApprovals = approvals
  .filter(a => a.orderId === orderDataTransformed?.order.id && a.requestType === "PAYMENT")
  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

const latestApproval = paymentApprovals[0]; // Most recent


  useEffect(() => {
    if (orderData) {
      const output = transformOrder(orderData,prices);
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



  const navigateToBom = (material_id: string) => {
    navigate('/bom/' + material_id);
  };

  const handleEdit = () => {
    setEditData(orderDataTransformed);
    setOriginalTotal(orderDataTransformed?.order.totalValue || 0);
    setIsEditing(true);
  };

/*const handleSave = async () => {
  if (editData) {
    setOrderDataTransformed(editData);
    setIsEditing(false);

    let requestType: string | null = null;

    if (totalValueChanged) requestType = "PRICE CHANGE";
    if (lineItemChanged) requestType = "LINE ITEM";

    // ✅ Always create MAIN ORDER approval when saving
    try {
      await sendApprovalRequest({
        opportunityId: orderData.opportunity.opportunity_id, 
        requestType: requestType || "MAIN ORDER",
        requestedBy: user.id,
        status: "Pending",
        customer: editData.order.customer,
        orderAmount: editData.order.totalValue.toString(),
        orderId: editData.order.id,
        details: editData,
      });
console.log('Sending approval request with type:', requestType || "MAIN ORDER");
      toast.success(`${requestType || "MAIN ORDER"} approval request created!`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to send approval request");
    }

    setLineItemChanged(false);
    setTotalValueChanged(false);
    setOriginalTotal(null);
  }
};*/

console.log('orderData',orderData);

const hasChanges = () => {
  if (!editData || !orderDataTransformed) return false;

  // Check tracked flags
  if (lineItemChanged || totalValueChanged) return true;

  // Deep compare original vs edited
  return !_.isEqual(editData, orderDataTransformed);
};



const handleSave = async () => {
  if (!editData) return;

  // ✅ Check if any changes exist
  if (!hasChanges()) {
    toast.warning("No changes detected. Approval not created.");
    setIsEditing(false);
    return;
  }

  // Update local state
  setOrderDataTransformed(editData);
  setIsEditing(false);

  try {
    const mainLineItem = orderData?.lineItems?.[0] || {};

    const extraDetails = {
      opportunity_owner: orderData?.opportunity?.opportunity_owner || null,
      requested_delivery_date: orderData?.requested_delivery_date || null,
      quantity: mainLineItem?.quantity || null,
      total_price: orderData?.total_price || null,
      ship_from: editData?.delivery.shipFrom || null,
      quote_Id: orderData?.quote_Id || null,
      bill_to_zip: orderData?.opportunity?.bill_to_zip || null,
      material_code: mainLineItem?.material_code || null,
      sales_price_per_wp: mainLineItem?.sales_price_per_wp || null,
      incoterms: editData?.delivery.incoterm || null,
      shipTo: editData?.delivery.shipTo || "",
    };

    await sendApprovalRequest({
      opportunityId: orderData.opportunity.opportunity_id,
      requestType: "MAIN ORDER", // ✅ Always MAIN ORDER for any change
      requestedBy: user.id,
      status: "Pending",
      customer: editData.order.customer,
      orderAmount: editData.order.totalValue.toString(),
      orderId: editData.order.id,
      details: {
        editedOrder: editData,
        ...extraDetails,
      },
    });

    toast.success("MAIN ORDER approval request created!");
  } catch (error: any) {
    toast.error(error.response?.data?.message || "Failed to send approval request");
  }

  // Reset flags
  setLineItemChanged(false);
  setTotalValueChanged(false);
  setOriginalTotal(null);
};



  const handleCancel = () => {
    setEditData(orderDataTransformed);
    setIsEditing(false);
    setLineItemChanged(false);
    setTotalValueChanged(false);
    setOriginalTotal(null);
    toast.info("Changes discarded");
  };

    const handleSend = async () => {
      if (!comment.trim()) return;
      try {
        const newActivity = await addActivity({
          activityUserId: user.id,
          activityName: "Comment Added",
          comment,
          relationId: orderData.opportunity.opportunity_id,
        });
        fetchActivities(orderData.opportunity.opportunity_id).then((res) => {
          console.log("Updated activities:", res);
        });
        setComment("");
      } catch (err) {
        console.error("Failed to add comment:", err);
        toast.error("Failed to add comment");
      }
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


const handleGenerateProformaInvoice = async () => {
  try {
    // Collect product details from the main order
    const productDetails = orderData?.lineItems.map((item: any) => {
      return {
        materialCode: item.material_code,
        materialDescription: item.material_description || '',
        wattPeak: item.wattPeak || '',
        quantity: Number(item.quantity) || 0,
        pricePerWp: Number(item.sales_price_per_wp) || 0,
        totalValue: (Number(item.quantity) || 0) * (Number(item.sales_price_per_wp) || 0),
        salesOrderItem: "000010", // Default sales order item for main orders
        reason: "",
        isNew: false,
        CRDD: orderData?.requested_delivery_date
      };
    }) || [];

    // Get shipTo party details from account information
    const shipToParty = account?.shipToParties?.[0] || {
      name: orderData?.opportunity?.account?.ship_to_name || '',
      street: orderData?.opportunity?.account?.ship_to_street || '',
      city: orderData?.opportunity?.account?.ship_to_city || '',
      postalCode: orderData?.opportunity?.account?.ship_to_zip || '',
      region: orderData?.opportunity?.account?.ship_to_state || '',
      country: orderData?.opportunity?.account?.ship_to_country || 'IN',
      telephone: orderData?.opportunity?.account?.telephone || '',
      email: orderData?.opportunity?.account?.email || ''
    };

    // Clean up shipToParty - remove unnecessary properties
    const cleanShipToParty = {
      name: shipToParty.name,
      street: shipToParty.street,
      city: shipToParty.city,
      postalCode: shipToParty.postalCode,
      region: shipToParty.region,
      country: shipToParty.country,
      telephone: shipToParty.telephone,
      email: shipToParty.email
    };

    const payload = {
      opportunityId: orderData?.opportunity?.opportunity_id,
      splitOrderId: null,
      invoiceData: {}, // Keep existing structure
      productDetails: productDetails,
      shipToParty: cleanShipToParty,
      // Remove soldToPartyDetails and soldToParty since backend handles it
      createdBy: user.id,
    };

    console.log("Sending Main Order Proforma Invoice Payload:", payload);

    const response = await createInvoice(payload);

    if (response) {
      console.log("Created Invoice:", response);
      navigate(`/performa-invoice/${response.id}`);
    }
  } catch (error) {
    console.error("❌ Failed to create Proforma Invoice:", error);
    alert("Error creating Proforma Invoice. Check console for details.");
  }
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
          
         <div className="flex items-center gap-3">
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
      <h3 className="font-medium text-[#0080F7]">Order Details</h3>
    </div>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <button 
                  onClick={handleSave}
                  className="px-3 py-1 text-sm bg-[#0080F7] text-white rounded hover:bg-[#1177FF]"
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
              onClick={handleGenerateProformaInvoice}
               className="px-3 py-1 text-sm border rounded text-[#1177FF] border-[#1177FF]"
              >
                Generate Perfoma Invoice
              </button>
                <button className="px-4 py-2 text-sm font-medium text-white bg-[#1177FF] rounded hover:bg-blue-700" onClick={() => setShowModal(true)}>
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
            <p className="text-sm text-[#3D404A]">{orderData.opportunity.account.account_name}({(orderData.opportunity.account.sap_id)})</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Quantity</p>
            <p className="text-sm text-gray-600">{orderData.lineItems[0]?.quantity}</p>
          </div>
          <div className="pl-4 pr-6">
            <p className="text-sm text-gray-600">Total Value</p>
             <p className="text-sm text-gray-600">₹{orderData.total_price}</p>
            {/*isEditing ? (
              <input
                type="text"
                value={editData?.order.totalValue || 0}
                onChange={(e) => handleInputChange('order', 'totalValue', e.target.value)}
                disabled={lineItemChanged}
                className={`border rounded p-1 w-full ${lineItemChanged ? "bg-gray-100 cursor-not-allowed" : ""}`}
              />
            ) : (
              <p className="text-sm text-gray-600">₹{orderData.total_price}</p>
            )*/}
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
            <p className="text-sm text-gray-600">{orderData.opportunity.opportunity_owner}({orderData.opportunity.salesPersonCode})</p>
          </div>
        </div>
      </div>

      {/* Product Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-[#0080F7]">Product Details</h3>

        </div>

        {editData?.order.products.map((product, index) => (
          <div key={index} className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1 p-3 ">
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
                  value={product.materialDescription}
                  onChange={(e) => handleInputChange('order', `products.${index}.name`, e.target.value)}
                  className="border rounded p-1 w-full"
                />
              ) : (
                <p className="text-sm text-[#3D404A]">{product.materialDescription}</p>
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
            {/*<div className="pl-4 pr-6">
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
            </div>*/}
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
            {/*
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
             */}

          </div>
        ))}
      </div>

      {orderData.splitOrders.length > 0 && 
        <SubOrdersDashboard 
  subOrders={orderData?.splitOrders || []} 
  masterStatus={orderData?.status}
  approvals={orderData?.approvals}
/>

      }

      {/* Delivery Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <h3 className="font-medium text-[#0080F7]">Delivery Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-[#3D404A] font-normal">Incoterm</div>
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
            <div className="text-[#3D404A] font-normal">Ship From</div>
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
            <div className="text-[#3D404A] font-normal">Ship To</div>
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
        <h2 className="font-medium text-[#0080F7]">
          Payment Details
        </h2>

        <div className="flex divide-x divide-gray-300 rounded-md mb-4 ml-1">
          <div className="pl-0 pr-6">
            <p className="text-[#3D404A] font-normal">Payment term</p>
            {isEditing ? (
              <input
                type="text"
                value={editData?.payment.term || ""}
                onChange={(e) => handleInputChange('payment', 'term', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <p className="text-sm text-[#3D404A]">{orderData.payment_term}</p>
            )}
          </div>
          <div className="pl-4 pr-6">
            <p className="text-[#3D404A] font-normal">Billed to</p>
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
            <p className="text-[#3D404A] font-normal">Total Order amount</p>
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
       
      </div>

       <div className="bg-white rounded-md shadow-sm p-4">
     {/* Header */}
     <div className="flex items-center gap-2 mb-4">
       <img src={Activity} alt="Activity Icon" className="w-5 h-5" />
       <h2 className="font-medium text-[#252C32] text-lg">Activity</h2>
     </div>
   
     {/* Activity List */}
     <div className="space-y-4 bg-[#FFFFFF]">
       {activities?.filter(Boolean).map((act) => {
         const userEmail = act?.user?.email || "Unknown User";
         let displayName = userEmail.includes("@") ? userEmail.split("@")[0] : userEmail;
         displayName = displayName.charAt(0).toUpperCase() + displayName.slice(1);
   
         return (
           <div key={act?.id} className="flex items-start justify-between gap-3 relative">
             <div className="flex items-start gap-3 flex-1">
               <div className="rounded-full p-2 mt-1 z-10">
                <img src={Comment}/>
               </div>
               <div className="font-medium text-[#6B757E] text-[17px]">
                 <span className="text-[#000000] mr-2">{displayName}:</span>
                 {act?.comment || act?.activityName || "No comment"}
               </div>
             </div>
   
             <div className="text-xs text-gray-500 whitespace-nowrap">
               {act?.dateTime
                 ? (() => {
                     const date = new Date(act.dateTime);
                     const day = String(date.getDate()).padStart(2, "0");
                     const month = String(date.getMonth() + 1).padStart(2, "0");
                     const year = date.getFullYear();
                     return `${day}/${month}/${year}`;
                   })()
                 : "No date"}
             </div>
           </div>
         );
       })}
     </div>
   
     {/* Comment Input */}
     <div className="mt-6 pt-4  border-gray-200">
      
       <div className="flex gap-2">
         <input
           type="text"
           value={comment}
           onChange={(e) => setComment(e.target.value)}
           placeholder="Type your comment..."
           className="flex-1 border border-gray-300 bg-[#F6F6F6] rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
         />
         <button
           onClick={handleSend}
           className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
         >
           Send
         </button>
       </div>
     </div>
   </div>
   

      {/*<div className="flex justify-between py-1">
        <ActivityTimeline items={items} newestAtBottom className="bg-white p-4"/>
      </div>*/}

      {showModal && (
  <>
    {/* Backdrop overlay */}
    <div
       className="fixed inset-0 bg-gray bg-opacity-200 z-10"
      onClick={() => setShowModal(false)}
    ></div>

    {/* Modal */}
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
        <button
          onClick={() => setShowModal(false)}
          className="absolute top-3 right-3 text-gray-600 hover:text-gray-800"
        >
          X
        </button>

        <OrderSplitModal
          orderId={orderData.quote_Id}
          customerName={orderData.opportunity.account.account_name}
          salesPerson={orderData?.opportunity?.opportunity_owner}
          orderDate={new Date().toLocaleDateString("en-GB").replace(/\//g, "-")}  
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
            onSuborderCreated={(soNumber: string, splitOrderId: string) => {
          addActivityComment(
            "Suborder Created",
           // `Suborder Sales Order ${suborderId} has been created.`
           "Suborder Sales Order",
      soNumber,
      splitOrderId
          );
          setShowModal(false);
        }}
        />
      </div>
    </div>
  </>
)}

    </div>
  );
}