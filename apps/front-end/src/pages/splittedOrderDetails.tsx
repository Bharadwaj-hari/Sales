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
import React from "react";
import ShipmentDropdown from "./modals/shippment.modal";
import { createDo } from "Service/sales.service";
import { getAccountInformation } from "../Service/sales.service";
import { approvalService } from "Service/approval.service";
import Delete from '../assets/icons/Delete.png';
import { getSoDetails } from "Service/sales.service";

interface Product {
  code: string;
  name: string;
  wattPeak: string;
  quantity: number;
  oldQuantity?: number;
  pricePerWp: number;
  oldPricePerWp?: number;
  totalValue: number;
  reason?: string;
  isNew?: boolean;
  isRemoved?: boolean;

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
  createdAt: string;
  details: any;
}

/*function transformOrder(master: any, sub: any): SubOrderData {
  const materials = sub.materials || master.lineItems || [];
  console.log('materials',materials);
  const products = materials.map((material: any) => {
    const productCode = material?.materialCode ;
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
      oldQuantity: quantity,
      pricePerWp: pricePerWp,
      oldPricePerWp: pricePerWp,
      totalValue: totalValue,
      isRemoved: false
    };
  });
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
      type: "LC",
      lcNumber: "0997877657",
      validity: "09/12/2025",
      totalAmount: totalValue,
      received: 0,
    },
  };
}*/

function transformOrder(master: any, sub: any, prices: any[] = []): SubOrderData {
  const materials = sub.materials || master.lineItems || [];
  console.log('materials', materials);

  const products = materials.map((material: any) => {
    const productCode = material?.materialCode;
    const matchedPrice = prices.find(p => p.material.toLowerCase() === productCode.toLowerCase());
    console.log('prices', matchedPrice);
    // Use prices info if available, fallback to master/sub defaults
    const productName = matchedPrice?.description;
    console.log('productName', productName);
    const wattPeak = matchedPrice?.wattPeak;

    const quantity = material?.quantity || Number(material?.quantity) || 0;
    const pricePerWp = material?.pricePerWp || Number(material?.sales_price_per_wp) || matchedPrice?.Amount || 0;
    const totalValue = material?.totalValue || (quantity * pricePerWp);

    return {
      code: productCode,
      name: productName,
      wattPeak: wattPeak,
      quantity: quantity,
      oldQuantity: quantity,
      pricePerWp: pricePerWp,
      oldPricePerWp: pricePerWp,
      totalValue: totalValue,
      isRemoved: false
    };
  });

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
      type: "LC",
      lcNumber: "0997877657",
      validity: "09/12/2025",
      totalAmount: totalValue,
      received: 0,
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
  const { approvals, fetchApprovals, loading: approvalsLoading, prices, fetchPrices, updateLineItem } = useApprovalStore();
  const [subOrderData, setSubOrderData] = useState<SubOrderData | null>(null);
  const [editData, setEditData] = useState<SubOrderData | null>(null);
  const [originalTotal, setOriginalTotal] = useState<number | null>(null);
  const [lineItemChanged, setLineItemChanged] = useState(false);
  const { activities, fetchActivities, addActivity, loading } = useActivityStore();
  const [comment, setComment] = useState("");
  const [editingPriceIndex, setEditingPriceIndex] = useState<number | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [pricePerWp, setPricePerWp] = useState(false);
  const [editingLineItemIndex, setEditingLineItemIndex] = useState<number | null>(null);
  const [showLineItemInputs, setShowLineItemInputs] = useState(false);
  const [editingApprovalPrice, setEditingApprovalPrice] = useState<{ approvalIndex: number, productIndex: number } | null>(null);
  const [approvalReasons, setApprovalReasons] = useState<{ [key: string]: string }>({});
  const [editedApprovalPrices, setEditedApprovalPrices] = useState<{ [key: string]: number }>({});
  const [selected, setSelected] = useState<string>("");
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [ledgerBalance, setLedgerBalance] = useState('');
  const [ledgerAmount, setLedgerAmount] = useState<number | null>(null);
  const [editingDelivery, setEditingDelivery] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [currentStep, setCurrentStep] = useState(2);
  const [lastApprovedPaymentId, setLastApprovedPaymentId] = useState<string>("");
  const [dispatchOrderCreated, setDispatchOrderCreated] = useState(false);
  const [hasApprovedPayment, setHasApprovedPayment] = useState(false);
  const [isPriceEditingMode, setIsPriceEditingMode] = useState(false);
  const [editingApprovalIndex, setEditingApprovalIndex] = useState<number | null>(null);
  const [originalTotalQuantity, setOriginalTotalQuantity] = useState<number>(0);
  const [updatingLineItem, setUpdatingLineItem] = useState<number | null>(null);
  const [isQuantityEditingMode, setIsQuantityEditingMode] = useState(false);
  const [editingQuantityIndex, setEditingQuantityIndex] = useState<number | null>(null);
  const [quantityChanged, setQuantityChanged] = useState(false);
  const [editedApprovalQuantities, setEditedApprovalQuantities] = useState<{ [key: string]: number }>({});
  const [approvalQtyReasons, setApprovalQtyReasons] = useState<{ [key: string]: string }>({});
  const [localApprovals, setLocalApprovals] = useState(approvals ?? []);
  const [priceValidationErrors, setPriceValidationErrors] = useState<{ [key: string]: string }>({});
  const [totalAmount, setTotalAmount] = useState<number | null>(null);






  const navigate = useNavigate();
  const navigateToBom = (material_id: string) => {
    navigate('/bom/' + material_id);
  };



  useEffect(() => {
    const fetchLedger = async () => {
      if (!subOrderData?.delivery?.shipTo) {
        console.warn("⚠️ No soldToParty found in subOrderData");
        // Set default value if no shipTo found
        setLedgerAmount(17557);
        return;
      }

      const soldToPartyId = subOrderData.delivery.shipTo;
      console.log("🔎 Fetching ledger balance for soldToPartyId:", soldToPartyId);

      setLoadingLedger(true);
      try {
        const data = await approvalService.getLedgerBalance(soldToPartyId);
        console.log("ledger data", data);

        const amount = data?.response;
        console.log("💰 Ledger Amount:", amount);

        // Set to 17557 if no amount is returned from API
        setLedgerAmount(amount ? parseFloat(amount) : 17557);
        setLedgerBalance(data);
      } catch (error: any) {
        console.error("❌ Error fetching ledger balance:", error);
        toast.error("Failed to fetch ledger balance");
        // Set default value on error too
        setLedgerAmount(17557);
      } finally {
        setLoadingLedger(false);
      }
    };

    if (subOrderData) {
      fetchLedger();
    }
  }, [subOrderData]);

  const handleDeliverySave = () => {
    if (!editData) return;
    const deliveryChanges = {
      incoterm: editData.delivery.incoterm !== subOrderData?.delivery.incoterm ? editData.delivery.incoterm : undefined,
      shipFrom: editData.delivery.shipFrom !== subOrderData?.delivery.shipFrom ? editData.delivery.shipFrom : undefined,
      shipTo: editData.delivery.shipTo !== subOrderData?.delivery.shipTo ? editData.delivery.shipTo : undefined,
    };

    if (Object.values(deliveryChanges).every(v => v === undefined)) {
      toast.warn("No changes in delivery details");
      setEditingDelivery(false);
      return;
    }

    const approval = {
      orderSplitId,
      requestType: "DELIVERY_EDIT",
      requestedBy: user.id,
      status: "Pending",
      customer: editData.subOrder.customer,
      orderAmount: editData.subOrder.totalValue.toString(),
      orderId: editData.subOrder.id,
      details: {
        soNumber: editData.subOrder.id,
        customer: editData.subOrder.customer,
        orderDate: editData.subOrder.orderDate,
        totalValue: editData.subOrder.totalValue,
        opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
        salesPerson: selectedOrder.salesPerson || "N/A",
        crdd: editData.subOrder.requestedDeliveryDate,
        deliveryChanges,
      },
    };
    setPendingApprovals(prev => [...prev, approval]);
    toast.success("DELIVERY_EDIT approval saved! Will be sent when you click 'Send for Approval'.");
    setEditingDelivery(false);
  };

  useEffect(() => {
    if (orderSplitId) {
      fetchActivities(orderSplitId)
        .then((res) => {
          console.log("Fetched activities:", res);
        })
        .catch((err) => {
          console.error("Error fetching activities:", err);
        });
    }
  }, [orderSplitId, fetchActivities]);

  const handleSend = async () => {
    if (!comment.trim()) return;
    try {
      const newActivity = await addActivity({
        activityUserId: user.id,
        activityName: "Comment Added",
        comment,
        relationId: orderSplitId,
      });
      fetchActivities(orderSplitId).then((res) => {
        console.log("Updated activities:", res);
      });
      setComment("");
    } catch (err) {
      console.error("Failed to add comment:", err);
      toast.error("Failed to add comment");
    }
  };

  // Function to add activity comment
  const addActivityComment = async (activityName: string, comment: string) => {
    try {
      await addActivity({
        activityUserId: user.id,
        activityName,
        comment,
        relationId: orderSplitId,
      });
      fetchActivities(orderSplitId);
    } catch (err) {
      console.error("Failed to add activity comment:", err);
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


  const handleDeliveryEdit = () => {
    setEditingDelivery(true);
  };


  const handleDeliveryCancel = () => {
    setEditData(subOrderData);
    setEditingDelivery(false);
    toast.info("Delivery changes discarded");
  };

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
    console.log('approvals', approvals);
    console.log(
      "Approvals subOrders:",
      approvals.map((a) => a.details?.subOrder)
    );

    if (approvals && orderSplitId) {
      const related = approvals.filter(
        (a) => (a.requestType === "PAYMENT" || a.requestType === "EXCEPTION") && a.orderSplitId === splitId
      );
      setPaymentApprovals(related);
      const approvedPayment = related.find(a => a.status === "Approved");
      const hasApproved = !!approvedPayment;
      setHasApprovedPayment(hasApproved);


      if (approvedPayment) {
        // If this is a new approved payment that we haven't seen before
        if (approvedPayment.id !== lastApprovedPaymentId) {
          setLastApprovedPaymentId(approvedPayment.id);
          setDispatchOrderCreated(false);
          // If dispatch order was already created, re-enable the button for the next cycle
          /*  if (dispatchOrderCreated) {
              setDispatchOrderCreated(false);
              toast.info("New payment approval received. Dispatch order can be created again.");
            }*/
        }
      }
    }
  }, [approvals, orderSplitId]);

  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  useEffect(() => {
    if (activities && activities.length > 0) {
      // Check if any activity has "Dispatch Order Created" in the activityName or comment
      const hasDispatchCreated = activities.some(activity =>
        activity?.activityName === "Dispatch Order Created" ||
        activity?.comment?.includes("Dispatch created")
      );

      if (hasDispatchCreated) {
        setCurrentStep(4); // Set stepper to Dispatch step
        setDispatchOrderCreated(true);
      }
    }
  }, [activities]);


  // Replace the current useEffect for extractedData with this:
  useEffect(() => {
    // Check if there are any payment approvals for this splitId
    const hasPaymentApprovals = approvals.some(
      a => a.requestType === "PAYMENT" && a.orderSplitId === splitId
    );

    if (extractedData && !hasPaymentApprovals) {
      setEditExtractedData(extractedData);
      setShowExtractedData(true);
    } else {
      setShowExtractedData(false);
      // Still keep the editExtractedData for reference, but don't show the section
      if (extractedData) {
        setEditExtractedData(extractedData);
      } else {
        setEditExtractedData({
          paymentType: "",
          lcNumber: "",
          dateOfIssue: "",
          amount: "",
          latestShipmentDate: "",
          pendingAmount: "",
        });
      }
    }
  }, [extractedData, approvals, splitId]);

  useEffect(() => {
    if (selectedOrder && splitId) {
      const currentSubOrder = selectedOrder.splitOrders.find((v: any) => v.id === splitId);
      console.log('currentSubOrder', currentSubOrder);

      if (currentSubOrder) {
        const output = transformOrder(selectedOrder, currentSubOrder, prices);
        setSubOrderData(output);
        setEditData(output);
        const totalQty = output.subOrder.products.reduce((sum, product) => sum + product.quantity, 0);
        setOriginalTotalQuantity(totalQty);
      }
    }
  }, [selectedOrder, splitId]);



  useEffect(() => {
    const fetchSoDetails = async () => {
      if (!subOrderData?.subOrder?.id) return; // ✅ prevent null crash
      try {
        console.log('subOrderData', subOrderData);
        const res = await getSoDetails(subOrderData.subOrder.id);
        console.log('res', res);
        const amount = res?.data?.d?.TotalNetAmount || "0";
        console.log('totalAmonut', amount);
        setTotalAmount(amount)

        // optional: extract amount if needed
        // const amount = res.data?.NetValue || res.data?.totalAmount || 0;
        // setTotalAmount(amount);
      } catch (err) {
        console.error("Error fetching SO details:", err);
      }
    };

    fetchSoDetails();
  }, [subOrderData?.subOrder?.id]);  // ✅ safe dependency


  const handleCreateDispatchOrder = async () => {
    if (!selected) {
      toast.error("Please select a shipment route before creating dispatch order");
      return;
    }
    try {
      console.log("Creating dispatch order for:", subOrderData?.subOrder.id);
      setIsCreating(true)
      let d = await createDo(subOrderData?.subOrder.id, selected);

      // Add activity comment for dispatch order creation
      await addActivityComment(
        "Dispatch Order Created",
        `Dispatch order created for sub-order ${subOrderData?.subOrder.id} with shipment ${selected} with DO ${d?.data}`
      );

      setCurrentStep(4);
      setDispatchOrderCreated(true);

      toast.success("Dispatch order created successfully!");
      setIsCreating(false)

    } catch (error) {
      console.error("Error creating dispatch order:", error);
      toast.error("Failed to create dispatch order");
      setIsCreating(false)
    }
  };

  const handleEdit = () => {
    setEditData(subOrderData);
    setOriginalTotal(subOrderData?.subOrder.totalValue || 0);
    setIsEditing(true);
  };

  const handleSave = () => {
    if (editData) {
      if (lineItemChanged && pricePerWp) {
        toast.warn("⚠️ Only one type of request (Line Item OR Price Change) can be saved at a time.");
        return;
      }
      setSubOrderData(editData);
      setIsEditing(false);
      setLineItemChanged(false);
      setPricePerWp(false);
      setOriginalTotal(null);
    }
  };

  const handleCancel = () => {
    setEditData(subOrderData);
    setIsEditing(false);
    setLineItemChanged(false);
    setPricePerWp(false);
    setOriginalTotal(null);
    setEditingLineItemIndex(null);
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
      await updateExtractedData(savedData);
      setEditExtractedData(savedData);
      setIsEditingExtracted(false);
      setShowExtractedData(true);
      toast.success("Extracted data saved successfully!");
    } catch (error) {
      toast.error("Failed to save extracted data");
      console.error("Save error:", error);
    }
  };

  const handleInputChange = (section: keyof SubOrderData, field: string, value: any) => {
    setEditData(prev => {
      if (!prev) return prev;

      if (section === "subOrder" && field.startsWith("products.")) {
        const parts = field.split(".");
        const productIndex = parseInt(parts[1]);
        const productField = parts[2];
        const updatedProducts = [...prev.subOrder.products];
        const currentProduct = { ...updatedProducts[productIndex] };

        // Update the field that's being changed
        currentProduct[productField] = value;

        // 👇 Auto-populate when Material Code changes
        if (productField === "code") {
          const matchedPrice = prices.find(p =>
            p.Material === value ||
            p.material === value ||
            p.Material_Code === value ||
            p.materialCode === value
          );

          if (matchedPrice) {
            currentProduct.name = matchedPrice.description ||
              matchedPrice.Material_Description ||
              matchedPrice.name ||
              "Unknown Material";

            currentProduct.wattPeak = (matchedPrice.wattPeak ||
              matchedPrice.Wattpeak ||
              matchedPrice.Watt_Peak ||
              matchedPrice.watt_peak ||
              "0").toString();

            currentProduct.pricePerWp = Number(matchedPrice.price ||
              matchedPrice.Amount ||
              matchedPrice.Price ||
              0);
          }
        }

        // Recalculate total value when quantity or price changes
        if (productField === "quantity" || productField === "pricePerWp") {
          currentProduct.totalValue = Number(currentProduct.quantity) * currentProduct.pricePerWp;

          // ✅ AUTO-CREATE LINE ITEM APPROVAL WHEN QUANTITY CHANGES
          if (productField === "quantity" && currentProduct.quantity !== currentProduct.oldQuantity) {
            setLineItemChanged(true);
            setEditingLineItemIndex(productIndex);
          }
        }
        updatedProducts[productIndex] = currentProduct;

        const totalValue = updatedProducts
          .filter(p => !p.isRemoved)
          .reduce((sum, product) => sum + product.totalValue, 0);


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
      }

      // For non-product fields
      return {
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value,
        },
      };
    });
  };

  const handleQuantityChangeApproval = async (
    soNumber: string,
    salesOrderItem: string,
    newQuantity: number,
    productIndex: number
  ) => {
    if (!orderSplitId || !user?.id) {
      toast.error("Missing order or user information");
      return;
    }

    try {
      // Update the local state first
      setEditData(prev => {
        if (!prev) return prev;

        const updatedProducts = [...prev.subOrder.products];
        updatedProducts[productIndex] = {
          ...updatedProducts[productIndex],
          newQuantity: newQuantity,
          reason: updatedProducts[productIndex].reason || "Quantity adjustment"
        };

        const totalValue = updatedProducts
          .filter(p => !p.isRemoved)
          .reduce((sum, product) => sum + product.totalValue, 0);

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

      // Create the approval in the database (without SAP update for now)
      const approvalData = {
        orderSplitId,
        requestType: "LINE_ITEM",
        requestedBy: user.id,
        status: "Pending",
        customer: subOrderData?.subOrder.customer || "",
        orderAmount: subOrderData?.subOrder.totalValue.toString() || "0",
        orderId: soNumber,
        details: {
          soNumber: soNumber,
          customer: subOrderData?.subOrder.customer || "",
          orderDate: subOrderData?.subOrder.orderDate || "",
          totalValue: subOrderData?.subOrder.totalValue || 0,
          opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
          salesPerson: selectedOrder.salesPerson || "N/A",
          crdd: subOrderData?.subOrder.requestedDeliveryDate || "",
          changedProducts: [
            {
              salesOrderItem: salesOrderItem,
              materialCode: subOrderData?.subOrder.products[productIndex]?.code || "",
              materialDescription: subOrderData?.subOrder.products[productIndex]?.name || "",
              wattPeak: subOrderData?.subOrder.products[productIndex]?.wattPeak || "",
              oldQuantity: subOrderData?.subOrder.products[productIndex]?.oldQuantity ||
                subOrderData?.subOrder.products[productIndex]?.quantity || 0,
              newQuantity: newQuantity,
              pricePerWp: subOrderData?.subOrder.products[productIndex]?.pricePerWp || 0,
              reason: "Quantity updated"
            }
          ]
        },
      };

      // Send approval request to backend (database only, no SAP)
      await sendApprovalRequest(approvalData);

      // Add activity comment
      await addActivityComment(
        "Line Item Quantity Updated",
        `Quantity changed for item ${salesOrderItem} in SO ${soNumber} from ${subOrderData?.subOrder.products[productIndex]?.oldQuantity} to ${newQuantity}`
      );

      toast.success("Line item quantity update sent for approval!");

      // Refresh approvals list
      await fetchApprovals();

    } catch (error) {
      console.error("Failed to create line item approval:", error);
      toast.error("Failed to send quantity change for approval");
    }
  };

  const handleAddLineItem = () => {
    setLineItemChanged(true);
    setShowLineItemInputs(true);
    setEditData(prev => {
      if (!prev) return prev;
      const newProduct: Product = {
        code: "",
        name: "",
        wattPeak: "",
        oldQuantity: 0,
        quantity: 0,
        oldPricePerWp: 0,
        pricePerWp: 0,
        totalValue: 0,
        reason: "",
        isNew: true,
        isRemoved: false,
      };
      const updatedProducts = [...prev.subOrder.products, newProduct];
      const totalValue = updatedProducts
        .filter(p => !p.isRemoved)
        .reduce((sum, p) => sum + p.totalValue, 0);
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


      if (updatedProducts[index].isNew) {
        updatedProducts.splice(index, 1);
      } else {
        updatedProducts[index].isRemoved = true;
      }


      const totalValue = updatedProducts
        .filter(p => !p.isRemoved)
        .reduce((sum, product) => sum + product.totalValue, 0);


      return {
        ...prev,
        subOrder: {
          ...prev.subOrder,
          products: updatedProducts,
          totalValue
        },
        payment: {
          ...prev.payment,
          totalAmount: totalValue
        }
      };
    });
  };

  const handleSaveLineItem = (index: number) => {
    if (!editData) return;
    const product = editData.subOrder.products[index];
    if (!product.reason && (product.isNew || product.quantity !== product.oldQuantity)) {
      toast.warn("Reason is required for line item change");
      return;
    }
    if (!product.isNew && product.quantity === product.oldQuantity) {
      toast.warn("No change in line item");
      return;
    }
    const changedProducts = [{
      materialCode: product.code,
      materialDescription: product.name,
      wattPeak: product.wattPeak,
      oldQuantity: product.oldQuantity || product.quantity,
      newQuantity: product.quantity,
      oldPricePerWp: product.oldPricePerWp,
      pricePerWp: product.pricePerWp,
      total: product.totalValue,
      reason: product.reason,
    }];
    const approval = {
      orderSplitId,
      requestType: "LINE ITEM",
      requestedBy: user.id,
      status: "Pending",
      customer: editData.subOrder.customer,
      orderAmount: editData.subOrder.totalValue.toString(),
      orderId: editData.subOrder.id,
      details: {
        soNumber: editData.subOrder.id,
        customer: editData.subOrder.customer,
        orderDate: editData.subOrder.orderDate,
        totalValue: editData.subOrder.totalValue,
        opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
        salesPerson: selectedOrder.salesPerson || "N/A",
        crdd: editData.subOrder.requestedDeliveryDate,
        quantity: editData.subOrder.products.reduce((sum, p) => sum + p.quantity, 0),
        changedProducts,
      },
    };
    setPendingApprovals(prev => [...prev, approval]);
    toast.success("LINE ITEM approval saved! Will be sent when you click 'Send for Approval'.");
    setEditingLineItemIndex(null);
  };

  const handleCancelLineItem = (index: number) => {
    setEditData(prev => {
      if (!prev) return prev;
      const products = [...prev.subOrder.products];
      if (products[index].isNew) {
        products.splice(index, 1);
      } else {
        products[index].quantity = products[index].oldQuantity || products[index].quantity;
        products[index].reason = '';
      }
      const totalValue = products
        .filter(p => !p.isRemoved)
        .reduce((sum, p) => sum + p.totalValue, 0);
      return {
        ...prev,
        subOrder: {
          ...prev.subOrder,
          products,
          totalValue
        },
        payment: {
          ...prev.payment,
          totalAmount: totalValue
        }
      };
    });
    setEditingLineItemIndex(null);
    setLineItemChanged(false);
  };

  const handleSavePrice = (index: number) => {
    if (!editData) return;
    const product = editData.subOrder.products[index];
    if (!product.reason) {
      toast.warn("Reason is required for price change");
      return;
    }
    if (product.pricePerWp === product.oldPricePerWp) {
      toast.warn("No change in price");
      return;
    }
    const changedProducts = [{
      materialCode: product.code,
      materialDescription: product.name,
      wattPeak: product.wattPeak,
      oldQuantity: product.oldQuantity || product.quantity,
      newQuantity: product.quantity,
      oldPricePerWp: product.oldPricePerWp,
      pricePerWp: product.pricePerWp,
      total: product.totalValue,
      reason: product.reason,
    }];
    const approval = {
      orderSplitId,
      requestType: "PRICE CHANGE",
      requestedBy: user.id,
      status: "Pending",
      customer: editData.subOrder.customer,
      orderAmount: product.pricePerWp.toString(),
      orderId: editData.subOrder.id,
      details: {
        soNumber: editData.subOrder.id,
        customer: editData.subOrder.customer,
        orderDate: editData.subOrder.orderDate,
        totalValue: editData.subOrder.totalValue,
        opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
        salesPerson: selectedOrder.salesPerson || "N/A",
        crdd: editData.subOrder.requestedDeliveryDate,
        quantity: editData.subOrder.products.reduce((sum, p) => sum + p.quantity, 0),
        changedProducts,
      },
    };
    setPendingApprovals(prev => [...prev, approval]);
    toast.success("PRICE CHANGE approval saved! Will be sent when you click 'Send for Approval'.");
    setEditingPriceIndex(null);
    setPricePerWp(false);
  };

  const handleCancelPrice = (index: number) => {
    setEditData(prev => {
      if (!prev) return prev;
      const products = [...prev.subOrder.products];
      products[index].pricePerWp = products[index].oldPricePerWp || products[index].pricePerWp;
      products[index].reason = '';
      const totalValue = products
        .filter(p => !p.isRemoved)
        .reduce((sum, p) => sum + p.totalValue, 0);
      return {
        ...prev,
        subOrder: {
          ...prev.subOrder,
          products,
          totalValue
        },
        payment: {
          ...prev.payment,
          totalAmount: totalValue
        }
      };
    });
    setEditingPriceIndex(null);
  };

  // New functions for approval price editing
  const handleEditApprovalPrice = (
    approvalIndex: number,
    productIndex: number,
    product: any
  ) => {
    setEditingApprovalPrice({ approvalIndex, productIndex });

    setApprovalReasons(prev => ({
      ...prev,
      [`${approvalIndex}-${productIndex}`]: product?.reason || ""
    }));

    // Set the initial edited price to the current price
    setEditedApprovalPrices(prev => ({
      ...prev,
      [`${approvalIndex}-${productIndex}`]: product.pricePerWp
    }));
  };

  const handlePriceChange = (index: number, newPrice: number) => {
    if (!editData) return;

    const product = editData.subOrder.products[index];
    const minPrice = product.oldPricePerWp || product.pricePerWp;

    // Clear previous error for this product
    setPriceValidationErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[`price-${index}`];
      return newErrors;
    });

    handleInputChange("subOrder", `products.${index}.pricePerWp`, newPrice);
  };

  const handleApprovalPriceChange = (approvalIndex: number, productIndex: number, newPrice: number) => {
    const approval = approvals.find((a, index) => index === approvalIndex);
    if (!approval) return;

    const product = approval.details.changedProducts?.[productIndex];
    if (!product) return;

    const minPrice = product.oldPricePerWp || product.pricePerWp;

    // Clear previous error for this product
    setPriceValidationErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[`approval-${approvalIndex}-${productIndex}`];
      return newErrors;
    });

    setEditedApprovalPrices(prev => ({
      ...prev,
      [`${approvalIndex}-${productIndex}`]: newPrice
    }));
  };

  const validatePriceChanges = (): boolean => {
    const errors: { [key: string]: string } = {};

    // Validate main product prices
    if (editData) {
      editData.subOrder.products.forEach((product, index) => {
        const minPrice = product.oldPricePerWp || product.pricePerWp;
        if (product.pricePerWp < minPrice) {
          errors[`price-${index}`] = `Price cannot be less than ${minPrice}`;
        }
      });
    }

    // Validate approval product prices
    approvals
      .filter(a => (a.requestType === "LINE ITEM" || a.requestType === "PRICE CHANGE") && a.orderSplitId === splitId)
      .forEach((approval, approvalIndex) => {
        approval.details.changedProducts?.forEach((product, productIndex) => {
          const key = `${approvalIndex}-${productIndex}`;
          const editedPrice = editedApprovalPrices[key];
          if (editedPrice !== undefined) {
            const minPrice = product.oldPricePerWp || product.pricePerWp;
            if (editedPrice < minPrice) {
              errors[`approval-${key}`] = `Price cannot be less than ${minPrice}`;
            }
          }
        });
      });

    setPriceValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };



  /*useEffect(() => {
    
    // Check if there are any payment approvals for this splitId
    const hasPaymentApprovals = approvals.some(
      a => a.requestType === "PAYMENT" && a.orderSplitId === splitId
    );

    if (extractedData && !hasPaymentApprovals) {
      setEditExtractedData(extractedData);
      setShowExtractedData(true);
    } else {
      setShowExtractedData(false);
      // Still keep the editExtractedData for reference, but don't show the section
      if (extractedData) {
        setEditExtractedData(extractedData);
      } else {
        setEditExtractedData({
          paymentType: "",
          lcNumber: "",
          dateOfIssue: "",
          amount: "",
          latestShipmentDate: "",
          pendingAmount: "",
        });
      }
    }
  }, [extractedData, approvals, splitId]);*/


  /*const handleSendAllApprovals = async () => {
    if (!orderSplitId || !user?.id || !subOrderData) {
      toast.error("Missing order or user information");
      return;
    }
  
    // 1️⃣ Validate total quantity if editing
    if (editData) {
      const activeProducts = editData.subOrder.products.filter(p => !p.isRemoved);
      const currentTotalQuantity = activeProducts.reduce((sum, product) => sum + product.quantity, 0);
  
      if (currentTotalQuantity !== originalTotalQuantity) {
        toast.error(
          `Total quantity (${currentTotalQuantity}) must equal the original quantity (${originalTotalQuantity})`
        );
        return;
      }
    }
  
    const approvalsToSend: any[] = [];
    console.log("=== Starting Approval Detection ===");
  
    // 2️⃣ Pending approvals
    if (pendingApprovals.length > 0) {
      approvalsToSend.push(...pendingApprovals);
      console.log("Pending approvals found:", pendingApprovals.length);
    }
  
    // 3️⃣ Main product price changes (without line item inputs)
    if (!showLineItemInputs) {
      const mainProducts = editData?.subOrder.products || [];
      mainProducts.forEach((product, index) => {
        const key = `main-${index}`;
        const newPrice = editedApprovalPrices[key] ?? product.pricePerWp;
        const reason = approvalReasons[key] ?? product.reason;
  
        if (reason && newPrice !== product.oldPricePerWp) {
          approvalsToSend.push({
            orderSplitId,
            requestType: "PRICE CHANGE",
            requestedBy: user.id,
            status: "Pending",
            customer: subOrderData.subOrder.customer,
            orderAmount: newPrice.toString(),
            orderId: subOrderData.subOrder.id,
            details: {
              soNumber: subOrderData.subOrder.id,
              customer: subOrderData.subOrder.customer,
              orderDate: subOrderData.subOrder.orderDate,
              totalValue: subOrderData.subOrder.totalValue,
              opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
              salesPerson: selectedOrder.salesPerson || "N/A",
              crdd: subOrderData.subOrder.requestedDeliveryDate,
              quantity: product.quantity,
              changedProducts: [
                {
                  materialCode: product.code,
                  materialDescription: product.name,
                  wattPeak: product.wattPeak,
                  oldQuantity: product.oldQuantity || product.quantity,
                  newQuantity: product.quantity,
                  oldPricePerWp: product.oldPricePerWp,
                  pricePerWp: newPrice,
                  total: product.quantity * newPrice,
                  reason,
                  salesOrderItem: product.salesOrderItem || "000010",
                },
              ],
            },
          });
        }
      });
    }
  
    // 4️⃣ Existing line items updates (already in approvals list)
    const lineItemApprovals = approvals
      .filter(a => a.requestType === "LINE ITEM" && a.orderSplitId === splitId)
      .flatMap((approval, approvalIndex) =>
        approval.details.changedProducts?.map((product, productIndex) => {
          const key = `${approvalIndex}-${productIndex}`;
          const editedPrice = editedApprovalPrices[key];
          const reason = approvalReasons[key];
  
          if (!product.isNew && product.salesOrderItem) {
            if (
              product.newQuantity !== product.oldQuantity ||
              (editedPrice !== undefined && editedPrice !== product.pricePerWp)
            ) {
              return {
                orderSplitId,
                requestType: "LINE ITEM",
                requestedBy: user.id,
                status: "Pending",
                customer: subOrderData.subOrder.customer,
                orderAmount: (editedPrice ?? product.pricePerWp).toString(),
                orderId: subOrderData.subOrder.id,
                details: {
                  soNumber: subOrderData.subOrder.id,
                  customer: subOrderData.subOrder.customer,
                  orderDate: subOrderData.subOrder.orderDate,
                  totalValue: subOrderData.subOrder.totalValue,
                  opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
                  salesPerson: selectedOrder.salesPerson || "N/A",
                  crdd: subOrderData.subOrder.requestedDeliveryDate,
                  quantity: product.newQuantity,
                  changedProducts: [
                    {
                      materialCode: product.materialCode,
                      materialDescription: product.materialDescription,
                      wattPeak: product.wattPeak,
                      oldQuantity: product.oldQuantity,
                      newQuantity: product.newQuantity,
                      oldPricePerWp: product.pricePerWp,
                      pricePerWp: editedPrice ?? product.pricePerWp,
                      total: product.newQuantity * (editedPrice ?? product.pricePerWp),
                      reason,
                      salesOrderItem: product.salesOrderItem,
                    },
                  ],
                },
              };
            }
          }
          return null;
        }) || []
      )
      .filter(Boolean);
  
    approvalsToSend.push(...lineItemApprovals);
  
    // 5️⃣ Detect SAP-originated line item quantity updates (missing earlier)
    const sapLineItemUpdates = editData?.subOrder.products
      .filter(p => !p.isNew && !p.isRemoved && p.salesOrderItem && p.quantity !== p.oldQuantity && p.reason)
      .map(p => ({
        materialCode: p.code,
        materialDescription: p.name,
        wattPeak: p.wattPeak,
        oldQuantity: p.oldQuantity,
        newQuantity: p.quantity,
        oldPricePerWp: p.oldPricePerWp,
        pricePerWp: p.pricePerWp,
        total: p.quantity * p.pricePerWp,
        reason: p.reason,
        salesOrderItem: p.salesOrderItem,
      }));
  
    if (sapLineItemUpdates?.length > 0) {
      approvalsToSend.push({
        orderSplitId,
        requestType:"LINE ITEM UPDATE",
        requestedBy: user.id,
        status: "Pending",
        customer: subOrderData.subOrder.customer,
        orderAmount: subOrderData.subOrder.totalValue.toString(),
        orderId: subOrderData.subOrder.id,
        details: {
          soNumber: subOrderData.subOrder.id,
          customer: subOrderData.subOrder.customer,
          orderDate: subOrderData.subOrder.orderDate,
          totalValue: subOrderData.subOrder.totalValue,
          opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
          salesPerson: selectedOrder.salesPerson || "N/A",
          crdd: subOrderData.subOrder.requestedDeliveryDate,
          quantity: subOrderData.subOrder.products.reduce((sum, p) => sum + p.quantity, 0),
          changedProducts: sapLineItemUpdates,
        },
      });
    }
  
    // 6️⃣ New line items / modified quantities (user-added in UI)
    if (showLineItemInputs) {
      const changedLineItems = editData?.subOrder.products
        .filter(p => (p.isNew || (p.quantity !== p.oldQuantity && !p.isRemoved)) && p.reason)
        .map(p => ({
          materialCode: p.code,
          materialDescription: p.name,
          wattPeak: p.wattPeak,
          oldQuantity: p.oldQuantity || p.quantity,
          newQuantity: p.quantity,
          oldPricePerWp: p.oldPricePerWp,
          pricePerWp: p.pricePerWp,
          total: p.totalValue,
          reason: p.reason || "N/A",
          isNew: p.isNew,
          salesOrderItem: p.salesOrderItem,
        }));
  
      if (changedLineItems.length > 0) {
        approvalsToSend.push({
          orderSplitId,
          requestType: "LINE ITEM",
          requestedBy: user.id,
          status: "Pending",
          customer: subOrderData.subOrder.customer,
          orderAmount: subOrderData.subOrder.totalValue.toString(),
          orderId: subOrderData.subOrder.id,
          details: {
            soNumber: subOrderData.subOrder.id,
            customer: subOrderData.subOrder.customer,
            orderDate: subOrderData.subOrder.orderDate,
            totalValue: subOrderData.subOrder.totalValue,
            opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
            salesPerson: selectedOrder.salesPerson || "N/A",
            crdd: subOrderData.subOrder.requestedDeliveryDate,
            quantity: subOrderData.subOrder.products.reduce((sum, p) => sum + p.quantity, 0),
            changedProducts: changedLineItems,
          },
        });
      }
    }
  
    // 7️⃣ Payment approvals
    if (isNonEmptyObject(editExtractedData)) {
      approvalsToSend.push({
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
            salesPerson: selectedOrder.salesPerson || "N/A",
            totalValue: subOrderData.masterOrder.totalValue,
            quantity: subOrderData.masterOrder.quantity,
            crdd: subOrderData.masterOrder.orderDate,
          },
          extractedData: editExtractedData,
        },
      });
    }
  
    // 8️⃣ Delivery edits
    const deliveryApprovals = pendingApprovals.filter(a => a.requestType === "DELIVERY_EDIT");
    if (deliveryApprovals.length > 0) approvalsToSend.push(...deliveryApprovals);
  
    console.log("Total approvals to send:", approvalsToSend.length);
    if (approvalsToSend.length === 0) {
      toast.warn("No changes to send for approval");
      return;
    }
  
    // 9️⃣ Send all approvals
    try {
      for (const req of approvalsToSend) {
        const updateExistingLineItems = async (
          subOrderId: string,
          changedProducts: any[],
          orderSplitId: string
        ) => {
          if (!changedProducts || changedProducts.length === 0) return;
          console.log(`Updating LINE_ITEMs for subOrder ${subOrderId}`);
          console.log("Products to update:", JSON.stringify(changedProducts, null, 2));
          for (const product of changedProducts) {
            if (product.salesOrderItem) {
              console.log(
                `Updating salesOrderItem=${product.salesOrderItem}, newQuantity=${product.newQuantity}, materialCode=${product.materialCode}`
              );
              await updateLineItem(subOrderId, product.salesOrderItem, product.newQuantity, orderSplitId);
            } else {
              console.log(
                `Sending NEW line item for approval: materialCode=${product.materialCode}, newQuantity=${product.newQuantity}`
              );
            }
          }
        };
  
        if (req.requestType === "LINE ITEM" && req.details.changedProducts) {
          await updateExistingLineItems(subOrderData.subOrder.id, req.details.changedProducts, orderSplitId);
        }
  
        await sendApprovalRequest(req);
        await addActivityComment(
          "Approval Sent",
          `${req.requestType} approval sent for sub-order ${subOrderData.subOrder.id}`
        );
        toast.success(`${req.requestType} approval request sent!`);
      }
  
      // 🔟 Reset states
      if (approvalsToSend.some(req => req.requestType === "PAYMENT")) setShowExtractedData(false);
      setPendingApprovals([]);
      setShowLineItemInputs(false);
      setEditExtractedData(null);
      setIsEditingExtracted(false);
      setEditedApprovalPrices({});
      setApprovalReasons({});
      setEditingApprovalPrice(null);
      setIsPriceEditingMode(false);
      setEditData(prev => ({
        ...prev,
        subOrder: {
          ...prev.subOrder,
          products: prev.subOrder.products.map(p => ({
            ...p,
            isNew: false,
            oldQuantity: p.quantity,
            oldPricePerWp: p.pricePerWp,
            reason: "",
          })),
        },
      }));
      await fetchApprovals();
    } catch (error: any) {
      console.error("Error sending approval request:", error);
      toast.error(error.response?.data?.message || error.message || "Failed to send approval requests");
    }
  };*/

  /*const handleSendAllApprovals = async () => {
    if (!orderSplitId || !user?.id || !subOrderData) {
      toast.error("Missing order or user information");
      return;
    }
  
    console.log('editExtractedData',editExtractedData);
  
    if (editExtractedData === null) {
    console.log("No extracted data — skipping PAYMENT approval.");
  }
  
  
    // 1️⃣ Validate total quantity if editing
    /*if (editData) {
      const activeProducts = editData.subOrder.products.filter(p => !p.isRemoved);
      const currentTotalQuantity = activeProducts.reduce((sum, product) => sum + product.quantity, 0);
  
      if (currentTotalQuantity !== originalTotalQuantity) {
        toast.error(
          `Total quantity (${currentTotalQuantity}) must equal the original quantity (${originalTotalQuantity})`
        );
        return;
      }
    }
  
     
  
  
    const approvalsToSend: any[] = [];
    console.log("=== Starting Approval Detection ===");
  
    // 2️⃣ Pending approvals
    if (pendingApprovals.length > 0) {
      approvalsToSend.push(...pendingApprovals);
      console.log("Pending approvals found:", pendingApprovals.length);
    }
  
    // 3️⃣ Main product price changes (without line item inputs)
    if (!showLineItemInputs) {
      const mainProducts = editData?.subOrder.products || [];
      mainProducts.forEach((product, index) => {
        const key = `main-${index}`;
        const newPrice = editedApprovalPrices[key] ?? product.pricePerWp;
        const reason = approvalReasons[key] ?? product.reason;
  
        if (reason && newPrice !== product.oldPricePerWp) {
          approvalsToSend.push({
            orderSplitId,
            requestType: "PRICE CHANGE",
            requestedBy: user.id,
            status: "Pending",
            customer: subOrderData.subOrder.customer,
            orderAmount: newPrice.toString(),
            orderId: subOrderData.subOrder.id,
            details: {
              soNumber: subOrderData.subOrder.id,
              customer: subOrderData.subOrder.customer,
              orderDate: subOrderData.subOrder.orderDate,
              totalValue: subOrderData.subOrder.totalValue,
              opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
              salesPerson: selectedOrder.salesPerson || "N/A",
              crdd: subOrderData.subOrder.requestedDeliveryDate,
              quantity: product.quantity,
              changedProducts: [
                {
                  materialCode: product.code,
                  materialDescription: product.name,
                  wattPeak: product.wattPeak,
                  oldQuantity: product.oldQuantity || product.quantity,
                  newQuantity: product.quantity,
                  oldPricePerWp: product.oldPricePerWp,
                  pricePerWp: newPrice,
                  total: product.quantity * newPrice,
                  reason,
                  salesOrderItem: product.salesOrderItem || "000010",
                },
              ],
            },
          });
        }
      });
    }
  
    // 4️⃣ Edited SAP line items (existing, not new)
    const editedLineItems = editData?.subOrder.products
      .filter(p => !p.isNew && !p.isRemoved && p.quantity !== p.oldQuantity && p.reason)
      .map(p => ({
        materialCode: p.code,
        materialDescription: p.name,
        wattPeak: p.wattPeak,
        oldQuantity: p.oldQuantity,
        newQuantity: p.quantity,
        oldPricePerWp: p.oldPricePerWp,
        pricePerWp: p.pricePerWp,
        total: p.quantity * p.pricePerWp,
        reason: p.reason,
        salesOrderItem: p.salesOrderItem,
      }));
  
    if (editedLineItems.length > 0) {
      approvalsToSend.push({
        orderSplitId,
        requestType: "LINE ITEM UPDATE",
        requestedBy: user.id,
        status: "Pending",
        customer: subOrderData.subOrder.customer,
        orderAmount: subOrderData.subOrder.totalValue.toString(),
        orderId: subOrderData.subOrder.id,
        details: {
          soNumber: subOrderData.subOrder.id,
          customer: subOrderData.subOrder.customer,
          orderDate: subOrderData.subOrder.orderDate,
          totalValue: subOrderData.subOrder.totalValue,
          opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
          salesPerson: selectedOrder.salesPerson || "N/A",
          crdd: subOrderData.subOrder.requestedDeliveryDate,
          quantity: editedLineItems.reduce((sum, p) => sum + p.newQuantity, 0),
          changedProducts: editedLineItems,
        },
      });
    }
  
    // 5️⃣ Newly added line items
    const newLineItems = editData?.subOrder.products
      .filter(p => p.isNew && !p.isRemoved && p.reason)
      .map(p => ({
        materialCode: p.code,
        materialDescription: p.name,
        wattPeak: p.wattPeak,
        oldQuantity: p.oldQuantity || 0,
        newQuantity: p.quantity,
        oldPricePerWp: p.oldPricePerWp,
        pricePerWp: p.pricePerWp,
        total: p.totalValue,
        reason: p.reason || "N/A",
        isNew: p.isNew,
        salesOrderItem: p.salesOrderItem,
      }));
  
    if (newLineItems.length > 0) {
      approvalsToSend.push({
        orderSplitId,
        requestType: "LINE ITEM",
        requestedBy: user.id,
        status: "Pending",
        customer: subOrderData.subOrder.customer,
        orderAmount: subOrderData.subOrder.totalValue.toString(),
        orderId: subOrderData.subOrder.id,
        details: {
          soNumber: subOrderData.subOrder.id,
          customer: subOrderData.subOrder.customer,
          orderDate: subOrderData.subOrder.orderDate,
          totalValue: subOrderData.subOrder.totalValue,
          opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
          salesPerson: selectedOrder.salesPerson || "N/A",
          crdd: subOrderData.subOrder.requestedDeliveryDate,
          quantity: newLineItems.reduce((sum, p) => sum + p.newQuantity, 0),
          changedProducts: newLineItems,
        },
      });
    }
  
    // 🔄 Approval section quantity changes
  approvals
    .filter(a => (a.requestType === "LINE ITEM" || a.requestType === "PRICE CHANGE") && a.orderSplitId === splitId)
    .forEach((approval, approvalIndex) => {
      approval.details.changedProducts?.forEach((product, productIndex) => {
        const key = `${approvalIndex}-${productIndex}`;
        const editedQuantity = editedApprovalQuantities[key];
        const reason = approvalQtyReasons[key];
  
        if (editedQuantity !== undefined && editedQuantity !== product.newQuantity && reason) {
          approvalsToSend.push({
            orderSplitId,
            requestType: "LINE ITEM UPDATE",
            requestedBy: user.id,
            status: "Pending",
            customer: subOrderData.subOrder.customer,
            orderAmount: subOrderData.subOrder.totalValue.toString(),
            orderId: subOrderData.subOrder.id,
            details: {
              soNumber: subOrderData.subOrder.id,
              customer: subOrderData.subOrder.customer,
              orderDate: subOrderData.subOrder.orderDate,
              totalValue: subOrderData.subOrder.totalValue,
              opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
              salesPerson: selectedOrder.salesPerson || "N/A",
              crdd: subOrderData.subOrder.requestedDeliveryDate,
              quantity: editedQuantity,
              changedProducts: [
                {
                  materialCode: product.materialCode,
                  materialDescription: product.materialDescription,
                  wattPeak: product.wattPeak,
                  oldQuantity: product.oldQuantity,
                  newQuantity: editedQuantity,
                  oldPricePerWp: product.pricePerWp,
                  pricePerWp: product.pricePerWp,
                  total: editedQuantity * product.pricePerWp,
                  reason: reason,
                  salesOrderItem: product.salesOrderItem,
                },
              ],
            },
          });
        }
      });
    });
  
    // 6️⃣ Payment approvals
   // 6️⃣ Payment approvals
  if (isNonEmptyObject(editExtractedData)) {
    approvalsToSend.push({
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
          salesPerson: selectedOrder.salesPerson || "N/A",
          totalValue: subOrderData.masterOrder.totalValue,
          quantity: subOrderData.masterOrder.quantity,
          crdd: subOrderData.masterOrder.orderDate,
        },
        extractedData: editExtractedData,
      },
    });
  
    // 🔑 clear right away so double click won't add PAYMENT again
    setEditExtractedData(null);
    setShowExtractedData(false);
    setIsEditingExtracted(false);
    useDocumentStore.getState().clearExtractedData();
  }
  
  
    // 7️⃣ Delivery edits
    const deliveryApprovals = pendingApprovals.filter(a => a.requestType === "DELIVERY_EDIT");
    if (deliveryApprovals.length > 0) approvalsToSend.push(...deliveryApprovals);
  
    console.log("Total approvals to send:", approvalsToSend.length);
    if (approvalsToSend.length === 0) {
      toast.warn("No changes to send for approval");
      return;
    }
  
     console.log('approvalsToSend',approvalsToSend);
    // 8️⃣ Send all approvals
  // 9️⃣ Reset states after sending
  try {
    for (const req of approvalsToSend) {
      const updateExistingLineItems = async (
        subOrderId: string,
        changedProducts: any[],
        orderSplitId: string
      ) => {
        if (!changedProducts || changedProducts.length === 0) return;
        console.log(`Updating LINE_ITEMs for subOrder ${subOrderId}`);
        console.log("Products to update:", JSON.stringify(changedProducts, null, 2));
        for (const product of changedProducts) {
          if (product.salesOrderItem) {
            console.log(
              `Updating salesOrderItem=${product.salesOrderItem}, newQuantity=${product.newQuantity}, materialCode=${product.materialCode}`
            );
            await updateLineItem(subOrderId, product.salesOrderItem, product.newQuantity, orderSplitId);
          } else {
            console.log(
              `Sending NEW line item for approval: materialCode=${product.materialCode}, newQuantity=${product.newQuantity}`
            );
          }
        }
      };
  
      if (
        (req.requestType === "LINE ITEM" || req.requestType === "LINE ITEM UPDATE") &&
        req.details.changedProducts
      ) {
        await updateExistingLineItems(subOrderData.subOrder.id, req.details.changedProducts, orderSplitId);
      }
  
      await sendApprovalRequest(req);
      await addActivityComment(
        "Approval Sent",
        `${req.requestType} approval sent for sub-order ${subOrderData.subOrder.id}`
      );
      toast.success(`${req.requestType} approval request sent!`);
    }
  
    // ✅ Reset states so PAYMENT approval isn't sent again
      setEditExtractedData(null); 
    setPendingApprovals([]);
    setShowLineItemInputs(false);
    setEditedApprovalPrices({});
    setApprovalReasons({});
    setEditingApprovalPrice(null);
    setIsPriceEditingMode(false);
    setIsEditingExtracted(false);
    setShowExtractedData(false);
    // 🔑 clears extracted payload
  
    setEditData(prev => ({
      ...prev,
      subOrder: {
        ...prev.subOrder,
        products: prev.subOrder.products.map(p => ({
          ...p,
          isNew: false,
          oldQuantity: p.quantity,
          oldPricePerWp: p.pricePerWp,
          reason: "",
        })),
      },
    }));
  
    await fetchApprovals();
  } catch (error: any) {
    console.error("Error sending approval request:", error);
    toast.error(
      error.response?.data?.message || error.message || "Failed to send approval requests"
    );
  }
  
  };*/


  const handleSendAllApprovals = async () => {
    if (!orderSplitId || !user?.id || !subOrderData) {
      toast.error("Missing order or user information");
      return;
    }

    if (!validatePriceChanges()) {
      toast.error("For Price Change requests, the Price Per Wp entered should be greater than the Min Price Per Wp");
      return;
    }
    console.log('editExtractedData', editExtractedData);

    if (editExtractedData === null) {
      console.log("No extracted data — skipping PAYMENT approval.");
    }

    const approvalsToSend: any[] = [];
    console.log("=== Starting Approval Detection ===");

    // 1️⃣ Pending approvals
    if (pendingApprovals.length > 0) {
      approvalsToSend.push(...pendingApprovals);
      console.log("Pending approvals found:", pendingApprovals.length);
    }

    // 2️⃣ Price changes from main products (BOTH showLineItemInputs and !showLineItemInputs)
    const mainProducts = editData?.subOrder.products || [];
    mainProducts.forEach((product, index) => {
      const key = `main-${index}`;
      const newPrice = editedApprovalPrices[key] ?? product.pricePerWp;
      const reason = approvalReasons[key] ?? product.reason;

      // Check if this is a price change (either from editedApprovalPrices or direct price change)
      const hasPriceChange = newPrice !== product.oldPricePerWp;

      if (reason && hasPriceChange) {
        approvalsToSend.push({
          orderSplitId,
          requestType: "PRICE CHANGE",
          requestedBy: user.id,
          status: "Pending",
          customer: subOrderData.subOrder.customer,
          orderAmount: newPrice.toString(),
          orderId: subOrderData.subOrder.id,
          details: {
            soNumber: subOrderData.subOrder.id,
            customer: subOrderData.subOrder.customer,
            orderDate: subOrderData.subOrder.orderDate,
            totalValue: subOrderData.subOrder.totalValue,
            opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
            salesPerson: selectedOrder.salesPerson || "N/A",
            crdd: subOrderData.subOrder.requestedDeliveryDate,
            quantity: product.quantity,
            changedProducts: [
              {
                materialCode: product.code,
                materialDescription: product.name,
                wattPeak: product.wattPeak,
                oldQuantity: product.oldQuantity || product.quantity,
                newQuantity: product.quantity,
                oldPricePerWp: product.oldPricePerWp,
                pricePerWp: newPrice,
                total: product.quantity * newPrice,
                reason,
                salesOrderItem: product.salesOrderItem || "000010",
              },
            ],
          },
        });
      }
    });

    // 3️⃣ Price changes from approvals section (existing approvals being edited)
    approvals
      .filter(a => (a.requestType === "LINE ITEM" || a.requestType === "PRICE CHANGE") && a.orderSplitId === splitId)
      .forEach((approval, approvalIndex) => {
        approval.details.changedProducts?.forEach((product, productIndex) => {
          const key = `${approvalIndex}-${productIndex}`;
          const editedPrice = editedApprovalPrices[key];
          const reason = approvalReasons[key];

          // Check if there's a price change in the approvals section
          if (editedPrice !== undefined && editedPrice !== product.pricePerWp && reason) {
            approvalsToSend.push({
              orderSplitId,
              requestType: "PRICE CHANGE",
              requestedBy: user.id,
              status: "Pending",
              customer: subOrderData.subOrder.customer,
              orderAmount: editedPrice.toString(),
              orderId: subOrderData.subOrder.id,
              details: {
                soNumber: subOrderData.subOrder.id,
                customer: subOrderData.subOrder.customer,
                orderDate: subOrderData.subOrder.orderDate,
                totalValue: subOrderData.subOrder.totalValue,
                opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
                salesPerson: selectedOrder.salesPerson || "N/A",
                crdd: subOrderData.subOrder.requestedDeliveryDate,
                quantity: product.newQuantity || product.quantity,
                changedProducts: [
                  {
                    materialCode: product.materialCode,
                    materialDescription: product.materialDescription,
                    wattPeak: product.wattPeak,
                    oldQuantity: product.oldQuantity,
                    newQuantity: product.newQuantity || product.quantity,
                    oldPricePerWp: product.pricePerWp,
                    pricePerWp: editedPrice,
                    total: (product.newQuantity || product.quantity) * editedPrice,
                    reason,
                    salesOrderItem: product.salesOrderItem,
                  },
                ],
              },
            });
          }
        });
      });

    // 4️⃣ Edited SAP line items (existing, not new)
    const editedLineItems = editData?.subOrder.products
      .filter(p => !p.isNew && !p.isRemoved && p.quantity !== p.oldQuantity && p.reason)
      .map(p => ({
        materialCode: p.code,
        materialDescription: p.name,
        wattPeak: p.wattPeak,
        oldQuantity: p.oldQuantity,
        newQuantity: p.quantity,
        oldPricePerWp: p.oldPricePerWp,
        pricePerWp: p.pricePerWp,
        total: p.quantity * p.pricePerWp,
        reason: p.reason,
        salesOrderItem: p.salesOrderItem,
      }));

    if (editedLineItems.length > 0) {
      approvalsToSend.push({
        orderSplitId,
        requestType: "LINE ITEM UPDATE",
        requestedBy: user.id,
        status: "Pending",
        customer: subOrderData.subOrder.customer,
        orderAmount: subOrderData.subOrder.totalValue.toString(),
        orderId: subOrderData.subOrder.id,
        details: {
          soNumber: subOrderData.subOrder.id,
          customer: subOrderData.subOrder.customer,
          orderDate: subOrderData.subOrder.orderDate,
          totalValue: subOrderData.subOrder.totalValue,
          opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
          salesPerson: selectedOrder.salesPerson || "N/A",
          crdd: subOrderData.subOrder.requestedDeliveryDate,
          quantity: editedLineItems.reduce((sum, p) => sum + p.newQuantity, 0),
          changedProducts: editedLineItems,
        },
      });
    }

    // 5️⃣ Newly added line items
    const newLineItems = editData?.subOrder.products
      .filter(p => p.isNew && !p.isRemoved && p.reason)
      .map(p => ({
        materialCode: p.code,
        materialDescription: p.name,
        wattPeak: p.wattPeak,
        oldQuantity: p.oldQuantity || 0,
        newQuantity: p.quantity,
        oldPricePerWp: p.oldPricePerWp,
        pricePerWp: p.pricePerWp,
        total: p.totalValue,
        reason: p.reason || "N/A",
        isNew: p.isNew,
        salesOrderItem: p.salesOrderItem,
      }));

    if (newLineItems.length > 0) {
      approvalsToSend.push({
        orderSplitId,
        requestType: "LINE ITEM",
        requestedBy: user.id,
        status: "Pending",
        customer: subOrderData.subOrder.customer,
        orderAmount: subOrderData.subOrder.totalValue.toString(),
        orderId: subOrderData.subOrder.id,
        details: {
          soNumber: subOrderData.subOrder.id,
          customer: subOrderData.subOrder.customer,
          orderDate: subOrderData.subOrder.orderDate,
          totalValue: subOrderData.subOrder.totalValue,
          opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
          salesPerson: selectedOrder.salesPerson || "N/A",
          crdd: subOrderData.subOrder.requestedDeliveryDate,
          quantity: newLineItems.reduce((sum, p) => sum + p.newQuantity, 0),
          changedProducts: newLineItems,
        },
      });
    }

    // 6️⃣ Approval section quantity changes
    approvals
      .filter(a => (a.requestType === "LINE ITEM" || a.requestType === "PRICE CHANGE") && a.orderSplitId === splitId)
      .forEach((approval, approvalIndex) => {
        approval.details.changedProducts?.forEach((product, productIndex) => {
          const key = `${approvalIndex}-${productIndex}`;
          const editedQuantity = editedApprovalQuantities[key];
          const reason = approvalQtyReasons[key];

          if (editedQuantity !== undefined && editedQuantity !== product.newQuantity && reason) {
            approvalsToSend.push({
              orderSplitId,
              requestType: "LINE ITEM UPDATE",
              requestedBy: user.id,
              status: "Pending",
              customer: subOrderData.subOrder.customer,
              orderAmount: subOrderData.subOrder.totalValue.toString(),
              orderId: subOrderData.subOrder.id,
              details: {
                soNumber: subOrderData.subOrder.id,
                customer: subOrderData.subOrder.customer,
                orderDate: subOrderData.subOrder.orderDate,
                totalValue: subOrderData.subOrder.totalValue,
                opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
                salesPerson: selectedOrder.salesPerson || "N/A",
                crdd: subOrderData.subOrder.requestedDeliveryDate,
                quantity: editedQuantity,
                changedProducts: [
                  {
                    materialCode: product.materialCode,
                    materialDescription: product.materialDescription,
                    wattPeak: product.wattPeak,
                    oldQuantity: product.oldQuantity,
                    newQuantity: editedQuantity,
                    oldPricePerWp: product.pricePerWp,
                    pricePerWp: product.pricePerWp,
                    total: editedQuantity * product.pricePerWp,
                    reason: reason,
                    salesOrderItem: product.salesOrderItem,
                  },
                ],
              },
            });
          }
        });
      });

    // 7️⃣ Payment approvals
    if (isNonEmptyObject(editExtractedData)) {
      approvalsToSend.push({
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
            salesPerson: selectedOrder.salesPerson || "N/A",
            totalValue: subOrderData.masterOrder.totalValue,
            quantity: subOrderData.masterOrder.quantity,
            crdd: subOrderData.masterOrder.orderDate,
          },
          extractedData: editExtractedData,
        },
      });

      // 🔑 clear right away so double click won't add PAYMENT again
      setEditExtractedData(null);
      setShowExtractedData(false);
      setIsEditingExtracted(false);
      useDocumentStore.getState().clearExtractedData();
    }

    // 8️⃣ Delivery edits
    const deliveryApprovals = pendingApprovals.filter(a => a.requestType === "DELIVERY_EDIT");
    if (deliveryApprovals.length > 0) approvalsToSend.push(...deliveryApprovals);

    console.log("Total approvals to send:", approvalsToSend.length);
    if (approvalsToSend.length === 0) {
      toast.warn("No changes to send for approval");
      return;
    }

    console.log('approvalsToSend', approvalsToSend);

    // 9️⃣ Send all approvals
    try {
      for (const req of approvalsToSend) {
        const updateExistingLineItems = async (
          subOrderId: string,
          changedProducts: any[],
          orderSplitId: string
        ) => {
          if (!changedProducts || changedProducts.length === 0) return;
          console.log(`Updating LINE_ITEMs for subOrder ${subOrderId}`);
          console.log("Products to update:", JSON.stringify(changedProducts, null, 2));
          for (const product of changedProducts) {
            if (product.salesOrderItem) {
              console.log(
                `Updating salesOrderItem=${product.salesOrderItem}, newQuantity=${product.newQuantity}, materialCode=${product.materialCode}`
              );
              await updateLineItem(subOrderId, product.salesOrderItem, product.newQuantity, orderSplitId);
            } else {
              console.log(
                `Sending NEW line item for approval: materialCode=${product.materialCode}, newQuantity=${product.newQuantity}`
              );
            }
          }
        };

        if (
          (req.requestType === "LINE ITEM" || req.requestType === "LINE ITEM UPDATE") &&
          req.details.changedProducts
        ) {
          await updateExistingLineItems(subOrderData.subOrder.id, req.details.changedProducts, orderSplitId);
        }

        await sendApprovalRequest(req);
        await addActivityComment(
          "Approval Sent",
          `${req.requestType} approval sent for sub-order ${subOrderData.subOrder.id}`
        );
        toast.success(`${req.requestType} approval request sent!`);
      }

      // ✅ Reset states so PAYMENT approval isn't sent again
      setEditExtractedData(null);
      setPendingApprovals([]);
      setShowLineItemInputs(false);
      setEditedApprovalPrices({});
      setApprovalReasons({});
      setEditingApprovalPrice(null);
      setIsPriceEditingMode(false);
      setIsEditingExtracted(false);
      setShowExtractedData(false);

      setEditData(prev => ({
        ...prev,
        subOrder: {
          ...prev.subOrder,
          products: prev.subOrder.products.map(p => ({
            ...p,
            isNew: false,
            oldQuantity: p.quantity,
            oldPricePerWp: p.pricePerWp,
            reason: "",
          })),
        },
      }));

      await fetchApprovals();
    } catch (error: any) {
      console.error("Error sending approval request:", error);
      toast.error(
        error.response?.data?.message || error.message || "Failed to send approval requests"
      );
    }
  };

  const handleCancelApprovalPrice = (approvalIndex: number, productIndex: number) => {
    setEditedApprovalPrices(prev => {
      const newState = { ...prev };
      delete newState[`${approvalIndex}-${productIndex}`];
      return newState;
    });
    setEditingApprovalPrice(null);
  };


  const handleApprovalReasonChange = (approvalIndex: number, productIndex: number, reason: string) => {
    setApprovalReasons(prev => ({
      ...prev,
      [`${approvalIndex}-${productIndex}`]: reason
    }));
  };

  const isNonEmptyObject = (obj: any) =>
    obj && typeof obj === "object" && Object.values(obj).some(v => v !== "" && v !== null && v !== undefined);

  const handleExceptionApporval = async () => {
    if (!orderSplitId || !user?.id || !subOrderData) {
      toast.error("Missing order or user information");
      return;
    }

    let req = {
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
    }

    try {
      console.log("Sending approval request:", req);
      await sendApprovalRequest(req);

      // Add activity comment for exception sent
      await addActivityComment(
        "Exception Sent",
        `Exception approval sent for sub-order ${subOrderData.subOrder.id}`
      );

      toast.success(`Exception approval request sent!`);
      await fetchApprovals();
    } catch (error: any) {
      console.error("Error sending approval request:", error); // Add detailed logging
      const errorMessage = error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Failed to send one or more approval requests";
      toast.error(errorMessage);
    }
  };

  const handleEditPriceAll = () => {
    setIsPriceEditingMode(true);
    setPricePerWp(true);

    setEditData(prev => {
      if (!prev) return prev;

      // Create a copy of products with editing enabled
      const updatedProducts = prev.subOrder.products.map(product => ({
        ...product,
        isEditingPrice: true
      }));

      return {
        ...prev,
        subOrder: {
          ...prev.subOrder,
          products: updatedProducts
        }
      };
    });
  };

  const validateTotalQuantity = (products: Product[]): boolean => {
    const activeProducts = products.filter(p => !p.isRemoved);
    const currentTotal = activeProducts.reduce((sum, product) => sum + product.quantity, 0);

    return currentTotal === originalTotalQuantity;
  };


  // Add this function to save all price changes
  const handleSaveAllPrices = () => {
    if (!editData) return;

    const changedProducts = editData.subOrder.products.filter(p => {
      return p.reason && p.pricePerWp !== p.oldPricePerWp;
    });

    if (changedProducts.length === 0) {
      toast.warn("⚠️ No valid price changes found");
      return;
    }

    const newApprovals = changedProducts.map(product => ({
      orderSplitId,
      requestType: "PRICE CHANGE",
      requestedBy: user.id,
      status: "Pending",
      customer: editData.subOrder.customer,
      orderAmount: product.pricePerWp.toString(),
      orderId: editData.subOrder.id,
      details: {
        soNumber: editData.subOrder.id,
        customer: editData.subOrder.customer,
        orderDate: editData.subOrder.orderDate,
        totalValue: editData.subOrder.totalValue,
        opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
        salesPerson: selectedOrder.salesPerson || "N/A",
        crdd: editData.subOrder.requestedDeliveryDate,
        quantity: product.quantity,
        changedProducts: [
          {
            materialCode: product.code,
            materialDescription: product.name,
            wattPeak: product.wattPeak,
            oldQuantity: product.oldQuantity || product.quantity,
            newQuantity: product.quantity,
            oldPricePerWp: product.oldPricePerWp,
            pricePerWp: product.pricePerWp,
            total: product.totalValue,
            reason: product.reason,
          },
        ],
      },
    }));

    setPendingApprovals(prev => [...prev, ...newApprovals]);

    toast.success(
      `✅ ${newApprovals.length} PRICE CHANGE approval(s) saved! Will be sent when you click 'Send for Approval'.`
    );

    setIsPriceEditingMode(false);
    setEditingPriceIndex(null);
    setPricePerWp(false);
  };

  // Modify the handleCancelAllPrices function:
  const handleCancelAllPrices = () => {
    setIsPriceEditingMode(false);
    setPricePerWp(false);
    setEditData(prev => {
      if (!prev) return prev;

      // Revert to original prices
      const updatedProducts = prev.subOrder.products.map(product => ({
        ...product,
        pricePerWp: product.oldPricePerWp || product.pricePerWp,
        totalValue: product.quantity * (product.oldPricePerWp || product.pricePerWp),
        isEditingPrice: false,
        reason: ""
      }));

      const totalValue = updatedProducts
        .filter(p => !p.isRemoved)
        .reduce((sum, product) => sum + product.totalValue, 0);

      return {
        ...prev,
        subOrder: {
          ...prev.subOrder,
          products: updatedProducts,
          totalValue
        },
        payment: {
          ...prev.payment,
          totalAmount: totalValue
        }
      };
    });
  };


  // Calculate if send for approval button should be enabled
  /* const isSendForApprovalEnabled = () => {
     if (!subOrderData) return false;
 
     const totalValue = subOrderData.subOrder.totalValue;
     const extractedAmount = editExtractedData?.amount ? parseFloat(editExtractedData.amount) : 0;
     const ledgerAmountValue = ledgerAmount || 0;
 
     // Check if ledger amount + extracted amount >= total value
     const isAmountSufficient = (ledgerAmountValue + extractedAmount) >= totalValue;
 
     // Check if we have extracted data (document uploaded)
     const hasExtractedData = isNonEmptyObject(editExtractedData);
 
     // Enable button if:
     // 1. Amount is sufficient OR
     // 2. Ledger amount is less than total value but we have extracted data
     return isAmountSufficient || (ledgerAmountValue < totalValue && hasExtractedData);
   };*/

  const isSendForApprovalEnabled = () => {
    if (!subOrderData) return false;

    const totalValue = subOrderData.subOrder.totalValue;
    const extractedAmount = editExtractedData?.amount ? parseFloat(editExtractedData.amount) : 0;
    const ledgerAmountValue = ledgerAmount || 0;

    const hasPaymentApproval = isNonEmptyObject(editExtractedData);
    const isAmountSufficient = (ledgerAmountValue + extractedAmount) >= totalValue;

    // ✅ New logic:
    // - If PAYMENT approval → require sufficient amount
    // - If not PAYMENT approval → always allow (other approvals)
    if (hasPaymentApproval) {
      return isAmountSufficient;
    }

    return true;
  };

  const handleUpdateLineItem = async (productIndex: number) => {
    if (!editData || !orderSplitId || !user?.id) {
      toast.error("Missing required data");
      return;
    }

    const product = editData.subOrder.products[productIndex];

    if (!product.reason) {
      toast.warn("Please provide a reason for the quantity change");
      return;
    }

    if (product.quantity === product.oldQuantity) {
      toast.warn("No change in quantity");
      return;
    }

    if (product.quantity <= 0) {
      toast.error("Quantity must be greater than 0");
      return;
    }

    try {
      setUpdatingLineItem(productIndex);

      // Call the updateLineItem function from the store
      await updateLineItem(
        editData.subOrder.id,
        product.salesOrderItem || "000010",
        product.quantity,
        orderSplitId,
        product.code,
        product.reason
      );

      // Add activity comment
      await addActivityComment(
        "Line Item Updated",
        `Line item updated for material ${product.code}: ${product.oldQuantity} → ${product.quantity}. Reason: ${product.reason}`
      );

      // Refresh approvals
      await fetchApprovals();

      // Reset editing state
      setEditingLineItemIndex(null);
      setLineItemChanged(false);

      toast.success("Line item updated successfully and approval request sent");
    } catch (error: any) {
      console.error("Error updating line item:", error);
      toast.error(error.response?.data?.message || "Failed to update line item");
    } finally {
      setUpdatingLineItem(null);
    }
  };

  // Enable quantity editing mode for all products
  const handleEditQuantityAll = () => {
    setIsQuantityEditingMode(true);
    setQuantityChanged(true);

    setEditData(prev => {
      if (!prev) return prev;

      const updatedProducts = prev.subOrder.products.map(product => ({
        ...product,
        isEditingQuantity: true
      }));

      return {
        ...prev,
        subOrder: {
          ...prev.subOrder,
          products: updatedProducts
        }
      };
    });
  };

  // Save all quantity changes
  const handleSaveAllQuantities = () => {
    if (!editData) return;

    const changedProducts = editData.subOrder.products.filter(p => {
      return p.reason && p.quantity !== p.oldQuantity;
    });

    if (changedProducts.length === 0) {
      toast.warn("⚠️ No valid quantity changes found");
      return;
    }

    const newApprovals = changedProducts.map(product => ({
      orderSplitId,
      requestType: "LINE_ITEM",
      requestedBy: user.id,
      status: "Pending",
      customer: editData.subOrder.customer,
      orderAmount: editData.subOrder.totalValue.toString(),
      orderId: editData.subOrder.id,
      details: {
        soNumber: editData.subOrder.id,
        customer: editData.subOrder.customer,
        orderDate: editData.subOrder.orderDate,
        totalValue: editData.subOrder.totalValue,
        opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
        salesPerson: selectedOrder.salesPerson || "N/A",
        crdd: editData.subOrder.requestedDeliveryDate,
        quantity: product.quantity,
        changedProducts: [
          {
            materialCode: product.code,
            materialDescription: product.name,
            wattPeak: product.wattPeak,
            oldQuantity: product.oldQuantity || product.quantity,
            newQuantity: product.quantity,
            oldPricePerWp: product.oldPricePerWp,
            pricePerWp: product.pricePerWp,
            total: product.totalValue,
            reason: product.reason,
            salesOrderItem: product.salesOrderItem || "000010",
          },
        ],
      },
    }));

    setPendingApprovals(prev => [...prev, ...newApprovals]);

    toast.success(
      `✅ ${newApprovals.length} LINE ITEM approval(s) saved! Will be sent when you click 'Send for Approval'.`
    );

    setIsQuantityEditingMode(false);
    setEditingQuantityIndex(null);
    setQuantityChanged(false);
  };

  // Cancel all quantity changes
  const handleCancelAllQuantities = () => {
    setIsQuantityEditingMode(false);
    setQuantityChanged(false);
    setEditData(prev => {
      if (!prev) return prev;

      // Revert to original quantities
      const updatedProducts = prev.subOrder.products.map(product => ({
        ...product,
        quantity: product.oldQuantity || product.quantity,
        totalValue: (product.oldQuantity || product.quantity) * product.pricePerWp,
        isEditingQuantity: false,
        reason: ""
      }));

      const totalValue = updatedProducts
        .filter(p => !p.isRemoved)
        .reduce((sum, product) => sum + product.totalValue, 0);

      return {
        ...prev,
        subOrder: {
          ...prev.subOrder,
          products: updatedProducts,
          totalValue
        },
        payment: {
          ...prev.payment,
          totalAmount: totalValue
        }
      };
    });
  };

  // Handle individual quantity change
  const handleQuantityChange = (index: number, newQuantity: number) => {
    setEditData(prev => {
      if (!prev) return prev;

      const updatedProducts = [...prev.subOrder.products];
      const product = { ...updatedProducts[index] };

      product.quantity = newQuantity;
      product.totalValue = newQuantity * product.pricePerWp;

      updatedProducts[index] = product;

      const totalValue = updatedProducts
        .filter(p => !p.isRemoved)
        .reduce((sum, p) => sum + p.totalValue, 0);

      return {
        ...prev,
        subOrder: {
          ...prev.subOrder,
          products: updatedProducts,
          totalValue
        },
        payment: {
          ...prev.payment,
          totalAmount: totalValue
        }
      };
    });
  };

  const handleApprovalQuantityChange = (
    approvalIndex: number,
    productIndex: number,
    newQuantity: number
  ) => {
    setEditedApprovalQuantities(prev => ({
      ...prev,
      [`${approvalIndex}-${productIndex}`]: newQuantity
    }));
  };

  const handleApprovalQtyReasonChange = (
    approvalIndex: number,
    productIndex: number,
    reason: string
  ) => {
    setApprovalQtyReasons(prev => ({
      ...prev,
      [`${approvalIndex}-${productIndex}`]: reason
    }));
  };

  useEffect(() => {
    setLocalApprovals(approvals);
  }, [approvals]);



  const handleApprovalsReasonChange = (
    approvalIndex: number,
    productIndex: number,
    reason: string
  ) => {
    setLocalApprovals((prev) => {
      const updated = [...prev];
      const approval = { ...updated[approvalIndex] };
      const changedProducts = [...approval.details.changedProducts];
      const product = { ...changedProducts[productIndex], reason };

      changedProducts[productIndex] = product;
      approval.details = { ...approval.details, changedProducts };
      updated[approvalIndex] = approval;
      return updated;
    });
  };

  if (isLoading) {
    return <div className="p-6">Loading suborder details...</div>;
  }
  if (!subOrderData) {
    return <div className="p-6">No suborder data available</div>;
  }

  return (
    <div className="rounded-lg space-y-6 p-4">
      <div className="bg-white p-4 shadow-sm rounded-md">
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
          </button>
        </div>
        <Stepper
          currentStep={currentStep}
          steps={[
            { title: "Order Placed" },
            { title: "SO Created" },
            { title: "In Production" },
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
                {/*
                <button onClick={handleSave} className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">
                  Save
                </button>
                */}
                <button onClick={handleCancel} className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50">
                  Cancel
                </button>
              </>
            ) : (
              <button onClick={handleEdit} className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50">
                Edit
              </button>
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
            <div>
              {subOrderData?.masterOrder?.orderDate
                ? new Date(subOrderData.masterOrder.orderDate)
                  .toLocaleDateString("en-GB") // gives DD/MM/YYYY
                  .replace(/\//g, "-")         // replace / with -
                : ""}
            </div>
          </div>
          <div>
            <div className="text-gray-500">Total Value</div>
            <div>₹{totalAmount}</div>
          </div>
        </div>

        <h3 className="font-medium text-blue-800 mb-4 mt-4">Master Order Detail</h3>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-6 text-sm">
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
            <div>
              {subOrderData?.masterOrder?.orderDate
                ? new Date(subOrderData.masterOrder.orderDate)
                  .toLocaleDateString("en-GB") // gives DD/MM/YYYY
                  .replace(/\//g, "-")         // replace / with -
                : ""}
            </div>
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
      <div className="bg-[#FFFFFF] p-4 rounded-md shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-blue-800">Product Details</h3>
          {/* Add this below the Product Details header */}
          <div className="text-sm text-gray-600">
            Total Quantity:
            <span className={`ml-2 font-semibold ${editData &&
              editData.subOrder.products.filter(p => !p.isRemoved).reduce((sum, p) => sum + p.quantity, 0) === originalTotalQuantity
              ? 'text-green-600'
              : 'text-red-600'
              }`}>
              {editData ? editData.subOrder.products.filter(p => !p.isRemoved).reduce((sum, p) => sum + p.quantity, 0) : 0}
            </span>
            <span className="text-gray-500"> / {originalTotalQuantity} (Original)</span>
          </div>

          {isEditing && (
            <div className="flex gap-2">
              <button
                onClick={handleAddLineItem}
                disabled={pricePerWp}
                className={`px-3 py-1 text-sm border rounded ${pricePerWp
                  ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                  : "text-blue-600 hover:bg-blue-50"
                  }`}
              >
                Add Line Item
              </button>
              {!isPriceEditingMode ? (
                <button
                  onClick={handleEditPriceAll}
                  disabled={lineItemChanged}
                  className={`px-3 py-1 text-sm border rounded ${lineItemChanged
                    ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                    : "text-blue-600 hover:bg-blue-50"
                    }`}
                >
                  Edit Price
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={handleSaveAllPrices}
                    className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    Save All Prices
                  </button>
                  <button
                    onClick={handleCancelAllPrices}
                    className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Line Item Inputs */}
        {showLineItemInputs && editData?.subOrder.products.filter(p => !p.isRemoved).map((product, index) => (
          <div key={index} className="grid grid-cols-2 md:grid-cols-10 gap-6 text-sm mb-4 p-3 border rounded-md bg-white relative">
            {/* Remove Button */}
            <div>
              <div className="text-gray-500">Material Code</div>
              {(isEditing || product.isNew) ? (
                <input
                  type="text"
                  value={product.code}
                  onChange={(e) => handleInputChange("subOrder", `products.${index}.code`, e.target.value)}
                  className="border rounded p-1 w-full"
                />
              ) : (
                <div className="text-blue-600 underline cursor-pointer" onClick={() => navigateToBom(product.code as string)}>
                  {product.code}
                </div>
              )}
              {prices?.find(p => p.Material === product.code) && (
                <div className="mt-2 p-2 border rounded bg-gray-50 text-xs">
                  {(() => {
                    const matched = prices.find(p => p.Material === product.code);
                    return (
                      <>
                        <div><strong>{matched.Material_Description}</strong></div>
                        <div>Price: {matched.Amount} {matched.Condition_Currency}</div>
                        <div>Unit: {matched.Unit_of_Measure}</div>
                        <div>Valid: {matched.Valid_From} → {matched.Valid_To}</div>
                        <div>Watpeak: {matched.Watpeak}</div>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>

            <div>
              <div className="text-gray-500">Material Description</div>
              <div>{product.name}</div>
            </div>

            <div>
              <div className="text-gray-500">Watt Peak</div>
              <div>{product.wattPeak}</div>
            </div>

            <div>
              <div className="text-gray-500">Total Quantity</div>
              <div>
                {(() => {
                  const totalKw = product.wattPeak * product.quantity;
                  if (totalKw >= 1000_000) { // 1,000,000 W = 1 MW
                    return `${(totalKw / 1_000_000).toFixed(2)} MW`;
                  } else if (totalKw >= 1000) { // 1,000 W = 1 kW
                    return `${(totalKw / 1000).toFixed(2)} kW`;
                  } else {
                    return `${totalKw} W`;
                  }
                })()}
              </div>
            </div>



            {/*<div>
              <div className="text-gray-500">Quantity</div>
              {(isEditing || product.isNew) ? (
                <input
                  type="number"
                  value={product.quantity}
                  onChange={(e) => {
                    handleInputChange('subOrder', `products.${index}.quantity`, Number(e.target.value));
                    setEditingLineItemIndex(index);
                  }}
                  className="border rounded p-1 w-full"
                />
              ) : (
                <div>{product.quantity}</div>
              )}
            </div>*/}


            <div>
              <div className="text-gray-500">Quantity</div>
              {isEditing ? (
                <input
                  type="number"
                  value={product.quantity}
                  onChange={(e) => {
                    const newQuantity = Number(e.target.value);
                    handleInputChange('subOrder', `products.${index}.quantity`, newQuantity);

                    // Show reason input when quantity changes
                    if (newQuantity !== product.oldQuantity) {
                      setEditingLineItemIndex(index);
                    }
                  }}
                  className="border rounded p-1 w-full"
                />
              ) : (
                <div>
                  {product.quantity}
                  {product.oldQuantity && product.quantity !== product.oldQuantity && (
                    <span className="text-xs text-orange-600 ml-2">
                      (was {product.oldQuantity})
                    </span>
                  )}
                </div>
              )}

              {/* Show reason input when quantity is being edited */}
              {editingLineItemIndex === index && (
                <div className="mt-2">
                  <input
                    type="text"
                    value={product.reason || ""}
                    onChange={(e) => handleInputChange("subOrder", `products.${index}.reason`, e.target.value)}
                    placeholder="Reason for quantity change"
                    className="border rounded p-1 w-full text-xs"
                  />
                </div>
              )}
            </div>

            <div>
              <div className="text-gray-500">Price Per Wp</div>
              {(pricePerWp) ? (
                <div>
                  <input
                    type="number"
                    value={product.pricePerWp}
                    onChange={(e) => handlePriceChange(index, Number(e.target.value))}
                    className={`border rounded p-1 w-full ${priceValidationErrors[`price-${index}`] ? 'border-red-500' : ''
                      }`}
                  />
                  {priceValidationErrors[`price-${index}`] && (
                    <div className="text-red-500 text-xs mt-1">
                      {priceValidationErrors[`price-${index}`]}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <div>{product.pricePerWp}</div>
                  {product.oldPricePerWp && product.pricePerWp !== product.oldPricePerWp && (
                    <span className="text-xs text-orange-600">
                      (was {product.oldPricePerWp})
                    </span>
                  )}
                </div>
              )}
            </div>

            <div>
              <div className="text-gray-500">Total Value</div>
              <div>₹{product.totalValue.toLocaleString("en-IN")}</div>
            </div>

            <div>
              {(pricePerWp || product.isNew) && (
                <div className="space-y-2">
                  <div className="text-gray-500 text-xs">Reason for change</div>
                  <input
                    type="text"
                    value={product.reason || ""}
                    onChange={(e) => handleInputChange("subOrder", `products.${index}.reason`, e.target.value)}
                    className="border rounded p-1 w-full"
                    placeholder="Enter reason"
                  />
                </div>
              )}
            </div>

            <div>
              {/*(editingPriceIndex === index || editingLineItemIndex === index) && (
                <div className="space-y-2">
                  <div className="text-gray-500 text-xs">Reason for change</div>
                  <input
                    type="text"
                    value={product.reason || ""}
                    onChange={(e) => handleInputChange("subOrder", `products.${index}.reason`, e.target.value)}
                    className="border rounded p-1 w-full"
                    placeholder="Enter reason"
                  />
                </div>
              )*/}
            </div>

            {product.isNew && (
              <div className="flex items-center justify-center">
                <img
                  src={Delete}
                  alt="Delete"
                  className="w-1o h-10 cursor-pointer"
                  onClick={() => handleRemoveLineItem(index)}
                />
              </div>
            )}
          </div>
        ))}

        {/* Existing Product Display */}
        {/* Existing Product Display */}
        {!showLineItemInputs && editData?.subOrder.products.map((product, index) => (
          <div key={index} className="grid grid-cols-2 md:grid-cols-8 gap-6 text-sm mb-4 p-3 border rounded-md bg-white">
            <div>
              <div className="text-gray-500">Material Code</div>
              <div className="text-blue-600 underline cursor-pointer" onClick={() => navigateToBom(product.code)}>
                {product.code}
              </div>
            </div>
            <div>
              <div className="text-gray-500">Material Description</div>
              <div>{product.name}</div>
            </div>
            <div>
              <div className="text-gray-500">Watt Peak</div>
              <div>{product.wattPeak}</div>
            </div>
            <div>
              <div className="text-gray-500">Quantity</div>
              <div>{product.quantity}</div>
            </div>

                     {/* FIX: Check both pricePerWp state AND product's individual editing state */}
              <div>
                <div className="text-gray-500">Price Per Wp</div>
                {isPriceEditingMode ? (
                  <div className="space-y-1">
                    <div className="text-xs text-gray-500">Original: {product.oldPricePerWp || product.pricePerWp}</div>
                    <input
                      type="number"
                      value={product.pricePerWp}
                      onChange={(e) => handleInputChange("subOrder", `products.${index}.pricePerWp`, Number(e.target.value))}
                      className="border rounded p-1 w-full"
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div>{product.pricePerWp}</div>
                    {product.oldPricePerWp && product.pricePerWp !== product.oldPricePerWp && (
                      <span className="text-xs text-orange-600">
                        (was {product.oldPricePerWp})
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div>
                <div className="text-gray-500">Total Quantity</div>
                <div>
                  {(() => {
                    const totalKw = product.wattPeak * product.quantity;
                    if (totalKw >= 1000_000) { // 1,000,000 W = 1 MW
                      return `${(totalKw / 1_000_000).toFixed(2)} MW`;
                    } else if (totalKw >= 1000) { // 1,000 W = 1 kW
                      return `${(totalKw / 1000).toFixed(2)} kW`;
                    } else {
                      return `${totalKw} W`;
                    }
                  })()}
                </div>
              </div>
           
            <div>
              <div className="text-gray-500">Total Value</div>
              <div>₹{product.totalValue}</div>
            </div>

            <div>
              {/* Show reason input when in price editing mode */}
              {isPriceEditingMode && (
                <div className="space-y-2">
                  <div className="text-gray-500 text-xs">Reason for change</div>
                  <input
                    type="text"
                    value={product.reason || ""}
                    onChange={(e) => handleInputChange("subOrder", `products.${index}.reason`, e.target.value)}
                    className="border rounded p-1 w-full"
                    placeholder="Enter reason"
                  />
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Approval Price Editing */}
        {/* Approval Price Editing */}
        {/* Approval Price Editing */}
        {approvalsLoading ? (
          <div className="text-sm text-gray-500 mt-4">Loading approvals...</div>
        ) : (
          approvals
            .filter(
              (a) =>
                (a.requestType === "LINE ITEM" || a.requestType === "PRICE CHANGE" || a.requestType === "LINE ITEM UPDATE") &&
                a.orderSplitId === splitId
            )
            .map((approval, approvalIndex) => {
              const hasPriceChange =
                approval.requestType === "PRICE CHANGE" ||
                approval.details.changedProducts?.some((p) => p.newPrice !== undefined);

              // Get approval type display name
              const getApprovalTypeDisplay = (requestType: string) => {
                switch (requestType) {
                  case "PRICE CHANGE":
                    return "Price Change Approval";
                  case "LINE ITEM":
                    return "New Line Item Approval";
                  case "LINE ITEM UPDATE":
                    return "Line Item Update Approval";
                  default:
                    return requestType;
                }
              };

              return (
                <div key={approvalIndex}>
                  {approval.details.changedProducts?.length > 0 && (
                    <div className="mb-4 border rounded-md bg-white">
                      {/* Approval Header */}
                      <div className="bg-gray-50 px-4 py-3 border-b">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-3">
                            <h4 className="font-medium text-blue-800">
                              {getApprovalTypeDisplay(approval.requestType)}
                            </h4>
                            <span className={`text-sm font-medium px-3 py-1 rounded-full ${approval.status === "Pending"
                              ? "text-[#1D4AB8] bg-[#D4E4FE]"
                              : approval.status === "Approved"
                                ? "text-[#060505] bg-[#E3F3E6]"
                                : "text-red-700 bg-red-100"
                              }`}>
                              {approval.status}
                            </span>
                          </div>
                          <div className="text-sm text-gray-500">
                            Requested: {approval.requestedDate || new Date(approval.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>

                      {/* Approval Content */}
                      <div className="p-4">
                        <div className="grid grid-cols-2 md:grid-cols-8 gap-6 text-sm">
                          {approval.details.changedProducts.map((p, productIndex) => (
                            <React.Fragment key={productIndex}>
                              <div>
                                <div className="text-gray-500">Material Code</div>
                                <div
                                  className="text-blue-600 underline cursor-pointer"
                                  onClick={() => navigateToBom(p.materialCode)}
                                >
                                  {p.materialCode}
                                </div>
                              </div>
                              <div>
                                <div className="text-gray-500">Material Description</div>
                                <div>{p.materialDescription}</div>
                              </div>
                              <div>
                                <div className="text-gray-500">Watt Peak</div>
                                <div>{p.wattPeak}</div>
                              </div>
                              <div>
                                <div className="text-gray-500">Quantity</div>
                                {isEditing ? (
                                  <div className="space-y-2">
                                    <div className="mb-1">
                                      <span className="text-gray-600 text-sm">Old Quantity:</span>{" "}
                                      <span className="font-medium">{p.oldQuantity}</span>
                                    </div>
                                    <input
                                      type="number"
                                      value={editedApprovalQuantities[`${approvalIndex}-${productIndex}`] ?? p.newQuantity}
                                      onChange={(e) =>
                                        handleApprovalQuantityChange(
                                          approvalIndex,
                                          productIndex,
                                          Number(e.target.value)
                                        )
                                      }
                                      placeholder="New Quantity"
                                      className="border rounded p-1 w-full"
                                    />
                                    <input
                                      type="text"
                                      value={approvalQtyReasons[`${approvalIndex}-${productIndex}`] ?? ""}
                                      onChange={(e) =>
                                        handleApprovalQtyReasonChange(
                                          approvalIndex,
                                          productIndex,
                                          e.target.value
                                        )
                                      }
                                      placeholder="Reason for quantity change"
                                      className="border rounded p-1 w-full text-xs"
                                    />
                                  </div>
                                ) : (
                                  <div>
                                    <div className="mb-1">
                                      <span className="text-gray-600 text-sm">Old Quantity:</span>{" "}
                                      <span className="font-medium">{p.oldQuantity}</span>
                                    </div>
                                    <div className="mb-1">
                                      <span className="text-gray-600 text-sm">New Quantity:</span>{" "}
                                      <span className="font-medium text-green-600">{p.newQuantity}</span>
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div>
                                <div className="text-gray-500">Price Per Wp</div>
                                {hasPriceChange ? (
                                  <>
                                    <div className="mb-1">
                                      <span className="text-gray-600 text-sm">Old Price:</span>{" "}
                                      <span className="font-medium">
                                        {isPriceEditingMode
                                          ? editedApprovalPrices[`${approvalIndex}-${productIndex}`] ?? p.pricePerWp
                                          : p.oldPriceWp ?? p.oldPricePerWp}
                                      </span>
                                    </div>
                                    <div className="mb-1">
                                      <span className="text-gray-600 text-sm">New Price:</span>{" "}
                                      <span className="font-medium">
                                        {isPriceEditingMode
                                          ? editedApprovalPrices[`${approvalIndex}-${productIndex}`] ?? p.pricePerWp
                                          : p.oldPriceWp ?? p.pricePerWp}
                                      </span>
                                    </div>

                                    {p.newPrice !== undefined && (
                                      <div className="mb-1">
                                        <span className="text-gray-600 text-sm">New Price:</span>{" "}
                                        <span className="font-medium text-green-600">{p.newPrice}</span>
                                      </div>
                                    )}
                                  </>
                                ) : (
                                  // No price change, just show normal price
                                  <div className="font-medium">{p.pricePerWp}</div>
                                )}

                                {isPriceEditingMode && (
                                  <div className="space-y-2 mt-1">
                                    <input
                                      type="number"
                                      value={editedApprovalPrices[`${approvalIndex}-${productIndex}`] ?? ""}
                                      onChange={(e) =>
                                        handleApprovalPriceChange(
                                          approvalIndex,
                                          productIndex,
                                          Number(e.target.value)
                                        )
                                      }
                                      placeholder="New Price"
                                      className={`border rounded p-1 w-full ${priceValidationErrors[`approval-${approvalIndex}-${productIndex}`] ? 'border-red-500' : ''
                                        }`}
                                    />
                                    {priceValidationErrors[`approval-${approvalIndex}-${productIndex}`] && (
                                      <div className="text-red-500 text-xs">
                                        {priceValidationErrors[`approval-${approvalIndex}-${productIndex}`]}
                                      </div>
                                    )}
                                    <input
                                      type="text"
                                      value={approvalReasons[`${approvalIndex}-${productIndex}`] ?? ""}
                                      onChange={(e) =>
                                        handleApprovalReasonChange(
                                          approvalIndex,
                                          productIndex,
                                          e.target.value
                                        )
                                      }
                                      placeholder="Reason for change"
                                      className="border rounded p-1 w-full text-xs"
                                    />
                                  </div>
                                )}
                              </div>

                              <div>
                                <div className="text-gray-500">Total Quantity</div>
                                <div>
                                  {(() => {
                                    const totalW = p.wattPeak * (p.newQuantity ?? p.oldQuantity);
                                    if (totalW >= 1_000_000) {
                                      return `${(totalW / 1_000_000).toFixed(2)} MW`;
                                    } else if (totalW >= 1_000) {
                                      return `${(totalW / 1_000).toFixed(2)} kW`;
                                    } else {
                                      return `${totalW} W`;
                                    }
                                  })()}
                                </div>
                              </div>

                              <div>
                                <div className="text-gray-500">Total Value</div>
                                <div>₹{p.total}</div>
                              </div>
                              <div>
                                <div className="text-gray-500">Reason</div>
                                <div className="text-sm text-gray-700">{p.reason || "No reason provided"}</div>
                              </div>
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
        )}


        <div className="text-xs italic text-blue-400 mt-2">
          Click on product code to view BOM details
        </div>
      </div>

      {/* Delivery Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-blue-800">Delivery Details</h3>
          {editingDelivery ? (
            <div className="flex gap-2">
              <button onClick={handleDeliverySave} className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">
                Save
              </button>
              <button onClick={handleDeliveryCancel} className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50">
                Cancel
              </button>
            </div>
          ) : (
            <button onClick={handleDeliveryEdit} className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50">
              Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-sm">
          <div>
            <div className="text-gray-500">Incoterm</div>
            {editingDelivery ? (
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
          {/* <div>
            <div className="text-gray-500">Ship From</div>
            {editingDelivery ? (
              <input
                type="text"
                value={editData?.delivery.shipFrom || ""}
                onChange={(e) => handleInputChange('delivery', 'shipFrom', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div>{subOrderData.delivery.shipFrom}</div>
            )}
          </div> */}
          <div>
            <div className="text-gray-500">Ship To</div>
            {editingDelivery ? (
              <input
                type="text"
                value={editData?.delivery.shipTo || ""}
                onChange={(e) => handleInputChange('delivery', 'shipTo', e.target.value)}
                className="border rounded p-1 w-full"
              />
            ) : (
              <div className="text-[#000000]-500">{subOrderData.delivery.shipTo}</div>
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
            <div>{subOrderData.payment.term}</div>
          </div>
          <div>
            <div className="text-gray-500">Billed To</div>
            <div>{subOrderData.payment.billedTo}</div>
          </div>

          <div className="py-1">
            <div className="font-medium">Credit</div>
            <div className="mt-1">
              ₹{ledgerAmount !== undefined && ledgerAmount !== null ? (
                ledgerAmount
              ) : (
                <svg
                  className="animate-spin h-5 w-5 text-blue-400"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  ></path>
                </svg>
              )}
            </div>
          </div>

        </div>

        <div className="mt-4 border-t pt-4 text-sm">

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
                <h3 className="font-medium text-blue-800">Payment Details here</h3>
                {isEditingExtracted ? (
                  <div className="flex gap-2">
                    <button onClick={handleExtractedSave} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700">
                      Save
                    </button>
                    <button onClick={() => setIsEditingExtracted(false)} className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50">
                      Cancel
                    </button>
                  </div>
                ) : (
                  !approvalRequested && (
                    <div className="flex gap-2">
                      <button onClick={() => setIsEditingExtracted(true)} className="px-3 py-1 text-sm border rounded text-blue-600 hover:bg-blue-50">
                        Edit
                      </button>
                      <button onClick={() => setShowExtractedData(false)} className="px-4 py-2 text-sm font-medium border rounded text-gray-600 hover:bg-gray-50">
                        Cancel
                      </button>
                    </div>
                  )
                )}
              </div>

              {approvalRequested && (
                <div className="p-3 rounded bg-green-50 border border-green-200 text-green-700 w-full text-center mb-4">
                  ✅ Approval request has been sent successfully and is pending review.
                </div>
              )}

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
                      <span>{editExtractedData?.paymentType || "—"}</span>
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
                      <span>{editExtractedData?.lcNumber || "—"}</span>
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
                      <span>{editExtractedData?.dateOfIssue || "—"}</span>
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
                      <span>₹{editExtractedData?.amount || "—"}</span>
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
                      <span>{editExtractedData?.latestShipmentDate || "—"}</span>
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
                        ₹{editExtractedData?.pendingAmount || "0"}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {paymentApprovals.map((approval) => {
            const extracted = approval.details?.extractedData;
            const extractedFields = extracted
              ? {
                paymentType: extracted.paymentType || '',
                lcNumber: extracted.lcNumber || '',
                dateOfIssue: extracted.dateOfIssue || '',
                amount: extracted.amount || '',
                latestShipmentDate: extracted.latestShipmentDate || '',
                pendingAmount: extracted.mandatory?.balance_amount?.value,
              }
              : {};

            return (
              <div key={approval.id} className="p-4 rounded-md space-y-4">
                {extracted && (
                  <div className="mt-2 border-t pt-3 text-sm text-gray-700">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${approval.status === "Pending"
                      ? "text-[#1D4AB8] bg-[#D4E4FE]"
                      : approval.status === "Approved"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                      }`}>
                      {approval.status}
                    </span>
                    <div className="flex gap-8">
                      <div className="flex-1 space-y-3">
                        {["paymentType", "lcNumber", "dateOfIssue"].map((field) => (
                          <div key={field} className="flex justify-between items-center">
                            <span className="text-gray-500 font-medium">
                              {field.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase())}
                            </span>
                            <span>{extractedFields[field]}</span>
                          </div>
                        ))}
                      </div>
                      <div className="w-px bg-gray-300"></div>
                      <div className="flex-1 space-y-3">
                        {["amount", "latestShipmentDate", "pendingAmount"].map((field) => {
                          const value = extractedFields[field];
                          if (field === "pendingAmount" && value === undefined) return null;
                          return (
                            <div key={field} className="flex justify-between items-center">
                              <span className="text-gray-500 font-medium">
                                {field.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase())}
                              </span>
                              <span className={field === "pendingAmount" ? "font-semibold text-red-500" : ""}>
                                {field === "amount" || field === "pendingAmount" ? `₹${value}` : value}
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

      {/* Activity Feed */}
      <div className="bg-white rounded-md shadow-sm p-4">
        <h2 className="font-medium text-[#0080F7]">
          Activity
        </h2>

        <div className="space-y-4 bg-[#FFFFFF]">
          {activities?.filter(Boolean).map((act) => {
            const userEmail = act?.user?.email || "Unknown User";
            let displayName = userEmail.includes("@") ? userEmail.split("@")[0] : userEmail;
            displayName = displayName.charAt(0).toUpperCase() + displayName.slice(1);
            return (
              <div key={act?.id} className="flex items-start justify-between gap-3 relative">
                <div className="flex items-start gap-3 flex-1">
                  <div className="bg-blue-100 rounded-full p-2 mt-1 z-10">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <div className="font-medium text-[#868686]" >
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

        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="text-sm font-medium text-gray-700 mb-2">Write a comment</div>
          <div className="flex gap-2">
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Type your comment..."
              className="flex-1 border border-gray-300 bg-[#FFFFFF] rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button onClick={handleSend} className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors">
              Send
            </button>
          </div>
        </div>


        {/* Totals */}

      </div>
      <div className="flex flex-row justify-end items-start p-4 mr-0 gap-6">


        {hasApprovedPayment && !dispatchOrderCreated && (
          <>
            <ShipmentDropdown selected={selected} setSelected={setSelected}></ShipmentDropdown>

            <button
              onClick={handleCreateDispatchOrder}
              disabled={isCreating}
              className={`px-4 py-2 text-sm rounded flex items-center justify-center ${isCreating
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-[#0080F7] text-white hover:bg-blue-700"
                }`}
            >
              {isCreating ? (
                <svg
                  className="animate-spin h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  ></path>
                </svg>
              ) : (
                "Create Dispatch Order"
              )}
            </button>
          </>

        )}


        {/* Left side buttons (now on right too) */}
        {(!dispatchOrderCreated) && (
          <div className="flex flex-col gap-2">
            <button
              onClick={handleSendAllApprovals}
              disabled={!isSendForApprovalEnabled()}
              className={`px-4 py-2 text-sm rounded ${isSendForApprovalEnabled()
                ? "bg-[#0080F7] text-white hover:bg-blue-700"
                : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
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
        )}
      </div>
    </div>
  );
}