import { useState, useEffect } from "react";
import Stepper from "../components/common/Stepper/Stepper";
import { toast } from "react-toastify";
import { useAuthStore } from "../store/auth.store";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useDocumentStore } from "../store/document.store";
import { useApprovalStore } from "../store/approval.store";
import { useSalesStore } from "../store/sales.store";
import { ContactsOutlined } from "@mui/icons-material";
import SalesTable from "./Orderlist";
import { useActivityStore } from "../store/activity.store";
import ShipmentDropdown from "./modals/shippment.modal";
import { createDo } from "Service/sales.service";


interface Product {
  code: string;
  name: string;
  wattPeak: string;
  quantity: number;
   oldQuantity?: number;
  pricePerWp: number;
  totalValue: number;
  reason?: string;
}

interface SubOrderData {
  subOrder: {
    soNumber: string;
    id: string;
    customer: string;
    orderDate: string;
    totalValue: number;
    products: Product[];
    requestedDeliveryDate: string;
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

interface Approval {
  id: string;
  orderSplitId: string;
  requestType: string;
  requestedBy: string;
  status: string;
  customer: string;
  orderAmount: string | number;
  createdAt: string; // timestamp
}



function transformOrder(master: any, sub: any): SubOrderData {
  // Get materials from subOrder or use lineItems from master
  const materials = sub.materials || master.lineItems || [];

  // Transform materials into products
  const products = materials.map((material: any) => {
    const productCode = material?.materialCode || "200100093050";
    const productName = material?.name || master.module_type || "M10";
    const wattPeak = material?.wattPeak || (master.total_watt_peak_order ? `${master.total_watt_peak_order} kW` : "8134.16 kW");

    const quantity = material?.quantity || Number(material?.quantity) || 0;
    const pricePerWp = material?.pricePerWp || Number(material?.sales_price_per_wp) || 0;
    const totalValue = material?.totalValue || (quantity * pricePerWp);

    return {
      code: productCode,
      name: productName,
      wattPeak: wattPeak,
      quantity: quantity,
      pricePerWp: pricePerWp,
      totalValue: totalValue
    };
  });

  // Calculate total value of all products
  const totalValue = products.reduce((sum: number, product: Product) => sum + product.totalValue, 0);

  return {
    subOrder: {
      id: sub.soNumber || "N/A",
      customer: master.opportunity?.account?.account_name || "Shashank",
      orderDate: master.document_date || "2025-08-26",
      totalValue: totalValue,
      products: products,
      requestedDeliveryDate: sub.requestedDeliveryDate || master.requested_delivery_date || "",
    },
    masterOrder: {
      id: master.quote_Id || "2345619",
      customer: master.opportunity?.account?.account_name || "Shashank",
      orderDate: master.document_date || "2025-08-26",
      product: `${master.module_type} (${products[0]?.code || "N/A"})`,
      quantity: Number(master.lineItems?.[0]?.quantity) || 18878,
      totalValue: Number(master.total_price) || 97609920,
    },
    delivery: {
      incoterm: master.incoterms || "CIF",
      shipFrom: sub.shipFrom || master.ship_from || "Kolkata",
      shipTo: sub.shipTo || master.ship_to || "East India",
    },
    payment: {
      term: sub.paymentTerm || master.payment_term_cost || "Z002",
      billedTo: sub.billTo || master.opportunity?.account?.bill_to_name || "Darshan",
      type: "LC", // Default value
      lcNumber: "0997877657", // Default value
      validity: "09/12/2025", // Default value
      totalAmount: totalValue,
      received: 0, // Default value
    },
  };
}

export default function SubOrderFullDetails() {
  const { uploadFile, uploading, extractedData, updateExtractedData } = useDocumentStore();
  const [isEditing, setIsEditing] = useState(false);
  const selectedOrder = useSalesStore((state) => state.orderSelected);
  const getSalesOrderDetails = useSalesStore((state) => state.getDataPerOrder);
  const [isLoading, setIsLoading] = useState(false);
  const [showExtractedData, setShowExtractedData] = useState(false);
  const user = useAuthStore((state) => state.user);
  const { id: orderSplitId } = useParams<{ id: string }>();
  const [isEditingExtracted, setIsEditingExtracted] = useState(false);
  const [editExtractedData, setEditExtractedData] = useState<any>(null);
  const sendApprovalRequest = useApprovalStore((state) => state.sendApprovalRequest);
  const location = useLocation();
  const { splitId } = location.state || {};
  const [approvalRequested, setApprovalRequested] = useState(false);
  const [paymentApprovals, setPaymentApprovals] = useState<Approval[]>([]);
  const { approvals, fetchApprovals, loading: approvalsLoading } = useApprovalStore();
  const [subOrderData, setSubOrderData] = useState<SubOrderData | null>(null);
  const [editData, setEditData] = useState<SubOrderData | null>(null);
  const [originalTotal, setOriginalTotal] = useState<number | null>(null);
  const [lineItemChanged, setLineItemChanged] = useState(false);
  const [totalValueChanged, setTotalValueChanged] = useState(false);
   const { activities, fetchActivities, addActivity, loading } = useActivityStore();
  const [comment, setComment] = useState("");
const [selected, setSelected] = useState<string>("");

 const [showModal, setShowModal] = useState(false);

  const navigate = useNavigate()
  const navigateToBom = (material_id: string) => {
    navigate('/bom/' + material_id)
  }
console.log('activities',activities);
   useEffect(() => {
  if (orderSplitId) {
    console.log("Fetching activities for splitOrderId:", orderSplitId); // log the id
    fetchActivities(orderSplitId)
      .then((res) => {
        console.log("Fetched activities:", res); // log the fetched data
      })
      .catch((err) => {
        console.error("Error fetching activities:", err); // log errors if any
      });
  }
}, [orderSplitId, fetchActivities]);


 const handleSend = async () => {
  if (!comment.trim()) return;

  try {
    // Add the activity
    const newActivity = await addActivity({
      activityUserId: user.id,
      activityName: "Comment Added",
      comment,
      relationId: orderSplitId,
    });

    // Immediately update local state so UI reflects the change
    fetchActivities(orderSplitId).then((res) => {
      console.log("Updated activities:", res);
    });

    // OR directly append the new activity to the activities array in store
    // setActivities((prev) => [...prev, newActivity]); // if you have local state for activities

    setComment(""); // reset input
  } catch (err) {
    console.error("Failed to add comment:", err);
    toast.error("Failed to add comment");
  }
};


  useEffect(() => {
    const fetchOrderDetails = async () => {
      if (selectedOrder) {
        try {
          setIsLoading(true);
          await getSalesOrderDetails(selectedOrder.opportunity.opportunity_id);
        } catch (error: any) {
          toast.error(error.message);
        } finally {
          setIsLoading(false);
        }
      }
    };
    fetchOrderDetails();
  }, []);

  useEffect(() => {
    const loadApprovals = async () => {
      try {
        await fetchApprovals();
      } catch (error) {
        toast.error("Failed to fetch approvals");
      }
    };
    loadApprovals();
  }, []);



  useEffect(() => {
    // log subOrder for quick reference
    console.log(
      "Approvals subOrders:",
      approvals.map((a) => a.details?.subOrder)
    );

    /*if (approvals && orderSplitId) {
    const related = approvals.filter(
      (a) => a.orderSplitId === orderSplitId // match by splitId from params
    );*/


    if (approvals && orderSplitId) {
      const related = approvals.filter(
        (a) => a.requestType === "PAYMENT" && a.orderSplitId === splitId
      );

      console.log("All approvals:", approvals);
      console.log("Related approvals for split:", related);

      setPaymentApprovals(related);
    }

  }, [approvals, orderSplitId]);


  console.log('subOrderData', subOrderData);

  useEffect(() => {
    if (!extractedData) {
      setEditExtractedData({
        paymentType: "",
        lcNumber: "",
        dateOfIssue: "",
        amount: "",
        latestShipmentDate: "",
        pendingAmount: "",
      });
      setShowExtractedData(true); // show inputs even if extraction failed
    } else {
      setEditExtractedData(extractedData);
      setShowExtractedData(true);
    }
  }, [extractedData]);


  



  useEffect(() => {
    if (selectedOrder && splitId) {
      const currentSubOrder = selectedOrder.splitOrders.find((v: any) => v.id === splitId);

      if (currentSubOrder) {
        const output = transformOrder(selectedOrder, currentSubOrder);
        console.log('output', output);
        setSubOrderData(output);
        setEditData(output);
      } else {
        // toast.error("No suborder found for the given splitId");
      }
    }
  }, [selectedOrder, splitId]);

  // Handle edit button click
  const handleEdit = () => {
    setEditData(subOrderData);
    setOriginalTotal(subOrderData?.subOrder.totalValue || 0);
    setIsEditing(true);
  };


  // Handle save button click
  const handleSave = async () => {
    if (editData) {
      if (lineItemChanged && totalValueChanged) {
        toast.warn("⚠️ Only one type of request (Line Item OR Price Change) can be sent at a time.");
        return;
      }

      setSubOrderData(editData);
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
            orderSplitId,
            requestType,
            requestedBy: user.id,
            status: "Pending",
            customer: editData.subOrder.customer,
            orderAmount: editData.subOrder.totalValue.toString(),
            orderId: editData.subOrder.id,
            details: editData,
          });
          toast.success(`${requestType} approval request sent successfully!`);
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Failed to send approval request");
        }
      }

      // reset
      setLineItemChanged(false);
      setTotalValueChanged(false);
      setOriginalTotal(null);

      toast.success("Changes saved successfully!");
    }
  };

  // Handle cancel button click
  const handleCancel = () => {
    setEditData(subOrderData);
    setIsEditing(false);

    // 🔑 Reset change flags
    setLineItemChanged(false);
    setTotalValueChanged(false);
    setOriginalTotal(null);

    toast.info("Changes discarded");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length || !orderSplitId || !user?.id) return;
    const file = e.target.files[0];

    try {
      await uploadFile(file, orderSplitId, user.id);
      setShowExtractedData(true);
      toast.success("File uploaded successfully!");
    } catch (error) {
      toast.error("Failed to upload file");
      console.error("Upload error:", error);
    }
  };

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
        orderId: splitId,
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


  const handleExceptionApporval = async () => {

     
    const payload = {
      orderSplitId,
      requestType: "EXCEPTION",
      requestedBy: user.id,
      status: "Pending",
      customer: subOrderData.subOrder.customer,
      orderAmount: subOrderData.subOrder.totalValue.toString(),
      orderId: subOrderData.subOrder.id,
      details: {
         ...subOrderData
      },
    };

     try {
      await sendApprovalRequest(payload);
      setApprovalRequested(true);
      toast.success("Approval request sent successfully!");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to send approval request");
    }


  }

const handleCreateDispatchOrder = () => {
console.log("order id")
createDo(subOrderData.subOrder.id, selected);
  
} 


// handleCreateDispatchOrder
  const handleSendRequestForApproval = async () => {
    if (isEditingExtracted) {
      handleExtractedSave();
    }

    if (!orderSplitId || !user?.id || !subOrderData) {
      toast.error("Missing order or user information");
      return;
    }

    // Construct payload with required + edited extracted data
    // find the splitOrder matching the orderSplitId
    const currentSplitOrder = selectedOrder.splitOrders.find(
      (so) => so.id === orderSplitId
    );

    const payload = {
      orderSplitId,
      requestType: "PAYMENT",
      requestedBy: user.id,
      status: "Pending",
      customer: subOrderData.subOrder.customer,
      orderAmount: subOrderData.subOrder.totalValue.toString(),
      orderId: subOrderData.subOrder.id,
      details: {
        subOrder: {
          customer: subOrderData.subOrder.customer,
          orderDate: subOrderData.subOrder.orderDate,
          totalValue: subOrderData.subOrder.totalValue,
          quantity: subOrderData.subOrder.products.reduce((sum, p) => sum + p.quantity, 0),
          expectedDeliveryDate: subOrderData.subOrder.requestedDeliveryDate,
        },
        masterOrder: {
          opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
          customer: subOrderData.masterOrder.customer,
          salesPerson: currentSplitOrder?.salesPerson || "N/A", // ✅ use salesperson from splitOrder
          totalValue: subOrderData.masterOrder.totalValue,
          quantity: subOrderData.masterOrder.quantity,
          crdd: subOrderData.masterOrder.orderDate,
        },
        extractedData: editExtractedData || extractedData, // 🔹 include edited extracted data
      },
    };


    try {
      await sendApprovalRequest(payload);
      setApprovalRequested(true);
      toast.success("Approval request sent successfully!");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to send approval request");
    }
  };


  const handleInputChange = (section: keyof SubOrderData, field: string, value: any) => {
    setEditData(prev => {
      if (!prev) return prev;

      if (section === 'subOrder' && field === 'totalValue') {
        setTotalValueChanged(true);
      }

      if (section === 'subOrder' && field.startsWith('products.')) {
        const parts = field.split('.');
        const productIndex = parseInt(parts[1]);
        const productField = parts[2];

        const updatedProducts = [...prev.subOrder.products];
        updatedProducts[productIndex] = {
          ...updatedProducts[productIndex],
          [productField]: value
        };

        // Recalculate total value
        const totalValue = updatedProducts.reduce((sum, product) => sum + product.totalValue, 0);

        return {
          ...prev,
          subOrder: {
            ...prev.subOrder,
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
      wattPeak: "",
      oldQuantity: 0,
      quantity: 0,
      pricePerWp: 0,
      totalValue: 0,
      reason: "",
      isNew: true,
    };

    const updatedProducts = [...prev.subOrder.products, newProduct];
    const totalValue = updatedProducts.reduce((sum, p) => sum + p.totalValue, 0);

    return {
      ...prev,
      subOrder: {
        ...prev.subOrder,
        products: updatedProducts,
        totalValue,
      },
      payment: {
        ...prev.payment,
        totalAmount: totalValue,
      },
    };
  });
};


  const handleRemoveLineItem = (index: number) => {
    setLineItemChanged(true);
    setEditData(prev => {
      if (!prev) return prev;

      const updatedProducts = [...prev.subOrder.products];
      updatedProducts.splice(index, 1);

      const totalValue = updatedProducts.reduce((sum, product) => sum + product.totalValue, 0);

      return {
        ...prev,
        subOrder: {
          ...prev.subOrder,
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

  const isNonEmptyObject = (obj: any) =>
    obj && typeof obj === "object" && Object.values(obj).some(v => v !== "" && v !== null && v !== undefined);

  const handleSendAllApprovals = async () => {
    if (!orderSplitId || !user?.id || !subOrderData) {
      toast.error("Missing order or user information");
      return;
    }

    const requests: any[] = [];

    const finalExtractedData =
      editExtractedData && Object.keys(editExtractedData).length > 0
        ? editExtractedData
        : extractedData;

    // ✅ find the splitOrder matching the orderSplitId
    const currentSplitOrder = selectedOrder.splitOrders.find(
      (so) => so.id === orderSplitId
    );

    console.log('currentSplitOrder', currentSplitOrder);
    // ✅ Only push Payment request if mandatory fields are filled
    const paymentData = editExtractedData || extractedData;
    const hasPaymentData =
      paymentData &&
      (paymentData.lcNumber || paymentData.amount || paymentData.paymentType);

    if (hasPaymentData) {
      requests.push({
        orderSplitId,
        requestType: "PAYMENT",
        requestedBy: user.id,
        status: "Pending",
        customer: subOrderData.subOrder.customer,
        orderAmount: subOrderData.subOrder.totalValue.toString(),
        orderId: subOrderData.subOrder.id,
        details: {
          subOrder: {
            customer: subOrderData.subOrder.customer,
            orderDate: subOrderData.subOrder.orderDate,
            totalValue: subOrderData.subOrder.totalValue,
            quantity: subOrderData.subOrder.products.reduce((sum, p) => sum + p.quantity, 0),
            expectedDeliveryDate: subOrderData.subOrder.requestedDeliveryDate,
          },
          masterOrder: {
            opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
            customer: subOrderData.masterOrder.customer,
            salesPerson: currentSplitOrder?.salesPerson || "N/A",
            totalValue: subOrderData.masterOrder.totalValue,
            quantity: subOrderData.masterOrder.quantity,
            crdd: subOrderData.masterOrder.orderDate,
          },
          extractedData: finalExtractedData,
        },
      });
    }

    // ✅ LINE ITEM change
 if (lineItemChanged) {
  requests.push({
    orderSplitId,
    requestType: "LINE ITEM",
    requestedBy: user.id,
    status: "Pending",
    customer: subOrderData.subOrder.customer,
    orderAmount: subOrderData.subOrder.totalValue.toString(),
    orderId: subOrderData.subOrder.id,
    details: {
      subOrder: {
        ...subOrderData.subOrder,
        products: editData.subOrder.products,
        expectedDeliveryDate: subOrderData.subOrder.requestedDeliveryDate, // ✅ add expectedDeliveryDate
      },
      masterOrder: {
        ...subOrderData.masterOrder,
        opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A", // ✅ add opportunityId
        salesPerson: currentSplitOrder?.salesPerson || "N/A",              // ✅ add salesPerson
        crdd: subOrderData.masterOrder.orderDate,                          // ✅ add crdd
      },
       delivery: {
        shipFrom: subOrderData.delivery.shipFrom, // ✅ include shipFrom
        shipTo: subOrderData.delivery.shipTo,     // optional but useful
        incoterm: subOrderData.delivery.incoterm, // optional too
      },
    },
  });
}


    // ✅ PRICE CHANGE
    if (totalValueChanged) {
      requests.push({
        orderSplitId,
        requestType: "PRICE CHANGE",
        requestedBy: user.id,
        status: "Pending",
        customer: subOrderData.subOrder.customer,
        orderAmount: subOrderData.subOrder.totalValue.toString(),
        orderId: subOrderData.subOrder.id,
        details: subOrderData,
      });
    }

    if (requests.length === 0) {
      toast.warn("⚠️ No changes detected for approval");
      return;
    }

    try {
      for (const req of requests) {
        await sendApprovalRequest(req);
        toast.success(`${req.requestType} approval request sent!`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to send one or more approval requests");
    }
  };




  if (isLoading) {
    return <div className="p-6">Loading suborder details...</div>;
  }

  if (!subOrderData) {
    return <div className="p-6">No suborder data available</div>;
  }
 
  return (
    <div className="bg-[#f9f9f9] rounded-lg space-y-6 p-4">
      {/* Stepper */}
      <div className="bg-white p-4 shadow-sm rounded-md">
        <Stepper
          currentStep={1}
          steps={[
            { title: "Order Placed" },
            { title: "Order Approval" },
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
              </>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
          <div>
            <div className="text-gray-500">So Number</div>
            <div>{subOrderData.subOrder.id || "-"}</div>
          </div>
          <div>
            <div className="text-gray-500">Customer</div>
            <div>{subOrderData.subOrder.customer}</div>
          </div>
          <div>
            <div className="text-gray-500">Order date</div>
            <div>{subOrderData.subOrder.orderDate}</div>
          </div>
          <div>
            <div className="text-gray-500">Total Value</div>
            {isEditing ? (
              <input
                type="text"
                value={editData?.subOrder.totalValue}
                onChange={(e) => handleInputChange('subOrder', 'totalValue', e.target.value)}
                disabled={lineItemChanged}
                className={`border rounded p-1 w-full 
                  ${lineItemChanged ? "bg-gray-100 cursor-not-allowed" : ""}`}
              />
            ) : (
              <div>₹{subOrderData.subOrder.totalValue}</div>
            )}
          </div>
        </div>
      
       
        <h3 className="font-medium text-blue-800 mb-4 mt-4">Master Order Detail</h3>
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

       
      {/* Product Details */}
      <div className="bg-[#F3F3F3] p-4 rounded-md shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-blue-800">Product Details</h3>
            <button
              onClick={handleAddLineItem}
              disabled={totalValueChanged}
              className={`px-3 py-1 text-sm border rounded 
                ${totalValueChanged ? "bg-gray-200 text-gray-400 cursor-not-allowed" : "text-blue-600 hover:bg-blue-50"}`}
            >
              Add Line Item
            </button>
          
        </div>

    {editData?.subOrder.products.map((product, index) => (
  <div key={index} className="grid grid-cols-2 md:grid-cols-7 gap-6 text-sm mb-4 p-3 border rounded-md">
    <div>
      <div className="text-gray-500">Material Code</div>
    {(isEditing || product.isNew) ? (
  <input
    type="text"
    value={product.code}
    onChange={(e) => handleInputChange('subOrder', `products.${index}.code`, e.target.value)}
    className="border rounded p-1 w-full"
  />
) : (
  <div
    className="text-blue-600 underline cursor-pointer"
    onClick={() => navigateToBom(product.code as string)}
  >
    {product.code}
  </div>
)}

    </div>

    <div>
      <div className="text-gray-500">Product Name</div>
     {(isEditing || product.isNew) ? (
        <input
          type="text"
          value={product.name}
          onChange={(e) => handleInputChange('subOrder', `products.${index}.name`, e.target.value)}
          className="border rounded p-1 w-full"
        />
      ) : (
        <div>{product.name}</div>
      )}
    </div>

    <div>
      <div className="text-gray-500">Watt Peak</div>
     {(isEditing || product.isNew) ? (
        <input
          type="text"
          value={product.wattPeak}
          onChange={(e) => handleInputChange('subOrder', `products.${index}.wattPeak`, e.target.value)}
          className="border rounded p-1 w-full"
        />
      ) : (
        <div>{product.wattPeak}</div>
      )}
    </div>

    <div>
      <div className="text-gray-500">Quantity</div>
     {(isEditing || product.isNew) ? (
        <input
          type="number"
          value={product.quantity}
          onChange={(e) => handleInputChange('subOrder', `products.${index}.quantity`, Number(e.target.value))}
          className="border rounded p-1 w-full"
        />
      ) : (
        <div>{product.quantity}</div>
      )}
    </div>

    <div>
      <div className="text-gray-500">Price Per Wp</div>
     {(isEditing || product.isNew) ? (
        <input
          type="number"
          value={product.pricePerWp}
          onChange={(e) => handleInputChange('subOrder', `products.${index}.pricePerWp`, Number(e.target.value))}
          className="border rounded p-1 w-full"
        />
      ) : (
        <div>{product.pricePerWp}</div>
      )}
    </div>

    <div>
      <div className="text-gray-500">Reason for change</div>
    {(isEditing || product.isNew) ? (
        <input
          type="text"
          value={product.reason}
          onChange={(e) => handleInputChange('subOrder', `products.${index}.reason`, String(e.target.value))}
          className="border rounded p-1 w-full"
        />
      ) : (
        <div>{' '}</div>
      )}
    </div>

   {/*} <div className="flex items-center gap-2">
      <div>
        <div className="text-gray-500">Total Value</div>
        <div>₹{product.totalValue.toLocaleString("en-IN")}</div>
      </div>
      {isEditing && (
        <button
          onClick={() => handleRemoveLineItem(index)}
          className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
        >
          Remove
        </button>
      )}
    </div>*/}
  </div>
))}


        <div className="text-xs italic text-blue-400 mt-2">
          Click on product code to view BOM details
        </div>
      </div>

      {/* Master Order Detail */}
      

      {/* Delivery Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <h3 className="font-medium text-blue-800 mb-4">Delivery Details</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-sm">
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
              <div>{subOrderData.delivery.incoterm}</div>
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
              <div>{subOrderData.delivery.shipFrom}</div>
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
            <div></div>
          </div>
          <div>
            <div className="text-gray-500">Billed To</div>
            <div>{subOrderData.payment.billedTo}</div>
          </div>
          <div>
            <div className="text-gray-500">Payment Type</div>
            <div>{subOrderData.payment.type}</div>
          </div>
          <div>
            <div className="text-gray-500">LC/BC Number</div>
            <div>{subOrderData.payment.lcNumber}</div>
          </div>
          <div>
            <div className="text-gray-500">Validity date</div>
            <div>{subOrderData.payment.validity}</div>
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
                ₹{subOrderData.payment.totalAmount.toLocaleString("en-IN")}
              </span>
            )}
          </div>

          <div className="flex justify-between py-1">
            <span className="font-medium text-gray-600">Received amount</span>
            <span className="font-bold bg-gray-100 px-2 py-0.5 rounded">
              ₹{subOrderData.payment.received.toLocaleString("en-IN")}
            </span>
          </div>

          <div className="flex justify-between py-1">
            <span className="font-medium text-gray-600">Pending amount</span>
            <span className="font-bold text-blue-600 underline cursor-pointer">
              ₹{(subOrderData.payment.totalAmount - subOrderData.payment.received).toLocaleString("en-IN")}
            </span>
          </div>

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

          {showExtractedData && (
            <div className="mt-6 bg-white p-4 rounded shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium text-blue-800">Payment Details</h3>

                {isEditingExtracted ? (
                  <div className="flex gap-2">
                    <button
                      onClick={handleSendRequestForApproval}
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                    >
                      Send Request for Approval
                    </button>
                    <button
                      onClick={() => setIsEditingExtracted(false)}
                      className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  !approvalRequested && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => setIsEditingExtracted(true)}
                        className="px-3 py-1 text-sm border rounded text-blue-600 hover:bg-blue-50"
                      >
                        Edit
                      </button>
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
                    </div>
                  )
                )}
              </div>

              {/* Success message */}
              {approvalRequested && (
                <div className="p-3 rounded bg-green-50 border border-green-200 text-green-700 w-full text-center mb-4">
                  ✅ Approval request has been sent successfully and is pending review.
                </div>
              )}

              {/* Two column layout */}
              <div className="flex gap-8 text-sm">
                <div className="flex-1 space-y-3">
                  {/* Payment Type */}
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
                      <span>{editExtractedData?.paymentType || "—"}</span>
                    )}
                  </div>

                  {/* LC Number */}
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
                      <span>{editExtractedData?.lcNumber || "—"}</span>
                    )}
                  </div>

                  {/* Date of Issue */}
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
                      <span>{editExtractedData?.dateOfIssue || "—"}</span>
                    )}
                  </div>
                </div>

                <div className="w-px bg-gray-300"></div>

                <div className="flex-1 space-y-3">
                  {/* Amount */}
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
                      <span>₹{editExtractedData?.amount || "—"}</span>
                    )}
                  </div>

                  {/* Latest Shipment Date */}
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
                      <span>{editExtractedData?.latestShipmentDate || "—"}</span>
                    )}
                  </div>

                  {/* Pending Amount */}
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
                        ₹{editExtractedData?.pendingAmount || "—"}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}



          {/* Payment Approvals h */}

          {paymentApprovals.map((approval) => {
            const extracted = approval.details?.extractedData;
            console.log('extracted', extracted);

            // Flatten only required fields
            const extractedFields = extracted
              ? {
                paymentType: extracted.paymentType || '', // doc_type = LC
                lcNumber: extracted.lcNumber || '',
                dateOfIssue: extracted.dateOfIssue || '',
                amount: extracted.amount || '',
                latestShipmentDate: extracted.latestShipmentDate || '',
                pendingAmount: extracted.mandatory?.balance_amount?.value, // or another logic
              }
              : {};

            return (
              <div key={approval.id} className="p-4 rounded-md space-y-4">
                {extracted && (
                  <div className="mt-2 border-t pt-3 text-sm text-gray-700">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${approval.status === "Pending"
                          ? "bg-yellow-100 text-yellow-700"
                          : approval.status === "Approved"
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                    >
                      {approval.status}
                    </span>

                    <div className="flex gap-8">
                      {/* Left section */}
                      <div className="flex-1 space-y-3">
                        {["paymentType", "lcNumber", "dateOfIssue"].map((field) => (
                          <div
                            key={field}
                            className="flex justify-between items-center"
                          >
                            <span className="text-gray-500 font-medium">
                              {field
                                .replace(/([A-Z])/g, " $1")
                                .replace(/^./, (str) => str.toUpperCase())}
                            </span>
                            <span>{extractedFields[field]}</span>
                          </div>
                        ))}
                      </div>

                      {/* Divider */}
                      <div className="w-px bg-gray-300"></div>

                      {/* Right section */}
                      <div className="flex-1 space-y-3">
                        {["amount", "latestShipmentDate", "pendingAmount"].map((field) => {
                          const value = extractedFields[field];
                          if (field === "pendingAmount" && value === undefined) return null;

                          return (
                            <div
                              key={field}
                              className="flex justify-between items-center"
                            >
                              <span className="text-gray-500 font-medium">
                                {field
                                  .replace(/([A-Z])/g, " $1")
                                  .replace(/^./, (str) => str.toUpperCase())}
                              </span>
                              <span
                                className={
                                  field === "pendingAmount"
                                    ? "font-semibold text-red-500"
                                    : ""
                                }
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
            );
          })}





        </div>
      </div>

      {/* Approvals List */}



      {/* Comment Input */}
{/* Comment List */}
<div className="space-y-4">
  {activities?.filter(Boolean).map((act) => {
    const userEmail = act?.user?.email || "Unknown User";
    let displayName = userEmail.includes("@")
      ? userEmail.split("@")[0]
      : userEmail;

    // Capitalize first letter
    displayName =
      displayName.charAt(0).toUpperCase() + displayName.slice(1);

    return (
      <div key={act?.id} className="flex items-start justify-between gap-3 relative">
        <div className="flex items-start gap-3 flex-1">
          <div className="bg-blue-100 rounded-full p-2 mt-1 z-10">
            <svg
              className="w-5 h-5 text-blue-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
          </div>
          <div className="font-medium text-[#868686]">
            <span className="text-[#000000] mr-2">{displayName}:</span>
            {act?.comment || act?.activityName || "No comment"}
          </div>
        </div>
        <div className="text-xs text-gray-500 whitespace-nowrap">
          {act?.dateTime ? new Date(act.dateTime).toLocaleString() : "No date"}
        </div>
      </div>
    );
  })}
</div>






      {/* Comment input */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="text-sm font-medium text-gray-700 mb-2">Write a comment</div>
        <div className="flex gap-2">
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Type your comment..."
            className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            onClick={handleSend}
            className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            Send
          </button>
        </div>
      </div>

<div className="flex flex-row justify-end items-start p-4 mr-0 gap-6">

   <ShipmentDropdown selected={selected} setSelected={setSelected}></ShipmentDropdown> 
  <button
    onClick={handleCreateDispatchOrder}
    className="px-4 py-2 text-sm bg-[#0080F7] text-white rounded hover:bg-blue-700"
  >
    Create Dispatch Order
  </button>
  {/* Left side buttons (now on right too) */}
  <div className="flex flex-col gap-2">
    <button
      onClick={handleSendAllApprovals}
      className="px-4 py-2 text-sm bg-[#0080F7] text-white rounded hover:bg-blue-700"
    >
      Send for Approval
    </button>

    <button
    onClick={handleExceptionApporval}
      className="px-4 py-2 text-sm bg-[#FFFFFF] text-[#3D404A] rounded hover:bg-blue-700 hover:text-white"
    >
      Send for Exception Approval
    </button>
  </div>

  {/* Right side button */}
  
</div>



      
        
      
    </div>
    
  );
}