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
    const materialMultiplier = Number(productCode.slice(-4, -1)) || 1;
    const totalValue = material?.totalValue || (quantity * pricePerWp * materialMultiplier);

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
  const [isPriceEditMode, setIsPriceEditMode] = useState(false);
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
  const [quantityValidationErrors, setQuantityValidationErrors] = useState<{ [key: string]: string }>({});
  const [showCancelLineItem, setShowCancelLineItem] = useState(false);
  const [lineItemValidationErrors, setLineItemValidationErrors] = useState<{ [key: string]: string }>({});
  const [isPriceEditingDisabled, setIsPriceEditingDisabled] = useState(false);

  const navigate = useNavigate();
  const navigateToBom = (material_id: string) => {
    navigate('/bom/' + material_id);
  };

  const validateLineItemChanges = (): boolean => {
    const errors: { [key: string]: string } = {}

    // Check main product line items
    if (editData) {
      editData.subOrder.products.forEach((product, index) => {
        // Check for quantity changes without reason
        if (product.quantity !== product.oldQuantity && !product.reason?.trim()) {
          errors[`lineitem-${index}`] = "Reason is required for quantity change";
        }

        // Check for new line items without reason
        if (product.isNew && !product.isRemoved && !product.reason?.trim()) {
          errors[`newlineitem-${index}`] = "Reason is required for new line item";
        }
      });
    }

    // Check approval section line items
    approvals
      .filter(a => (a.requestType === "LINE ITEM" || a.requestType === "LINE ITEM UPDATE") && a.orderSplitId === splitId)
      .forEach((approval, approvalIndex) => {
        approval.details.changedProducts?.forEach((product, productIndex) => {
          const key = `${approvalIndex}-${productIndex}`;
          const editedQuantity = editedApprovalQuantities[key];
          const reason = approvalQtyReasons[key];

          // Check if quantity was edited but no reason provided
          if (editedQuantity !== undefined && editedQuantity !== product.newQuantity && !reason?.trim()) {
            errors[`approval-lineitem-${key}`] = "Reason is required for quantity change";
          }
        });
      });

    setLineItemValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const hasPendingLineItemApprovals = (): boolean => {
    return approvals.some(approval =>
      (approval.requestType === "LINE ITEM" || approval.requestType === "LINE ITEM UPDATE") &&
      approval.orderSplitId === splitId &&
      approval.status === "Pending"
    );
  };

  const hasApprovedLineItemForProduct = (productCode: string, salesOrderItem: string): boolean => {
    const productApprovalGroup = approvalGroups.find(group =>
      group.salesOrderItem === salesOrderItem &&
      group.products.some(p => p.materialCode === productCode)
    );

    return productApprovalGroup?.approvals.some(approval =>
      (approval.type === "LINE ITEM" || approval.type === "LINE ITEM UPDATE") &&
      approval.status === "Approved"
    ) || false;
  };


  useEffect(() => {
    setIsPriceEditingDisabled(hasPendingLineItemApprovals());
  }, [approvals, splitId]);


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
    // Create a copy of subOrderData but preserve approved quantities
    const updatedEditData = { ...subOrderData };

    if (updatedEditData?.subOrder?.products) {
      updatedEditData.subOrder.products = updatedEditData.subOrder.products.map(product => {
        // Find if this product has an approved value
        const approvalGroup = approvalGroups.find(group =>
          group.products.some(p => p.materialCode === product.code)
        );

        if (approvalGroup) {
          const approvedProduct = approvalGroup.products.find(p => p.materialCode === product.code);
          if (approvedProduct && approvalGroup.approvals[0]?.status === "Approved") {
            // Return product with approved quantity
            return {
              ...product,
              quantity: approvedProduct.newQuantity, // Use approved quantity
              oldQuantity: product.oldQuantity, // Keep original for reference
              pricePerWp: approvedProduct.pricePerWp, // Use approved price if applicable
              oldPricePerWp: product.oldPricePerWp, // Keep original for reference
              totalValue: approvedProduct.total // Use approved total
            };
          }
        }
        return product;
      });
    }

    setEditData(updatedEditData);
    setOriginalTotal(updatedEditData?.subOrder.totalValue || 0);
    setIsEditing(true);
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
          //currentProduct.totalValue = Number(currentProduct.quantity) * currentProduct.pricePerWp;

          const materialMultiplier = Number(currentProduct.code.slice(-4, -1)) || 1;
          currentProduct.totalValue = Number(currentProduct.quantity) * currentProduct.pricePerWp * materialMultiplier;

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

  const handleAddLineItem = () => {
    setLineItemChanged(true);
    setShowLineItemInputs(true);
    setShowCancelLineItem(true);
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
      const newIndex = updatedProducts.length - 1;
      const totalValue = updatedProducts
        .filter(p => !p.isRemoved)
        .reduce((sum, p) => sum + p.totalValue, 0);
      setEditingLineItemIndex(newIndex);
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

  const handleCancelLineItem = () => {
    setEditData(prev => {
      if (!prev) return prev;
      const updatedProducts = prev.subOrder.products.filter(p => !p.isNew);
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

    setShowLineItemInputs(false);
    setShowCancelLineItem(false);
    setLineItemChanged(false);
    setEditingLineItemIndex(null);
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

  const handlePriceChange = (index: number, newPrice: number) => {
    if (!editData) return;

    const product = editData.subOrder.products[index];
    const minPrice = product.oldPricePerWp || product.pricePerWp;

    // Clear previous error for this product
    setPriceValidationErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[`price-${index}`];
      delete newErrors[`approval-price-${index}`];
      return newErrors;
    });

    handleInputChange("subOrder", `products.${index}.pricePerWp`, newPrice);

    if (newPrice !== product.oldPricePerWp && !product.reason?.trim()) {
      setPriceValidationErrors(prev => ({
        ...prev,
        [`price-${index}`]: "Reason is required for price change"
      }));
    }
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

  /*const handleSendAllApprovals = async () => {
  
    if (!orderSplitId || !user?.id || !subOrderData) {
      toast.error("Missing order or user information");
      return;
    }
  
    const isSendingPaymentApproval = isNonEmptyObject(editExtractedData);
    const isSendingLineItemChanges =
      editData?.subOrder.products.some(
        p => p.isNew || (!p.isRemoved && p.quantity !== p.oldQuantity && p.reason)
      ) || Object.keys(editedApprovalQuantities).length > 0;
  
       const salesOrderItemsWithQuantityChange = new Set(
      editData?.subOrder.products
        .filter(p => !p.isRemoved && p.quantity !== p.oldQuantity && p.reason)
        .map(p => p.salesOrderItem)
    );
  
    // Check if we're sending PRICE changes
   const isSendingPriceChanges = editData?.subOrder.products.some(p => {
      const priceChanged = p.pricePerWp !== p.oldPricePerWp;
      const hasQuantityChange = salesOrderItemsWithQuantityChange.has(p.salesOrderItem);
      console.log('p.salesOrderItem',p.salesOrderItem);
      // ✅ Only send price change if price actually changed AND no quantity change exists for this item
      return priceChanged && !hasQuantityChange;
    });
  
    console.log('isSendingPriceChanges',isSendingPriceChanges)
  
      if (isSendingLineItemChanges && !validateLineItemChanges()) {
      toast.error("Please provide reasons for all line item changes");
      return;
    }
  
    // Only validate line items if we're actually sending line item changes
   if (isSendingPriceChanges) {
      if (!validatePriceChanges()) {
        toast.error("For Price Change requests, the Price Per Wp entered should be greater than the Min Price Per Wp");
        return;
      }
      if (!validatePriceChangeReasons()) {
        toast.error("Please provide reasons for all price changes");
        return;
      }
    }
  
     if (isSendingPaymentApproval && !isSendingLineItemChanges && !isSendingPriceChanges) {
      console.log("Sending only PAYMENT approval - skipping line item/price validation");
    }
    // Only validate prices if we're actually sending price changes
    if (isSendingPriceChanges) {
      if (!validatePriceChanges()) {
        toast.error("For Price Change requests, the Price Per Wp entered should be greater than the Min Price Per Wp");
        return;
      }
  
      if (!validatePriceChangeReasons()) {
        toast.error("Please provide reasons for all price changes");
        return;
      }
    }
  
    // For PAYMENT approvals only, skip line item or price validations
    if (isSendingPaymentApproval && !isSendingLineItemChanges && !isSendingPriceChanges) {
      console.log("Sending only PAYMENT approval - skipping line item/price validation");
    }
  
    let totalQuantity = 0;
    if (isSendingLineItemChanges) {
      const mainProductQuantities: Record<string, number> = {};
      editData?.subOrder.products
        .filter(p => !p.isRemoved)
        .forEach(p => {
          const key = p.salesOrderItem || "000010";
          mainProductQuantities[key] = (mainProductQuantities[key] || 0) + p.quantity;
        });
  
      approvals
        .filter(a => (a.requestType === "LINE ITEM" || a.requestType === "LINE ITEM UPDATE") && a.orderSplitId === splitId)
        .forEach((approval, groupIndex) => {
          approval.details.changedProducts?.forEach((product, productIndex) => {
            const key = `${groupIndex}-${productIndex}`;
            const editedQty = editedApprovalQuantities[key];
  
            if (editedQty !== undefined) {
              const salesOrderItem = product.salesOrderItem || "000010";
              mainProductQuantities[salesOrderItem] = editedQty;
            }
          });
        });
  
      totalQuantity = Object.values(mainProductQuantities).reduce((sum, qty) => sum + (qty || 0), 0);
  
      console.log("=== QUANTITY DEBUG ===");
      console.log("Original Total Quantity:", originalTotalQuantity);
      console.log("Current Total Quantity:", totalQuantity);
      console.log("=== END DEBUG ===");
  
      if (totalQuantity !== originalTotalQuantity) {
        toast.error(
          `Total quantity mismatch! Expected ${originalTotalQuantity}, but got ${totalQuantity}.`
        );
        return;
      }
    }
  
    console.log("Total quantity including approvals:", totalQuantity);
  if (isSendingPriceChanges && !validatePriceChanges()) {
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
  
    // 2️⃣ PRICE CHANGES - Only for existing items with explicit price changes
    const existingProducts = editData?.subOrder.products.filter(p => !p.isNew && !p.isRemoved) || [];
  const priceChangeProducts = existingProducts.filter(product => {
    const key = `main-${editData?.subOrder.products.indexOf(product)}`;
    const newPrice = editedApprovalPrices[key] ?? product.pricePerWp;
    const reason = approvalReasons[key] ?? product.reason;
    const hasQuantityChange = salesOrderItemsWithQuantityChange.has(product.salesOrderItem);
  
    // Only send PRICE CHANGE if reason exists, price changed, AND no quantity change exists
    return reason && newPrice !== product.oldPricePerWp && !product.isNew && !product.isRemoved && !hasQuantityChange;
  });
  
  
    priceChangeProducts.forEach((product) => {
      const key = `main-${editData?.subOrder.products.indexOf(product)}`;
      const newPrice = editedApprovalPrices[key] ?? product.pricePerWp;
      const reason = approvalReasons[key] ?? product.reason;
  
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
    });
  
    // 3️⃣ Edited approvals from approvals section
    // 3️⃣ Edited approvals from approvals section - FIXED: Properly handle LINE ITEM UPDATE
  approvals
    .filter(a => (a.requestType === "LINE ITEM" || a.requestType === "PRICE CHANGE" || a.requestType === "LINE ITEM UPDATE") && a.orderSplitId === splitId)
    .forEach((approval, approvalIndex) => {
      approval.details.changedProducts?.forEach((product, productIndex) => {
        const key = `${approvalIndex}-${productIndex}`;
        const editedQuantity = editedApprovalQuantities[key];
        const editedPrice = editedApprovalPrices[key];
        const reason = approvalQtyReasons[key] ?? approvalReasons[key];
  
        const hasQuantityChange = editedQuantity !== undefined && editedQuantity !== product.newQuantity;
        const hasPriceChange = editedPrice !== undefined && editedPrice !== product.pricePerWp;
        const hasValidReason = reason && reason.trim() !== "";
  
        if ((hasQuantityChange || hasPriceChange) && hasValidReason) {
          let requestType = approval.requestType;
  
          if (hasPriceChange && !hasQuantityChange) {
            requestType = "PRICE CHANGE";
          } else if (hasQuantityChange && !hasPriceChange) {
            requestType = approval.requestType === "LINE ITEM" ? "LINE ITEM" : "LINE ITEM UPDATE";
          } else if (hasQuantityChange && hasPriceChange) {
            requestType = product.isNew ? "LINE ITEM" : "PRICE CHANGE";
          }
  
          const finalQuantity = editedQuantity ?? product.newQuantity ?? product.quantity;
          const finalPrice = editedPrice ?? product.pricePerWp;
  
          // FIX: For LINE ITEM UPDATE, update the existing main product (salesOrderItem "000010")
          if (requestType === "LINE ITEM UPDATE" && !product.isNew) {
            setEditData(prev => {
              if (!prev) return prev;
              
              const updatedProducts = [...prev.subOrder.products];
              let productUpdated = false;
  
              // For LINE ITEM UPDATE, we should update the main product line (salesOrderItem "000010")
              // Find the existing product in the main products array
              const existingProductIndex = updatedProducts.findIndex(
                p => p.code === product.materialCode && 
                     (p.salesOrderItem === "000010" || p.salesOrderItem === product.salesOrderItem) &&
                     !p.isNew
              );
              
              if (existingProductIndex !== -1) {
                // Update existing main product
                updatedProducts[existingProductIndex] = {
                  ...updatedProducts[existingProductIndex],
                  quantity: finalQuantity,
                  totalValue: finalQuantity * (editedPrice ?? updatedProducts[existingProductIndex].pricePerWp),
                  oldQuantity: product.oldQuantity,
                  reason: reason,
                  // Preserve the salesOrderItem as "000010" for main products
                  salesOrderItem: "000010"
                };
                productUpdated = true;
                console.log(`✅ Updated existing line item: ${product.materialCode}, new quantity: ${finalQuantity}`);
              } else {
                console.log(`❌ Could not find existing product to update: ${product.materialCode}`);
              }
  
              if (productUpdated) {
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
              }
              
              return prev;
            });
          }
  
          // For new LINE ITEM requests, they should create new line items with their salesOrderItem
          if (requestType === "LINE ITEM" && product.isNew) {
            setEditData(prev => {
              if (!prev) return prev;
              
              const updatedProducts = [...prev.subOrder.products];
              
              // Check if this new line item already exists to avoid duplicates
              const existingProductIndex = updatedProducts.findIndex(
                p => p.code === product.materialCode && p.salesOrderItem === product.salesOrderItem
              );
              
              if (existingProductIndex === -1) {
                // Create new product entry for this salesOrderItem
                const newProduct: Product = {
                  code: product.materialCode,
                  name: product.materialDescription,
                  wattPeak: product.wattPeak?.toString() || "",
                  quantity: finalQuantity,
                  oldQuantity: product.oldQuantity,
                  pricePerWp: finalPrice,
                  oldPricePerWp: product.oldPricePerWp,
                  totalValue: finalQuantity * finalPrice,
                  reason: reason,
                  salesOrderItem: product.salesOrderItem,
                  isNew: true,
                  isRemoved: false
                };
                updatedProducts.push(newProduct);
                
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
              }
              
              return prev;
            });
          }
  
          approvalsToSend.push({
            orderSplitId,
            requestType,
            requestedBy: user.id,
            status: "Pending",
            customer: subOrderData.subOrder.customer,
            orderAmount: finalPrice.toString(),
            orderId: subOrderData.subOrder.id,
            details: {
              soNumber: subOrderData.subOrder.id,
              customer: subOrderData.subOrder.customer,
              orderDate: subOrderData.subOrder.orderDate,
              totalValue: subOrderData.subOrder.totalValue,
              opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
              salesPerson: selectedOrder.salesPerson || "N/A",
              crdd: subOrderData.subOrder.requestedDeliveryDate,
              quantity: finalQuantity,
              changedProducts: [
                {
                  materialCode: product.materialCode,
                  materialDescription: product.materialDescription,
                  wattPeak: product.wattPeak,
                  oldQuantity: product.oldQuantity,
                  newQuantity: finalQuantity,
                  oldPricePerWp: product.pricePerWp,
                  pricePerWp: finalPrice,
                  total: finalQuantity * finalPrice,
                  reason,
                  salesOrderItem: product.salesOrderItem,
                  isNew: product.isNew,
                },
              ],
            },
          });
        }
      });
    });
  
    // 4️⃣ Edited SAP line items (existing) - QUANTITY CHANGES ONLY
    const editedLineItems = editData?.subOrder.products
      .filter(p => !p.isNew && !p.isRemoved && p.quantity !== p.oldQuantity && p.reason)
      .map(p => ({
        materialCode: p.code,
        materialDescription: p.name,
        wattPeak: p.wattPeak,
        oldQuantity: p.oldQuantity,
        newQuantity: p.quantity,
        oldPricePerWp: p.pricePerWp,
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
  
      setEditExtractedData(null);
      setShowExtractedData(false);
      setIsEditingExtracted(false);
      useDocumentStore.getState().clearExtractedData();
    }
  
    // 7️⃣ Delivery edits
    const deliveryApprovals = pendingApprovals.filter(a => a.requestType === "DELIVERY_EDIT");
    if (deliveryApprovals.length > 0) approvalsToSend.push(...deliveryApprovals);
  
    // Remove duplicates
    const uniqueApprovals = approvalsToSend.reduce((acc, current) => {
      const key = current.details.changedProducts
        ?.map(product => `${product.materialCode}-${product.salesOrderItem}-${current.requestType}`)
        .join('|') || current.requestType;
  
      if (!acc[key]) {
        acc[key] = current;
      } else {
        console.log(`Removing duplicate approval: ${key}`);
      }
      return acc;
    }, {} as Record<string, any>);
  
    const finalApprovalsToSend = Object.values(uniqueApprovals);
  
    console.log("Total approvals to send:", finalApprovalsToSend.length);
    if (finalApprovalsToSend.length === 0) {
      toast.warn("No changes to send for approval");
      return;
    }
  
    console.log('finalApprovalsToSend', finalApprovalsToSend);
  
    const hasLineItemChanges = finalApprovalsToSend.some(approval =>
      approval.requestType === "LINE ITEM" || approval.requestType === "LINE ITEM UPDATE"
    );
  
    if (hasLineItemChanges && totalQuantity !== originalTotalQuantity) {
      toast.error(
        `Total quantity mismatch! Expected ${originalTotalQuantity}, but got ${totalQuantity}.`
      );
      return;
    }
  
    // 🔄 Send all approvals
    try {
      for (const req of finalApprovalsToSend) {
        const updateExistingLineItems = async (subOrderId: string, changedProducts: any[], orderSplitId: string) => {
          if (!changedProducts || changedProducts.length === 0) return;
          console.log(`Updating LINE_ITEMs for subOrder ${subOrderId}`);
          console.log("Products to update:", JSON.stringify(changedProducts, null, 2));
          for (const product of changedProducts) {
            if (product.salesOrderItem && !product.isNew) {
              console.log(`Updating salesOrderItem=${product.salesOrderItem}, newQuantity=${product.newQuantity}, materialCode=${product.materialCode}`);
              await updateLineItem(subOrderId, product.salesOrderItem, product.newQuantity, orderSplitId);
            } else {
              console.log(`Sending NEW line item for approval: materialCode=${product.materialCode}, newQuantity=${product.newQuantity}`);
            }
          }
        };
        await sendApprovalRequest(req);
        
        await addActivityComment("Approval Sent", `${req.requestType} approval sent for sub-order ${subOrderData.subOrder.id}`);
        toast.success(`${req.requestType} approval request sent!`);
      }
  
      // ✅ Reset states
      setEditExtractedData(null);
      setPendingApprovals([]);
      setShowLineItemInputs(false);
      setEditedApprovalPrices({});
      setEditedApprovalQuantities({});
      setApprovalReasons({});
      setApprovalQtyReasons({});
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

  const handleSendAllApprovals = async () => {
    if (!orderSplitId || !user?.id || !subOrderData) {
      toast.error("Missing order or user information");
      return;
    }


    const isSendingPaymentApproval = isNonEmptyObject(editExtractedData);
    const isSendingLineItemChanges =
      editData?.subOrder.products.some(
        p => p.isNew || (!p.isRemoved && p.quantity !== p.oldQuantity && p.reason)
      ) || Object.keys(editedApprovalQuantities).length > 0;

    const salesOrderItemsWithQuantityChange = new Set(
      editData?.subOrder.products
        .filter(p => !p.isRemoved && p.quantity !== p.oldQuantity && p.reason)
        .map(p => p.salesOrderItem)
    );

    // Check if we're sending PRICE changes
    const isSendingPriceChanges = isPriceEditMode || editData?.subOrder.products.some(p => {
      const priceChanged = p.pricePerWp !== p.oldPricePerWp;
      const hasQuantityChange = salesOrderItemsWithQuantityChange.has(p.salesOrderItem);
      return priceChanged && !hasQuantityChange;
    });

    if (isSendingLineItemChanges && !validateLineItemChanges()) {
      toast.error("Please provide reasons for all line item changes");
      return;
    }
    if (isSendingPriceChanges) {
      if (!validatePriceChanges()) {
        toast.error("For Price Change requests, the Price Per Wp entered should be greater than the Min Price Per Wp");
        return;
      }
      if (!validatePriceChangeReasons()) {
        toast.error("Please provide reasons for all price changes");
        return;
      }
    }

 /*   if (isSendingPaymentApproval && !isSendingLineItemChanges && !isSendingPriceChanges) {
      console.log("Sending only PAYMENT approval - skipping line item/price validation");
    }

    // 🔴 FIX: Only run quantity validation when there are actual line item changes
    let totalQuantity = 0;
    let shouldValidateQuantity = false;

    console.log("Total quantity including approvals:", totalQuantity);
    if (isSendingPriceChanges && !validatePriceChanges()) {
      toast.error("For Price Change requests, the Price Per Wp entered should be greater than the Min Price Per Wp");
      return;
    }

    console.log('editExtractedData', editExtractedData);

    if (editExtractedData === null) {
      console.log("No extracted data — skipping PAYMENT approval.");
    }*/

    const approvalsToSend: any[] = [];
    const processedLineItems = new Set();

    approvals
      .filter(a =>
        (a.requestType === "LINE ITEM" || a.requestType === "PRICE CHANGE" || a.requestType === "LINE ITEM UPDATE") &&
        a.orderSplitId === splitId &&
        a.status === "Pending"
      )
      .forEach((approval, approvalIndex) => {
        approval.details.changedProducts?.forEach((product, productIndex) => {
          const key = `${approvalIndex}-${productIndex}`;
          const editedQuantity = editedApprovalQuantities[key];
          const editedPrice = editedApprovalPrices[key];
          const reason = approvalQtyReasons[key] ?? approvalReasons[key];

          const hasQuantityChange = editedQuantity !== undefined && editedQuantity !== product.newQuantity;
          const hasPriceChange = editedPrice !== undefined && editedPrice !== product.pricePerWp;
          const hasValidReason = reason && reason.trim() !== "";

          if ((hasQuantityChange || hasPriceChange) && hasValidReason) {
            const lineItemKey = `${product.materialCode}-${product.salesOrderItem}`;

            // Skip if this line item is already processed
            if (processedLineItems.has(lineItemKey)) {
              console.log(`Skipping duplicate line item: ${lineItemKey}`);
              return;
            }

            processedLineItems.add(lineItemKey);

            let requestType = approval.requestType;

            if (hasPriceChange && !hasQuantityChange) {
              requestType = "PRICE CHANGE";
            } else if (hasQuantityChange && !hasPriceChange) {
              requestType = approval.requestType === "LINE ITEM" ? "LINE ITEM" : "LINE ITEM UPDATE";
            } else if (hasQuantityChange && hasPriceChange) {
              requestType = product.isNew ? "LINE ITEM" : "PRICE CHANGE";
            }

            const finalQuantity = editedQuantity ?? product.newQuantity ?? product.quantity;
            const finalPrice = editedPrice ?? product.pricePerWp;

            // FIX: For LINE ITEM UPDATE, update the existing main product (salesOrderItem "000010")
            if (requestType === "LINE ITEM UPDATE" && !product.isNew) {
              setEditData(prev => {
                if (!prev) return prev;

                const updatedProducts = [...prev.subOrder.products];
                let productUpdated = false;

                // For LINE ITEM UPDATE, we should update the main product line (salesOrderItem "000010")
                // Find the existing product in the main products array
                const existingProductIndex = updatedProducts.findIndex(
                  p => p.code === product.materialCode &&
                    (p.salesOrderItem === "000010" || p.salesOrderItem === product.salesOrderItem) &&
                    !p.isNew
                );

                if (existingProductIndex !== -1) {
                  // Update existing main product
                  updatedProducts[existingProductIndex] = {
                    ...updatedProducts[existingProductIndex],
                    quantity: finalQuantity,
                    totalValue: finalQuantity * (editedPrice ?? updatedProducts[existingProductIndex].pricePerWp),
                    oldQuantity: product.oldQuantity,
                    reason: reason,
                    // Preserve the salesOrderItem as "000010" for main products
                    salesOrderItem: "000010"
                  };
                  productUpdated = true;
                  console.log(`✅ Updated existing line item: ${product.materialCode}, new quantity: ${finalQuantity}`);
                } else {
                  console.log(`❌ Could not find existing product to update: ${product.materialCode}`);
                }

                if (productUpdated) {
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
                }

                return prev;
              });
            }

            // For new LINE ITEM requests, they should create new line items with their salesOrderItem
            if (requestType === "LINE ITEM" && product.isNew) {
              setEditData(prev => {
                if (!prev) return prev;

                const updatedProducts = [...prev.subOrder.products];

                // Check if this new line item already exists to avoid duplicates
                const existingProductIndex = updatedProducts.findIndex(
                  p => p.code === product.materialCode && p.salesOrderItem === product.salesOrderItem
                );

                if (existingProductIndex === -1) {
                  // Create new product entry for this salesOrderItem
                  const newProduct: Product = {
                    code: product.materialCode,
                    name: product.materialDescription,
                    wattPeak: product.wattPeak?.toString() || "",
                    quantity: finalQuantity,
                    oldQuantity: product.oldQuantity,
                    pricePerWp: finalPrice,
                    oldPricePerWp: product.oldPricePerWp,
                    totalValue: finalQuantity * finalPrice,
                    reason: reason,
                    salesOrderItem: product.salesOrderItem,
                    isNew: true,
                    isRemoved: false
                  };
                  updatedProducts.push(newProduct);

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
                }

                return prev;
              });
            }

            approvalsToSend.push({
              orderSplitId,
              requestType,
              requestedBy: user.id,
              status: "Pending",
              customer: subOrderData.subOrder.customer,
              orderAmount: finalPrice.toString(),
              orderId: subOrderData.subOrder.id,
              details: {
                soNumber: subOrderData.subOrder.id,
                customer: subOrderData.subOrder.customer,
                orderDate: subOrderData.subOrder.orderDate,
                totalValue: subOrderData.subOrder.totalValue,
                opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
                salesPerson: selectedOrder.salesPerson || "N/A",
                crdd: subOrderData.subOrder.requestedDeliveryDate,
                quantity: finalQuantity,
                changedProducts: [
                  {
                    materialCode: product.materialCode,
                    materialDescription: product.materialDescription,
                    wattPeak: product.wattPeak,
                    oldQuantity: product.oldQuantity,
                    newQuantity: finalQuantity,
                    oldPricePerWp: product.pricePerWp,
                    pricePerWp: finalPrice,
                    total: finalQuantity * finalPrice,
                    reason,
                    salesOrderItem: product.salesOrderItem,
                    isNew: product.isNew,
                  },
                ],
              },
            });
          }
        });
      });

    // 3️⃣ PRICE CHANGES - Only for existing items with explicit price changes
    const existingProducts = editData?.subOrder.products.filter(p => !p.isNew && !p.isRemoved) || [];
  existingProducts.forEach(product => {
    const key = `main-${editData?.subOrder.products.indexOf(product)}`;
    const newPrice = editedApprovalPrices[key] ?? product.pricePerWp;
    const reason = approvalReasons[key] ?? product.reason;
    const hasQuantityChange = salesOrderItemsWithQuantityChange.has(product.salesOrderItem);

       const shouldCreatePriceChange = 
      (isPriceEditMode && reason && reason.trim() !== "" && newPrice !== product.oldPricePerWp) ||
      (reason && reason.trim() !== "" && newPrice !== product.oldPricePerWp && !hasQuantityChange && !product.isNew);

    if (shouldCreatePriceChange) {
      const lineItemKey = `${product.code}-${product.salesOrderItem}`;
      
      if (processedLineItems.has(lineItemKey)) {
        return;
      }
      processedLineItems.add(lineItemKey);

      console.log(`Creating PRICE CHANGE approval for: ${product.code}, Price Edit Mode: ${isPriceEditMode}`);

      approvalsToSend.push({
        orderSplitId,
        requestType: "PRICE CHANGE", // Always PRICE CHANGE when in price edit mode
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
              newQuantity: product.quantity, // Quantity remains same for pure price change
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



    // 4️⃣ COMBINED LINE ITEM REQUEST - NEW AND UPDATED ITEMS TOGETHER
    const allLineItemChanges: any[] = [];

    // Collect NEW line items
    const newLineItems = editData?.subOrder.products
      .filter(p => p.isNew && !p.isRemoved && p.reason)
      .map(p => {
        const lineItemKey = `${p.code}-${p.salesOrderItem || "000020"}`;
        return { ...p, lineItemKey };
      })
      .filter(p => !processedLineItems.has(p.lineItemKey))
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
        isNew: true,
        //salesOrderItem: p.salesOrderItem || "000020",
      })) || [];

    allLineItemChanges.push(...newLineItems);

    // Collect UPDATED line items (existing items with quantity changes)
    const updatedLineItems = editData?.subOrder.products
      .filter(p => !p.isNew && !p.isRemoved && p.quantity !== p.oldQuantity && p.reason)
      .map(p => {
        const lineItemKey = `${p.code}-${p.salesOrderItem || "000010"}`;
        return { ...p, lineItemKey };
      })
      .filter(p => !processedLineItems.has(p.lineItemKey))
      .map(p => ({
        materialCode: p.code,
        materialDescription: p.name,
        wattPeak: p.wattPeak,
        oldQuantity: p.oldQuantity,
        newQuantity: p.quantity,
        oldPricePerWp: p.pricePerWp,
        pricePerWp: p.pricePerWp,
        total: p.quantity * p.pricePerWp,
        reason: p.reason,
        isNew: false,
        salesOrderItem: p.salesOrderItem || "000010",
      })) || [];

    allLineItemChanges.push(...updatedLineItems);

    // Create SINGLE LINE ITEM approval request that includes both new and updated items
    if (allLineItemChanges.length > 0) {
      // Mark these as processed to avoid duplicates
      allLineItemChanges.forEach(item => {
        processedLineItems.add(`${item.materialCode}-${item.salesOrderItem}`);
      });

      const combinedLineItemApproval = {
        orderSplitId,
        requestType: "LINE ITEM", // Use single request type for both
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
          quantity: allLineItemChanges.reduce((sum, p) => sum + p.newQuantity, 0),
          changedProducts: allLineItemChanges,
          // Add metadata to distinguish between new and updated items
          changeType: "COMBINED",
          newItemsCount: newLineItems.length,
          updatedItemsCount: updatedLineItems.length,
        },
      };

      approvalsToSend.push(combinedLineItemApproval);
    }

    // 5️⃣ Payment approvals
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

      setEditExtractedData(null);
      setShowExtractedData(false);
      setIsEditingExtracted(false);
      useDocumentStore.getState().clearExtractedData();
    }

    // 6️⃣ Delivery edits
    const deliveryApprovals = pendingApprovals.filter(a => a.requestType === "DELIVERY_EDIT");
    if (deliveryApprovals.length > 0) approvalsToSend.push(...deliveryApprovals);



    // Remove duplicates
    const uniqueApprovals = approvalsToSend.reduce((acc, current) => {
      const key = current.details.changedProducts
        ?.map(product => `${product.materialCode}-${product.salesOrderItem}-${current.requestType}`)
        .join('|') || current.requestType;
console.log('key',key);
      if (!acc[key]) {
        acc[key] = current;
      } else {
        console.log(`Removing duplicate approval: ${key}`);
      }
      return acc;
    }, {} as Record<string, any>);

    const finalApprovalsToSend = Object.values(uniqueApprovals);


    console.log("Total approvals to send:", finalApprovalsToSend.length);
    console.log("Approval types:", finalApprovalsToSend.map(a => a.requestType));

    // 🔴 FIX: Check if we actually have line item changes in the final approvals
    // 🔴 FIX: Only validate quantity if we actually have line item changes in the final approvals

    // ✅ Detect if final approvals include line item changes
const hasFinalLineItemChanges = finalApprovalsToSend.some(
  approval =>
    approval.requestType === "LINE ITEM" ||
    approval.requestType === "LINE ITEM UPDATE"
);

// ✅ Detect if final approvals include price changes
const hasFinalPriceChanges = finalApprovalsToSend.some(
  approval => approval.requestType === "PRICE CHANGE"
);

// === VALIDATION LOGIC ===

// ✅ If we're in Price Edit Mode, or only have price changes, skip quantity validation
if (isPriceEditMode || (hasFinalPriceChanges && !hasFinalLineItemChanges)) {
  console.log("✅ Price Edit Mode or Pure PRICE CHANGE approval — skipping quantity validation");
} else if (hasFinalLineItemChanges) {
  // ✅ Only perform quantity validation for line item changes
  let totalQuantity = 0;

  const mainProductQuantities: Record<string, number> = {};
  editData?.subOrder.products
    .filter(p => !p.isRemoved)
    .forEach(p => {
      const key = p.salesOrderItem || "000010";
      mainProductQuantities[key] = (mainProductQuantities[key] || 0) + p.quantity;
    });

  approvals
    .filter(a =>
      (a.requestType === "LINE ITEM" || a.requestType === "LINE ITEM UPDATE") &&
      a.orderSplitId === splitId
    )
    .forEach((approval, groupIndex) => {
      approval.details.changedProducts?.forEach((product, productIndex) => {
        const key = `${groupIndex}-${productIndex}`;
        const editedQty = editedApprovalQuantities[key];

        if (editedQty !== undefined) {
          const salesOrderItem = product.salesOrderItem || "000010";
          mainProductQuantities[salesOrderItem] = editedQty;
        }
      });
    });

  totalQuantity = Object.values(mainProductQuantities).reduce((sum, qty) => sum + (qty || 0), 0);

  console.log("=== QUANTITY VALIDATION START ===");
  console.log("Original Total Quantity:", originalTotalQuantity);
  console.log("Current Total Quantity:", totalQuantity);

  if (totalQuantity !== originalTotalQuantity) {
    toast.error(
      `Total quantity mismatch! Expected ${originalTotalQuantity}, but got ${totalQuantity}.`
    );
    return;
  }

  console.log("✅ Quantity validation passed");
} else {
  console.log("✅ No LINE ITEM or PRICE CHANGE — skipping quantity validation");
}


    // 🔄 Send all approvals
    try {
      for (const req of finalApprovalsToSend) {
        const updateExistingLineItems = async (subOrderId: string, changedProducts: any[], orderSplitId: string) => {
          if (!changedProducts || changedProducts.length === 0) return;
          console.log(`Updating LINE_ITEMs for subOrder ${subOrderId}`);
          console.log("Products to update:", JSON.stringify(changedProducts, null, 2));
          for (const product of changedProducts) {
            if (product.salesOrderItem && !product.isNew) {
              console.log(`Updating salesOrderItem=${product.salesOrderItem}, newQuantity=${product.newQuantity}, materialCode=${product.materialCode}`);
              await updateLineItem(subOrderId, product.salesOrderItem, product.newQuantity, orderSplitId);
            } else {
              console.log(`Sending NEW line item for approval: materialCode=${product.materialCode}, newQuantity=${product.newQuantity}`);
            }
          }
        };

        // Handle combined line item requests
        if (req.requestType === "LINE ITEM" && req.details.changeType === "COMBINED") {
          //await updateExistingLineItems(subOrderData.subOrder.id, req.details.changedProducts, orderSplitId);
        } else if (req.requestType === "LINE ITEM" || req.requestType === "LINE ITEM UPDATE") {
          //await updateExistingLineItems(subOrderData.subOrder.id, req.details.changedProducts || [], orderSplitId);
        }

        await sendApprovalRequest(req);

        await addActivityComment("Approval Sent", `${req.requestType} approval sent for sub-order ${subOrderData.subOrder.id}`);
        toast.success(`${req.requestType} approval request sent!`);
      }

      // ✅ Reset states
        setIsPriceEditMode(false);
      setEditExtractedData(null);
      setPendingApprovals([]);
      setShowLineItemInputs(false);
      setEditedApprovalPrices({});
      setEditedApprovalQuantities({});
      setApprovalReasons({});
      setApprovalQtyReasons({});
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
            oldQuantity: p.quantity,
            oldPricePerWp: p.pricePerWp,
            reason: "",
            isNew: false, // Reset isNew flag after sending
          })),
        },
      }));

      await fetchApprovals();
    } catch (error: any) {
      console.error("Error sending approval request:", error);
      toast.error(error.response?.data?.message || error.message || "Failed to send approval requests");
    }
  };

  const handleApprovalQuantityChange = (
    groupIndex: number,
    productIndex: number,
    newQuantity: number
  ) => {
    console.log("=== handleApprovalQuantityChange triggered ===");
    console.log("Group Index:", groupIndex, "Product Index:", productIndex, "New Quantity:", newQuantity);

    // Keep existing state for UI
    setEditedApprovalQuantities(prev => {
      const updated = {
        ...prev,
        [`${groupIndex}-${productIndex}`]: newQuantity
      };
      console.log("Updated editedApprovalQuantities:", updated);
      return updated;
    });

    // Sync into editData products so this counts as an update
    setEditData(prev => {
      if (!prev) {
        console.log("❌ No previous editData found");
        return prev;
      }

      const updatedProducts = [...prev.subOrder.products];
      const approvalProduct = approvals[groupIndex].details.changedProducts[productIndex];

      console.log("Approval Product from approvals[groupIndex]:", approvalProduct);
      console.log("Existing Products in editData:", updatedProducts);

      // Use flexible comparison (string/number) for SalesOrderItem
      const matchIndex = updatedProducts.findIndex(p =>
        p.code === approvalProduct.materialCode &&
        String(p.salesOrderItem) === String(approvalProduct.salesOrderItem)
      );

      console.log("Matched product index:", matchIndex);

      if (matchIndex !== -1) {
        let currentProduct = { ...updatedProducts[matchIndex] };
        console.log("✅ Found matching product before update:", currentProduct);

        // 🔹 Normalize mandatory fields
        currentProduct.salesOrderItem = approvalProduct.salesOrderItem;
        currentProduct.isNew = false;      // force update mode
        currentProduct.isRemoved = false;  // ensure not flagged for removal
        if (!("oldQuantity" in currentProduct)) {
          currentProduct.oldQuantity = approvalProduct.oldQuantity || 0;
        }
        if (!("oldPricePerWp" in currentProduct)) {
          currentProduct.oldPricePerWp = approvalProduct.oldPricePerWp || 0;
        }

        // Update quantity
        currentProduct.quantity = newQuantity;

        if (currentProduct.quantity !== currentProduct.oldQuantity) {
          console.log(`🔄 Quantity changed: old=${currentProduct.oldQuantity}, new=${currentProduct.quantity}`);
          setLineItemChanged(true);
          setEditingLineItemIndex(matchIndex);
        }

        // Recalculate total
        currentProduct.totalValue = Number(currentProduct.quantity) * Number(currentProduct.pricePerWp);
        console.log("Recalculated product totalValue:", currentProduct.totalValue);

        updatedProducts[matchIndex] = currentProduct;

        const totalValue = updatedProducts
          .filter(p => !p.isRemoved)
          .reduce((sum, product) => sum + product.totalValue, 0);

        console.log("🔢 New totalValue for subOrder:", totalValue);

        const newState = {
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

        console.log("📦 Final updated product (will be sent to backend):", currentProduct);
        return newState;
      }

      // If no match, treat as new line item
      console.log("❌ No matching product found, this will be a new line item");
      const newItem = {
        code: approvalProduct.materialCode,
        name: approvalProduct.materialDescription,
        wattPeak: approvalProduct.wattPeak,
        quantity: newQuantity,
        oldQuantity: approvalProduct.oldQuantity || 0,
        pricePerWp: approvalProduct.pricePerWp,
        oldPricePerWp: approvalProduct.oldPricePerWp || 0,
        totalValue: newQuantity * Number(approvalProduct.pricePerWp),
        salesOrderItem: approvalProduct.salesOrderItem,
        reason: approvalProduct.reason || "approval",
        isNew: true,
        isRemoved: false
      };

      updatedProducts.push(newItem);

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
     setIsPriceEditMode(true);
    setPricePerWp(true);

    setEditData(prev => {
      if (!prev) return prev;

      // Create a copy of products with editing enabled
      const updatedProducts = prev.subOrder.products.map(product => {
        const salesOrderItem = product.salesOrderItem || "000010";
        const canEditPrice = !hasPendingLineItemApprovals() ||
          hasApprovedLineItemForProduct(product.code, salesOrderItem);

        return {
          ...product,
          isEditingPrice: canEditPrice,
          // Disable editing if there are pending line item approvals and this product doesn't have approved changes
          canEditPrice: canEditPrice
        };
      });

      return {
        ...prev,
        subOrder: {
          ...prev.subOrder,
          products: updatedProducts
        }
      };
    });
  };

 /* const validatePriceChangeReasons = (): boolean => {
    const errors: { [key: string]: string } = {};

    // Check main product price changes
    if (editData) {
      editData.subOrder.products.forEach((product, index) => {
        // Check for price changes without reason
        if (product.pricePerWp !== product.oldPricePerWp && !product.reason?.trim()) {
          errors[`price-${index}`] = "Reason is required for price change";
        }
      });
    }

    // Check approval section price changes
    approvals
      .filter(a => (a.requestType === "PRICE CHANGE" || a.requestType === "LINE ITEM") && a.orderSplitId === splitId)
      .forEach((approval, approvalIndex) => {
        approval.details.changedProducts?.forEach((product, productIndex) => {
          const key = `${approvalIndex}-${productIndex}`;
          const editedPrice = editedApprovalPrices[key];
          const reason = approvalReasons[key];

          // Check if price was edited but no reason provided
          if (editedPrice !== undefined && editedPrice !== product.pricePerWp && !reason?.trim()) {
            errors[`approval-price-${key}`] = "Reason is required for price change";
          }
        });
      });

    setPriceValidationErrors(prev => ({ ...prev, ...errors }));
    return Object.keys(errors).length === 0;
  };*/

  const validatePriceChangeReasons = (): boolean => {
  const errors: { [key: string]: string } = {};

  if (editData) {
    editData.subOrder.products.forEach((product, index) => {
      const priceChangedNow =
        editedApprovalPrices[`main-${index}`] !== undefined &&
        editedApprovalPrices[`main-${index}`] !== product.oldPricePerWp;

      // ✅ Only check for products whose price was actually changed now
      if (priceChangedNow && !product.reason?.trim()) {
        errors[`price-${index}`] = "Reason is required for price change";
      }
    });
  }

  // Check approval section price changes
  approvals
    .filter(
      a =>
        (a.requestType === "PRICE CHANGE" ||
          a.requestType === "LINE ITEM") &&
        a.orderSplitId === splitId
    )
    .forEach((approval, approvalIndex) => {
      approval.details.changedProducts?.forEach((product, productIndex) => {
        const key = `${approvalIndex}-${productIndex}`;
        const editedPrice = editedApprovalPrices[key];
        const reason = approvalReasons[key];

        const priceChanged =
          editedPrice !== undefined && editedPrice !== product.pricePerWp;

        // ✅ Only validate those edited in this session
        if (priceChanged && !reason?.trim()) {
          errors[`approval-price-${key}`] = "Reason is required for price change";
        }
      });
    });

  setPriceValidationErrors(prev => ({ ...prev, ...errors }));
  return Object.keys(errors).length === 0;
};

  // Modify the handleCancelAllPrices function:
  const handleCancelAllPrices = () => {
    setIsPriceEditingMode(false);
    setPricePerWp(false);
     setIsPriceEditMode(false);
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



  useEffect(() => {
    setLocalApprovals(approvals);
  }, [approvals]);



  /*const groupedApprovals = approvals.filter((a) => (a.requestType === "LINE ITEM" || a.requestType === "PRICE CHANGE" || a.requestType === "LINE ITEM UPDATE") && a.orderSplitId === splitId).reduce((acc, approval) => {
    approval.details.changedProducts?.forEach((p) => {
      const key = p.salesOrderItem || "000010"; // default for new items 
      if (!acc[key]) { acc[key] = { salesOrderItem: key, approvals: [], products: [] }; } // push the approval itself 
      acc[key].approvals.push({ type: approval.requestType, status: approval.status, requestedDate: approval.requestedDate || new Date(approval.createdAt).toLocaleDateString(), }); // push product 
      acc[key].products.push({ ...p, approvalIndex: acc[key].approvals.length - 1 });
    }); return acc;
  }, {} as Record<string, { salesOrderItem: string; approvals: { type: string; status: string; requestedDate: string }[]; products: any[]; }>);
  const approvalGroups = Object.values(groupedApprovals);*/

  const groupedApprovals = approvals
  .filter((a) => (a.requestType === "LINE ITEM" || a.requestType === "PRICE CHANGE" || a.requestType === "LINE ITEM UPDATE") && a.orderSplitId === splitId)
  .sort((a, b) => new Date(b.requestedDate || b.createdAt).getTime() - new Date(a.requestedDate || a.createdAt).getTime()) // Sort by date descending
  .reduce((acc, approval) => {
    approval.details.changedProducts?.forEach((p) => {
      const key = p.salesOrderItem || "000010";
      
      if (!acc[key]) {
        acc[key] = { 
          salesOrderItem: key, 
          approvals: [], 
          products: [] 
        };
      }
      
      // Always add to approvals array
      acc[key].approvals.push({ 
        type: approval.requestType, 
        status: approval.status, 
        requestedDate: approval.requestedDate || new Date(approval.createdAt).toLocaleDateString(),
        approvalId: approval.id
      });
      
      // For products, only add if this materialCode doesn't exist OR if it exists but this approval is approved
      const existingProductIndex = acc[key].products.findIndex(
        existing => existing.materialCode === p.materialCode
      );
      
      if (existingProductIndex === -1) {
        // New product, add it
        acc[key].products.push({ 
          ...p, 
          approvalIndex: acc[key].approvals.length - 1
        });
      } else if (approval.status === "Approved") {
        // Replace existing with approved data
        acc[key].products[existingProductIndex] = { 
          ...p, 
          approvalIndex: acc[key].approvals.length - 1
        };
      }
      // If existing is pending and current is also pending, keep the existing one (first come first served)
    });
    
    return acc;
  }, {} as Record<string, { 
    salesOrderItem: string; 
    approvals: { 
      type: string; 
      status: string; 
      requestedDate: string;
      approvalId: number;
    }[]; 
    products: any[]; 
  }>);

const approvalGroups = Object.values(groupedApprovals);
  


  const handleApprovalPriceChange = (
    groupIndex: number,
    productIndex: number,
    newPrice: number,
    relatedProductIndex?: number
  ) => {

    const approval = approvals.find((a, idx) => idx === groupIndex);
    const product = approval?.details?.changedProducts?.[productIndex];

    if (product && hasPendingLineItemApprovals() &&
      !hasApprovedLineItemForProduct(product.materialCode, product.salesOrderItem)) {
      toast.error("Price editing disabled - pending line item approval");
      return;
    }
    // Create unique key based on whether it's a related product or not
    const key = relatedProductIndex !== undefined
      ? `${groupIndex}-${productIndex}-${relatedProductIndex}`
      : `${groupIndex}-${productIndex}`;

    // Clear previous error for this product
    setPriceValidationErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[`approval-${key}`];
      delete newErrors[`approval-price-${key}`];
      return newErrors;
    });

    setEditedApprovalPrices(prev => ({
      ...prev,
      [key]: newPrice
    }));

    const currentReason = approvalReasons[key];

    // Get the original price from the approval data
    const originalPrice = approvals
      .filter(a => (a.requestType === "PRICE CHANGE" || a.requestType === "LINE ITEM") && a.orderSplitId === splitId)
      .find((_, idx) => idx === groupIndex)
      ?.details?.changedProducts?.[productIndex]?.pricePerWp;

    if (newPrice !== originalPrice && !currentReason?.trim()) {
      setPriceValidationErrors(prev => ({
        ...prev,
        [`approval-price-${key}`]: "Reason is required for price change"
      }));
    }
  };

  const handleApprovalReasonChange = (
    groupIndex: number,
    productIndex: number,
    reason: string,
    relatedProductIndex?: number
  ) => {
    // Create unique key based on whether it's a related product or not
    const key = relatedProductIndex !== undefined
      ? `${groupIndex}-${productIndex}-${relatedProductIndex}`
      : `${groupIndex}-${productIndex}`;

    setApprovalReasons(prev => ({
      ...prev,
      [key]: reason
    }));
  };

  const handleApprovalQtyReasonChange = (
    groupIndex: number,
    productIndex: number,
    reason: string
  ) => {
    setApprovalQtyReasons(prev => ({
      ...prev,
      [`${groupIndex}-${productIndex}`]: reason
    }));
  };

  // Helper function to check if product has approved price change
  const hasApprovedPriceChange = (productCode: string, salesOrderItem: string = "000010"): boolean => {
    const productApprovalGroup = approvalGroups.find(group =>
      group.salesOrderItem === salesOrderItem &&
      group.products.some(p => p.materialCode === productCode)
    );

    return productApprovalGroup?.approvals.some(approval =>
      approval.type === "PRICE CHANGE" && approval.status === "Approved"
    ) || false;
  };

  // Helper function to check if product has pending approvals
  const hasPendingApprovals = (productCode: string, salesOrderItem: string = "000010"): boolean => {
    const productApprovalGroup = approvalGroups.find(group =>
      group.salesOrderItem === salesOrderItem &&
      group.products.some(p => p.materialCode === productCode)
    );

    return productApprovalGroup?.approvals.some(approval =>
      approval.status === "Pending"
    ) || false;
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

              {showCancelLineItem && (
                <button
                  onClick={handleCancelLineItem}
                  className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
              )}

              {!isPriceEditingMode ? (
                <button
                  onClick={handleEditPriceAll}
                  disabled={lineItemChanged || showCancelLineItem} // disable edit price while adding line item
                  className={`px-3 py-1 text-sm border rounded ${lineItemChanged || showCancelLineItem
                    ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                    : "text-blue-600 hover:bg-blue-50"
                    }`}
                >
                  Edit Price
                </button>
              ) : (
                <div className="flex gap-2">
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

        {/* Line Item Inputs - Only show when explicitly adding new line items */}
        <div>
          {/* Group products by salesOrderItem (default to "000010" for existing products) */}
          {Object.entries(
            editData?.subOrder.products.reduce((groups, product) => {
              const key = product.salesOrderItem || "000010";
              { console.log('groups', groups) }
              if (!groups[key]) {
                groups[key] = [];
              }
              groups[key].push(product);
              return groups;
            }, {} as Record<string, Product[]>)
          ).map(([salesOrderItem, products]) => {
            // Find approval group for this salesOrderItem
            const approvalGroup = approvalGroups.find(g => g.salesOrderItem === salesOrderItem);

            return (
              <div key={salesOrderItem} className="mb-6">
                {/* Display products for this salesOrderItem */}
                {products
                  .filter(p => !p.isNew) // Only show non-new products in this section
                  .map((product, index) => {
                    const globalIndex = editData?.subOrder.products.findIndex(p => p === product) || 0;

                    // Find approval data for this specific product
                    const approvalProduct = approvalGroup?.products.find(ap =>
                      ap.materialCode === product.code
                    );

                    // Get approval status for this product
                    const approvalStatus = approvalGroup?.approvals[0]?.status;
                    const approvalType = approvalGroup?.approvals[0]?.type;

                    // Check if we should show both values (for pending approvals) or only approved value
                    const hasApprovedValues = approvalStatus === "Approved" && approvalProduct;
                    const hasPendingChanges = approvalStatus === "Pending" && approvalProduct && (
                      approvalProduct.pricePerWp !== product.pricePerWp ||
                      approvalProduct.newQuantity !== product.quantity ||
                      approvalProduct.total !== product.totalValue
                    );

                    return (
                      <div key={globalIndex} className="grid grid-cols-2 md:grid-cols-10 gap-6 text-sm mb-4 p-3 border rounded-md bg-white">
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
                          <div className="text-gray-500">Quantity here</div>
                          {showLineItemInputs ? (
                            <div>
                              <input
                                type="number"
                                value={product.quantity}
                                onChange={(e) => {
                                  const newQuantity = Number(e.target.value);
                                  handleInputChange('subOrder', `products.${globalIndex}.quantity`, newQuantity);
                                  if (newQuantity !== product.oldQuantity) {
                                    setEditingLineItemIndex(globalIndex);
                                  }
                                }}
                                className="border rounded p-1 w-full"
                                // ✅ ONLY disable when status is "Pending"
                                disabled={approvalStatus === "Pending"}
                              />
                              {/* ✅ ONLY show message for Pending status */}
                              {approvalStatus === "Pending" && (
                                <div className="text-xs text-gray-500 mt-1">
                                  Quantity cannot be edited - pending approval
                                </div>
                              )}

                              {editingLineItemIndex === globalIndex && (
                                <div className="mt-2">
                                  <input
                                    type="text"
                                    value={product.reason || ""}
                                    onChange={(e) => handleInputChange("subOrder", `products.${globalIndex}.reason`, e.target.value)}
                                    placeholder="Reason for quantity change"
                                    className={`border rounded p-1 w-full text-xs ${lineItemValidationErrors[`lineitem-${globalIndex}`] ? 'border-red-500' : ''
                                      }`}
                                  />
                                  {lineItemValidationErrors[`lineitem-${globalIndex}`] && (
                                    <div className="text-red-500 text-xs mt-1">
                                      {lineItemValidationErrors[`lineitem-${globalIndex}`]}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div>
                              {hasPendingChanges ? (
                                <div className="space-y-1">
                                  <div className="text-xs text-gray-500">
                                    Old quantity: {approvalProduct.oldQuantity}
                                  </div>
                                  <div>
                                    {approvalProduct.newQuantity}
                                  </div>
                                </div>
                              ) : hasApprovedValues ? (
                                <div className="space-y-1">
                                  <div className="text-xs text-gray-500">
                                    Was: {approvalProduct.oldQuantity}
                                  </div>
                                  <div className="text-gray-600 font-medium">
                                    {approvalProduct.newQuantity} 
                                  </div>
                                </div>
                              ) : (
                                <div>{product.quantity}</div>
                              )}
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="text-gray-500">Price Per Wp</div>
                          <div className="text-xs text-gray-500">
                            Min {product.pricePerWp}
                          </div>
                          {isPriceEditingMode ? (
                            <div className="space-y-1">
                              <div className="text-xs text-gray-500">Original: {product.oldPricePerWp || product.pricePerWp}</div>
                              <input
                                type="number"
                                value={product.pricePerWp}
                                onChange={(e) => handleInputChange("subOrder", `products.${globalIndex}.pricePerWp`, Number(e.target.value))}
                                className="border rounded p-1 w-full"
                                disabled={hasPendingApprovals(product.code, product.salesOrderItem || "000010") &&
                                  !hasApprovedPriceChange(product.code, product.salesOrderItem || "000010")}
                              />
                              {hasPendingApprovals(product.code, product.salesOrderItem || "000010") &&
                                !hasApprovedPriceChange(product.code, product.salesOrderItem || "000010") && (
                                  <div className="text-xs text-red-500 mt-1">
                                    Price editing disabled - pending approvals exist
                                  </div>
                                )}
                              <div className="mt-2">
                               {/*
                                <input
                                  type="text"
                                  value={product.reason || ""}
                                  onChange={(e) => handleInputChange("subOrder", `products.${globalIndex}.reason`, e.target.value)}
                                  placeholder="Reason for price change"
                                  className={`border rounded p-1 w-full text-xs ${priceValidationErrors[`price-${globalIndex}`] ? 'border-red-500' : ''
                                    }`}
                                  disabled={hasPendingApprovals(product.code, product.salesOrderItem || "000010") &&
                                    !hasApprovedPriceChange(product.code, product.salesOrderItem || "000010")}
                                />
                                */}
                                {priceValidationErrors[`price-${globalIndex}`] && (
                                  <div className="text-red-500 text-xs mt-1">
                                    {priceValidationErrors[`price-${globalIndex}`]}
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              {hasPendingChanges ? (
                                <div className="space-y-1">
                                  <div className="text-xs text-gray-500">
                                    Fixed {product.pricePerWp}
                                  </div>
                                  <div className="text-gray-600 font-medium">
                                    {approvalProduct.pricePerWp}
                                  </div>
                                </div>
                              ) : hasApprovedValues ? (
                                <div className="text-gray-600 font-medium">
                                  {approvalProduct.pricePerWp}
                                </div>
                              ) : (
                                <>
                                  <div>{product.pricePerWp}</div>
                                  {product.oldPricePerWp && product.pricePerWp !== product.oldPricePerWp && (
                                    <span className="text-xs text-orange-600">
                                      (was {product.oldPricePerWp})
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="text-gray-500">Quantity in Watt</div>
                          <div>
                            {(() => {
                              let displayQuantity = product.quantity;
                              if (hasPendingChanges || hasApprovedValues) {
                                displayQuantity = approvalProduct.newQuantity;
                              }
                              const totalKw = product.wattPeak * displayQuantity;
                              if (totalKw >= 1000_000) {
                                return `${(totalKw / 1_000_000).toFixed(2)} MW`;
                              } else if (totalKw >= 1000) {
                                return `${(totalKw / 1000).toFixed(2)} kW`;
                              } else {
                                return `${totalKw} W`;
                              }
                            })()}
                          </div>
                        </div>

                        <div>
                          <div className="text-gray-500">Total Value</div>
                          <div>
                            {hasPendingChanges ? (
                              <div className="space-y-1">
                                <div className="text-xs text-gray-500">
                                  Fixed ₹{product.totalValue.toLocaleString("en-IN")}
                                </div>
                                <div className="text-gray-600 font-medium">
                                  ₹{approvalProduct.total?.toLocaleString("en-IN")}
                                </div>
                              </div>
                            ) : hasApprovedValues ? (
                              <div className="text-gray-600 font-medium">
                                ₹{approvalProduct.total?.toLocaleString("en-IN")}
                              </div>
                            ) : (
                              <div>₹{product.totalValue.toLocaleString("en-IN")}</div>
                            )}
                          </div>
                        </div>

                        {/*editingLineItemIndex === globalIndex && (
                          <div className="mt-2">
                            <input
                              type="text"
                              value={product.reason || ""}
                              onChange={(e) => handleInputChange("subOrder", `products.${globalIndex}.reason`, e.target.value)}
                              placeholder="Reason for quantity change"
                              className="border rounded p-1 w-full text-xs"
                            />
                          </div>
                        )*/}

                        <div>
                          {/* Show reason input when in price editing mode OR show approval reason */}
                          {isPriceEditingMode ? (
                            <div className="space-y-2">
                              <div className="text-gray-500 text-xs">Reason for change</div>
                              <input
                                type="text"
                                value={product.reason || ""}
                                onChange={(e) => handleInputChange("subOrder", `products.${globalIndex}.reason`, e.target.value)}
                                className="border rounded p-1 w-full"
                                placeholder="Enter reason"
                              />
                            </div>
                          ) : (hasPendingChanges || hasApprovedValues) && approvalProduct.reason ? (
                            <div className="space-y-2">
                              <div className="text-gray-500 text-xs">Approval Reason</div>
                              <div className="text-xs text-gray-600 p-1 rounded">
                                {approvalProduct.reason}
                              </div>
                            </div>
                          ) : null}
                        </div>

                        {/* Approval Status Column */}
                        <div>
                          <div className="text-gray-500">Approval Status</div>
                          {approvalStatus ? (
                            <div className="space-y-1">
                              <span
                                className={`px-2 py-1 rounded-full text-xs font-medium ${approvalStatus === "Pending"
                                    ? "bg-blue-100 text-blue-800"
                                    : approvalStatus === "Approved"
                                      ? "bg-green-100 text-green-800"
                                      : approvalStatus === "Rejected"
                                        ? "bg-red-100 text-red-800"
                                        : "bg-gray-100 text-gray-800"
                                  }`}
                              >
                                {approvalStatus}
                              </span>
                              {approvalType && (
                                <div className="text-xs text-gray-500 mt-1">
                                  {approvalType === "PRICE CHANGE"
                                    ? "Price Change"
                                    : approvalType === "LINE ITEM UPDATE"
                                      ? "Line Item Update"
                                      : approvalType === "LINE ITEM"
                                        ? "New Line Item"
                                        : approvalType}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="text-xs text-gray-400 italic">
                              No approval
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            );
          })}
        </div>

        {/* Line Item Inputs - Show new line items when Add Line Item is clicked */}
        {showLineItemInputs && editData?.subOrder.products
          .filter(p => !p.isRemoved && p.isNew)
          .map((product, index) => {
            const globalIndex = editData.subOrder.products.findIndex(p => p === product);
            return (
              <div key={globalIndex} className="grid grid-cols-2 md:grid-cols-10 gap-6 text-sm mb-4 p-3  rounded-md bg-white relative">
                {/* Remove Button */}
                <div>
                  <div className="text-gray-500">Material Code</div>
                  <input
                    type="text"
                    value={product.code}
                    onChange={(e) => handleInputChange("subOrder", `products.${globalIndex}.code`, e.target.value)}
                    className="border rounded p-1 w-full"
                  />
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
                      if (totalKw >= 1000_000) {
                        return `${(totalKw / 1_000_000).toFixed(2)} MW`;
                      } else if (totalKw >= 1000) {
                        return `${(totalKw / 1000).toFixed(2)} kW`;
                      } else {
                        return `${totalKw} W`;
                      }
                    })()}
                  </div>
                </div>

                <div>
                  <div className="text-gray-500">Quantity</div>
                  <input
                    type="number"
                    value={product.quantity}
                    onChange={(e) => {
                      const newQuantity = Number(e.target.value);
                      handleInputChange('subOrder', `products.${globalIndex}.quantity`, newQuantity);
                      if (newQuantity !== product.oldQuantity) {
                        setEditingLineItemIndex(globalIndex);
                      }
                    }}
                    className="border rounded p-1 w-full"
                  />
                </div>

                <div>
                  <div className="text-gray-500">Price Per Wp here</div>
                  {pricePerWp ? (
                    <div>
                      <input
                        type="number"
                        value={product.pricePerWp}
                        onChange={(e) => handlePriceChange(globalIndex, Number(e.target.value))}
                        className={`border rounded p-1 w-full ${priceValidationErrors[`price-${globalIndex}`] ? 'border-red-500' : ''
                          }`}
                      />
                      {priceValidationErrors[`price-${globalIndex}`] && (
                        <div className="text-red-500 text-xs mt-1">
                          {priceValidationErrors[`price-${globalIndex}`]}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div>{product.pricePerWp}</div>
                      {/*product.oldPricePerWp && product.pricePerWp !== product.oldPricePerWp && (
                  <span className="text-xs text-grey-600">
                    (Fixed {product.oldPricePerWp})
                  </span>
                )*/}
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
                        onChange={(e) => handleInputChange("subOrder", `products.${globalIndex}.reason`, e.target.value)}
                        className={`border rounded p-1 w-full ${lineItemValidationErrors[`newlineitem-${globalIndex}`] ||
                            priceValidationErrors[`price-${globalIndex}`] ? 'border-red-500' : ''
                          }`}
                        placeholder="Enter reason"
                      />
                      {lineItemValidationErrors[`newlineitem-${globalIndex}`] && (
                        <div className="text-red-500 text-xs mt-1">
                          {lineItemValidationErrors[`newlineitem-${globalIndex}`]}
                        </div>
                      )}
                      {priceValidationErrors[`price-${globalIndex}`] && (
                        <div className="text-red-500 text-xs mt-1">
                          {priceValidationErrors[`price-${globalIndex}`]}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  {/* Additional reason column if needed */}
                </div>

                {product.isNew && (
                  <div className="flex items-center justify-center">
                    <img
                      src={Delete}
                      alt="Delete"
                      className="w-10 h-10 cursor-pointer"
                      onClick={() => handleRemoveLineItem(globalIndex)}
                    />
                  </div>
                )}
              </div>
            );
          })}

        {/* Approval Groups - Keep as is */}
        {approvalsLoading ? (
          <div className="text-sm text-gray-500 mt-4">Loading approvals...</div>
        ) : (
          approvalGroups.map((group, groupIndex) => {
            // Filter out groups that are already shown in the main product display
            if (group.salesOrderItem === "000010") return null;

            // Get unique products by material code to avoid duplicates
            const uniqueProducts = group.products.reduce((acc, product) => {
              if (!acc.find(p => p.materialCode === product.materialCode)) {
                acc.push(product);
              }
              return acc;
            }, []);

            return (
              <div key={groupIndex} className="mb-4 bg-white border rounded-md">
                {/* Product details */}
                <div className="p-4">
                  {uniqueProducts.map((p, productIndex) => {
                    // Get approval status for this product
                    const approvalStatus = group.approvals[0]?.status;
                    const isApproved = approvalStatus === "Approved";
                    const isPending = approvalStatus === "Pending";

                    // Get all products with same material code to compare values
                    const relatedProducts = group.products.filter(
                      product => product.materialCode === p.materialCode
                    );

                    // Check for differing values
                    const hasDifferingPrice = relatedProducts.some(
                      product => product.pricePerWp !== relatedProducts[0].pricePerWp
                    );
                    const hasDifferingTotal = relatedProducts.some(
                      product => product.total !== relatedProducts[0].total
                    );
                    const hasDifferingReason = relatedProducts.some(
                      product => product.reason !== relatedProducts[0].reason
                    );

                    const hasAnyDifferingValues = hasDifferingPrice || hasDifferingTotal || hasDifferingReason;

                    return (
                      <div key={`${groupIndex}-${productIndex}`} className="mb-6 last:mb-0">
                        <div className="grid grid-cols-2 md:grid-cols-10 gap-6 text-sm">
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

                          {/* Quantity Field */}
                          <div>
                            <div className="text-gray-500">Quantity</div>
                            {showLineItemInputs ? (
                              <div className="space-y-2">
                                <input
                                  type="number"
                                  value={editedApprovalQuantities[`${groupIndex}-${productIndex}`] ?? p.newQuantity}
                                  onChange={(e) => handleApprovalQuantityChange(groupIndex, productIndex, Number(e.target.value))}
                                  placeholder="New Quantity"
                                  className="border rounded p-1 w-full"
                                  disabled={approvalStatus === "Pending"}
                                />
                                {approvalStatus === "Pending" && (
                                  <div className="text-xs text-gray-500">
                                    Quantity cannot be edited - pending approval
                                  </div>
                                )}

                                {/* ADD REASON INPUT FIELD HERE */}
                                <div className="mt-2">
                                  <input
                                    type="text"
                                    value={approvalQtyReasons[`${groupIndex}-${productIndex}`] ?? ""}
                                    onChange={(e) => handleApprovalQtyReasonChange(groupIndex, productIndex, e.target.value)}
                                    placeholder="Reason for quantity change"
                                    className={`border rounded p-1 w-full text-xs ${lineItemValidationErrors[`approval-lineitem-${groupIndex}-${productIndex}`] ? 'border-red-500' : ''
                                      }`}
                                  />
                                  {lineItemValidationErrors[`approval-lineitem-${groupIndex}-${productIndex}`] && (
                                    <div className="text-red-500 text-xs mt-1">
                                      {lineItemValidationErrors[`approval-lineitem-${groupIndex}-${productIndex}`]}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div>
                                {isPending ? (
                                  <div className="space-y-1">
                                    <div className="text-xs text-gray-500">
                                      Old: {p.oldQuantity}
                                    </div>
                                    <div className="text-gray-600 font-medium">
                                      {p.newQuantity}
                                    </div>
                                  </div>
                                ) : isApproved ? (
                                  <div className="text-gray-600 font-medium">
                                    {p.newQuantity}
                                  </div>
                                ) : (
                                  <div className="mb-1">
                                    <span className="font-medium text-grey-600">{p.newQuantity}</span>
                                  </div>
                                )}
                              </div>
                            )}

                          </div>

                          {/* Quantity in Watt */}
                          <div>
                            <div className="text-gray-500">Quantity in Watt</div>
                            <div>
                              {(() => {
                                const displayQuantity = isApproved || isPending ? p.newQuantity : (p.newQuantity ?? p.oldQuantity);
                                const totalW = p.wattPeak * displayQuantity;
                                if (totalW >= 1_000_000) return `${(totalW / 1_000_000).toFixed(2)} MW`;
                                if (totalW >= 1000) return `${(totalW / 1000).toFixed(2)} kW`;
                                return `${totalW} W`;
                              })()}
                            </div>
                          </div>

                          {/* Price Per Wp */}
                          <div>
                            <div className="text-gray-500">Price Per Wp</div>
                            {hasDifferingPrice ? (
                              <div className="space-y-1">
                                {relatedProducts.map((product, idx) => {
                                  // Create unique key for each related product
                                  const uniqueKey = `${groupIndex}-${productIndex}-${idx}`;
                                  return (
                                    <div key={uniqueKey}>
                                      {isPriceEditingMode ? (
                                        <div className="mb-2">
                                          <div className="text-xs text-gray-500 mb-1">
                                            {group.approvals[product.approvalIndex]?.type.split('_').join(' ')}
                                          </div>
                                          <input
                                            type="number"
                                            value={editedApprovalPrices[uniqueKey] ?? product.pricePerWp}
                                            onChange={(e) =>
                                              handleApprovalPriceChange(
                                                groupIndex,
                                                productIndex,
                                                Number(e.target.value),
                                                idx // Add index to differentiate between related products
                                              )
                                            }
                                            className={`border rounded p-1 w-full text-sm ${priceValidationErrors[`approval-${uniqueKey}`] ? 'border-red-500' : ''
                                              }`}
                                            disabled={hasPendingLineItemApprovals() && group.approvals[0]?.status !== "Approved"}
                                          />
                                          {priceValidationErrors[`approval-${uniqueKey}`] && (
                                            <div className="text-red-500 text-xs mt-1">
                                              {priceValidationErrors[`approval-${uniqueKey}`]}
                                            </div>
                                          )}
                                          {hasPendingLineItemApprovals() && group.approvals[0]?.status !== "Approved" && (
                                            <div className="text-xs text-red-500 mt-1">
                                              Price editing disabled - pending line item approval
                                            </div>
                                          )}

                                          {/* Add reason input for approval price changes */}
                                          <div className="mt-2">
                                            <input
                                              type="text"
                                              value={approvalReasons[uniqueKey] ?? product.reason}
                                              onChange={(e) =>
                                                handleApprovalReasonChange(
                                                  groupIndex,
                                                  productIndex,
                                                  e.target.value,
                                                  idx
                                                )
                                              }
                                              className={`border rounded p-1 w-full text-xs ${priceValidationErrors[`approval-price-${uniqueKey}`] ? 'border-red-500' : ''
                                                }`}
                                              placeholder="Reason for price change"
                                            />
                                            {priceValidationErrors[`approval-price-${uniqueKey}`] && (
                                              <div className="text-red-500 text-xs mt-1">
                                                {priceValidationErrors[`approval-price-${uniqueKey}`]}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="text-sm">
                                          {isPending ? (
                                            <div className="space-y-1">
                                              <div className="text-xs text-gray-500">
                                                Fixed: {product.oldPricePerWp}
                                              </div>
                                              <div className="text-gray-600 font-medium">
                                                {product.pricePerWp}
                                              </div>
                                            </div>
                                          ) : isApproved ? (
                                            <div className="text-gray-600 font-medium">
                                              {product.pricePerWp}
                                            </div>
                                          ) : (
                                            <>
                                              <span className="text-xs text-gray-500">
                                                {group.approvals[product.approvalIndex]?.type.split('_').join(' ')}:{" "}
                                              </span>
                                              {product.pricePerWp}
                                            </>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div>
                                {isPriceEditingMode ? (
                                  <div className="space-y-2">
                                    <input
                                      type="number"
                                      value={editedApprovalPrices[`${groupIndex}-${productIndex}`] ?? p.pricePerWp}
                                      onChange={(e) =>
                                        handleApprovalPriceChange(
                                          groupIndex,
                                          productIndex,
                                          Number(e.target.value)
                                        )
                                      }
                                      className={`border rounded p-1 w-full ${priceValidationErrors[`approval-${groupIndex}-${productIndex}`] ? 'border-red-500' : ''
                                        }`}
                                    />
                                    {priceValidationErrors[`approval-${groupIndex}-${productIndex}`] && (
                                      <div className="text-red-500 text-xs mt-1">
                                        {priceValidationErrors[`approval-${groupIndex}-${productIndex}`]}
                                      </div>
                                    )}

                                    {/* Add reason input for approval price changes */}
                                    <div className="mt-2">
                                      {/*
                                       <input
                                        type="text"
                                        value={approvalReasons[`${groupIndex}-${productIndex}`] ?? p.reason}
                                        onChange={(e) =>
                                          handleApprovalReasonChange(
                                            groupIndex,
                                            productIndex,
                                            e.target.value
                                          )
                                        }
                                        className={`border rounded p-1 w-full text-xs ${priceValidationErrors[`approval-price-${groupIndex}-${productIndex}`] ? 'border-red-500' : ''
                                          }`}
                                        placeholder="Reason for price change"
                                      />
                                       */}
                                     
                                      {priceValidationErrors[`approval-price-${groupIndex}-${productIndex}`] && (
                                        <div className="text-red-500 text-xs mt-1">
                                          {priceValidationErrors[`approval-price-${groupIndex}-${productIndex}`]}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <div>
                                    {isPending ? (
                                      <div className="space-y-1">
                                        <div className="text-xs text-gray-500">
                                          Fixed: {p.oldPricePerWp}
                                        </div>
                                        <div className="text-gray-600 font-medium">
                                          {p.pricePerWp}
                                        </div>
                                      </div>
                                    ) : isApproved ? (
                                      <div className="text-gray-600 font-medium">
                                        {p.pricePerWp}
                                      </div>
                                    ) : (
                                      <div>{p.pricePerWp}</div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Total Value */}
                          <div>
                            <div className="text-gray-500">Total Value</div>
                            {hasDifferingTotal ? (
                              <div className="space-y-1">
                                {relatedProducts.map((product, idx) => (
                                  <div key={idx} className="text-sm">
                                    {isPending ? (
                                      <div className="space-y-1">
                                        <div className="text-xs text-gray-500">
                                          Fixed: ₹{(product.oldQuantity * product.oldPricePerWp).toLocaleString("en-IN")}
                                        </div>
                                        <div className="text-gray-600 font-medium">
                                          ₹{product.total?.toLocaleString("en-IN")}
                                        </div>
                                      </div>
                                    ) : isApproved ? (
                                      <div className="text-gray-600 font-medium">
                                        ₹{product.total?.toLocaleString("en-IN")}
                                      </div>
                                    ) : (
                                      <>
                                        <span className="text-xs text-gray-500">
                                          {group.approvals[product.approvalIndex]?.type.split('_').join(' ')}:
                                        </span>
                                        <div>₹{product.total}</div>
                                      </>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div>
                                {isPending ? (
                                  <div className="space-y-1">
                                    <div className="text-xs text-gray-500">
                                      Fixed: ₹{(p.oldQuantity * p.oldPricePerWp).toLocaleString("en-IN")}
                                    </div>
                                    <div className="text-gray-600 font-medium">
                                      ₹{p.total?.toLocaleString("en-IN")}
                                    </div>
                                  </div>
                                ) : isApproved ? (
                                  <div className="text-gray-600 font-medium">
                                    ₹{p.total?.toLocaleString("en-IN")}
                                  </div>
                                ) : (
                                  <div>₹{p.total?.toLocaleString("en-IN")}</div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Reason */}
                          <div className="md:col-span-2">
                            <div className="text-gray-500">Reason</div>
                            {hasDifferingReason ? (
                              <div className="space-y-2">
                                {relatedProducts.map((product, idx) => {
                                  const uniqueKey = `${groupIndex}-${productIndex}-${idx}`;
                                  return (
                                    <div key={uniqueKey}>
                                      {isPriceEditingMode ? (
                                        <div className="mb-2">
                                          <div className="text-xs text-gray-500 mb-1">
                                            {group.approvals[product.approvalIndex]?.type.split('_').join(' ')}
                                          </div>
                                          <input
                                            type="text"
                                            value={approvalReasons[uniqueKey] ?? product.reason}
                                            onChange={(e) =>
                                              handleApprovalReasonChange(
                                                groupIndex,
                                                productIndex,
                                                e.target.value,
                                                idx
                                              )
                                            }
                                            className="border rounded p-1 w-full text-xs"
                                            placeholder="Reason"
                                          />
                                        </div>
                                      ) : (
                                        <div className="text-sm">
                                          <span className="text-xs text-gray-500">
                                            {group.approvals[product.approvalIndex]?.type.split('_').join(' ')}:
                                          </span>
                                          <div>{product.reason || "No reason"}</div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div>
                                {isPriceEditingMode ? (
                                  <input
                                    type="text"
                                    value={approvalReasons[`${groupIndex}-${productIndex}`] ?? p.reason}
                                    onChange={(e) =>
                                      handleApprovalReasonChange(
                                        groupIndex,
                                        productIndex,
                                        e.target.value
                                      )
                                    }
                                    className="border rounded p-1 w-full text-xs"
                                    placeholder="Reason"
                                  />
                                ) : (
                                  <div>{p.reason || "No reason"}</div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Approval Status */}
                          <div className="flex flex-col text-sm">
                            {group.approvals.map((s, i) => (
                              <span
                                key={i}
                                className={`px-2 py-0.5 rounded-full ${s.status === "Pending"
                                    ? "text-[#1D4AB8]"
                                    : s.status === "Approved"
                                      ? "text-[#060505]"
                                      : "text-red-700"
                                  }`}
                              >
                                {s.type === "PRICE CHANGE"
                                  ? "Price Change Approval"
                                  : s.type === "LINE ITEM UPDATE"
                                    ? "Line Item Update Approval"
                                    : "New Line Item Approval"}{" "}
                                - {s.status}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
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