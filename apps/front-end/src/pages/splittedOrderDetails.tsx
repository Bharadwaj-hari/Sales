import { useState, useEffect } from "react";
import Stepper from "../components/common/Stepper/Stepper";
import { toast } from "react-toastify";
import { useAuthStore } from "../store/auth.store";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useDocumentStore } from "../store/document.store";
import { useApprovalStore } from "../store/approval.store";
import { useSalesStore } from "../store/sales.store";
import { useActivityStore } from "../store/activity.store";
import ShipmentDropdown from "./modals/shippment.modal";
import { createDo } from "Service/sales.service";
import { approvalService } from "Service/approval.service";
import React from 'react'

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
  shipTo?: string;
}

interface SubOrderData {
  subOrder: {
    soNumber: string;
    id: string;
    customer: string;
    orderDate: string;
    totalValue: number;
    products: Product[];
    shipFrom: string;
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

function transformOrder(master: any, sub: any): SubOrderData {
  const materials = sub.materials || master.lineItems || [];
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
      oldQuantity: quantity,
      pricePerWp: pricePerWp,
      oldPricePerWp: pricePerWp,
      totalValue: totalValue,
      isRemoved: false,
      shipTo: sub.shipTo || master.ship_to || "East India",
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
      shipFrom: sub.shipFrom || master.ship_from || "Kolkata",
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
      term: sub.paymentTerm || "Z002",
      billedTo: sub.billTo || master.opportunity?.account?.bill_to_name || "Darshan",
      type: "LC",
      lcNumber: "",
      validity: "",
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
  const { approvals, fetchApprovals, loading: approvalsLoading, prices, fetchPrices } = useApprovalStore();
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
  const [editingApprovalItem, setEditingApprovalItem] = useState<{ approvalIndex: number, productIndex: number } | null>(null);
  const [approvalReasons, setApprovalReasons] = useState<{ [key: string]: string }>({});
  const [editedApprovalData, setEditedApprovalData] = useState<{ [key: string]: Partial<Product> }>({});
  const [selected, setSelected] = useState<string>("");
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [ledgerBalance, setLedgerBalance] = useState('');
  const [ledgerAmount, setLedgerAmount] = useState<number | null>(null);
  const [editingDelivery, setEditingDelivery] = useState(false);

  const navigate = useNavigate();

  const navigateToBom = (material_id: string) => {
    navigate('/bom/' + material_id);
  };

  useEffect(() => {
    console.log("selectedOrder", selectedOrder);

    const fetchLedger = async () => {
      const soldToPartyId = selectedOrder?.splitOrders?.[32]?.accountInfo?.shipToParties?.[0]?.value;

      if (!soldToPartyId) {
        console.warn("⚠️ No soldToPartyId found in selectedOrder");
        return;
      }

      console.log("🔎 Fetching ledger balance for soldToPartyId:", soldToPartyId);
      setLoadingLedger(true);

      try {
        const data = await approvalService.getLedgerBalance(soldToPartyId);
        const amount = data?.response;
        console.log("💰 Ledger Amount:", amount);
        setLedgerAmount(amount ? parseFloat(amount) : null);
        setLedgerBalance(data);
      } catch (error: any) {
        console.error("❌ Error fetching ledger balance:", error);
        toast.error("Failed to fetch ledger balance");
      } finally {
        setLoadingLedger(false);
      }
    };

    if (selectedOrder) {
      fetchLedger();
    }
  }, [selectedOrder]);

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
        (a) => a.requestType === "PAYMENT" && a.orderSplitId === splitId
      );
      setPaymentApprovals(related);
    }
  }, [approvals, orderSplitId]);

  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  useEffect(() => {
    if (extractedData) {
      setEditExtractedData(extractedData);
      setShowExtractedData(true);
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
  }, [extractedData]);

  useEffect(() => {
    if (selectedOrder && splitId) {
      const currentSubOrder = selectedOrder.splitOrders.find((v: any) => v.id === splitId);
      if (currentSubOrder) {
        const output = transformOrder(selectedOrder, currentSubOrder);
        setSubOrderData(output);
        setEditData(output);
      }
    }
  }, [selectedOrder, splitId]);

 
    const handleCreateDispatchOrder = async () => {
    try {
      console.log("Creating dispatch order for:", subOrderData?.subOrder.id);
      await createDo(subOrderData?.subOrder.id, selected);
      
      // Add activity comment for dispatch order creation
      await addActivityComment(
        "Dispatch Order Created", 
        `Dispatch order created for sub-order ${subOrderData?.subOrder.id} with shipment ${selected}`
      );
      
      toast.success("Dispatch order created successfully!");
    } catch (error) {
      console.error("Error creating dispatch order:", error);
      toast.error("Failed to create dispatch order");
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
    setShowLineItemInputs(false);
    toast.info("Changes discarded");
  };

  const handleDeliveryEdit = () => {
    setEditingDelivery(true);
  };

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

  const handleDeliveryCancel = () => {
    setEditData(subOrderData);
    setEditingDelivery(false);
    toast.info("Delivery changes discarded");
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
        currentProduct[productField] = value;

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
            currentProduct.totalValue = Number(currentProduct.quantity) * currentProduct.pricePerWp;
            console.log('Auto-populated product:', currentProduct);
          }
        }

        if (productField === "quantity" || productField === "shipTo") {
          setLineItemChanged(true);
        }

        if (productField === "quantity") {
          currentProduct.totalValue = value * currentProduct.pricePerWp;
        }
        if (productField === "pricePerWp") {
          currentProduct.totalValue = currentProduct.quantity * value;
        }

        updatedProducts[productIndex] = currentProduct;
        const totalValue = updatedProducts.filter(p => !p.isRemoved)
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
        shipTo: prev.delivery.shipTo || "East India",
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
          totalValue,
        },
        payment: {
          ...prev.payment,
          totalAmount: totalValue,
        },
      };
    });
  };

  const handleSaveLineItem = (index: number) => {
    if (!editData) return;
    const product = editData.subOrder.products[index];
    if (!product.reason && (product.isNew || product.quantity !== product.oldQuantity || product.shipTo !== subOrderData?.subOrder.products[index]?.shipTo)) {
      toast.warn("Reason is required for line item change");
      return;
    }
    if (!product.isNew && product.quantity === product.oldQuantity && product.shipTo === subOrderData?.subOrder.products[index]?.shipTo) {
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
      shipTo: product.shipTo,
    }];
    const approval = {
      orderSplitId,
      requestType: "LINE_ITEM_EDIT",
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
    toast.success("LINE_ITEM_EDIT approval saved! Will be sent when you click 'Send for Approval'.");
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
        products[index].shipTo = subOrderData?.subOrder.products[index]?.shipTo || products[index].shipTo;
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
          totalValue,
        },
        payment: {
          ...prev.payment,
          totalAmount: totalValue,
        },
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
      shipTo: product.shipTo,
    }];
    const approval = {
      orderSplitId,
      requestType: "PRICE_CHANGE",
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
    toast.success("PRICE_CHANGE approval saved! Will be sent when you click 'Send for Approval'.");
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
          totalValue,
        },
        payment: {
          ...prev.payment,
          totalAmount: totalValue,
        },
      };
    });
    setEditingPriceIndex(null);
  };

  const handleEditApprovalItem = (approvalIndex: number, productIndex: number) => {
    setEditingApprovalItem({ approvalIndex, productIndex });
    const product = approvals[approvalIndex].details.changedProducts[productIndex];
    setApprovalReasons(prev => ({
      ...prev,
      [`${approvalIndex}-${productIndex}`]: product?.reason || "",
    }));
    setEditedApprovalData(prev => ({
      ...prev,
      [`${approvalIndex}-${productIndex}`]: {
        pricePerWp: product.pricePerWp,
        quantity: product.newQuantity,
        shipTo: product.shipTo,
      },
    }));
  };

  const handleSaveApprovalItem = (approvalIndex: number, productIndex: number, product: any) => {
    const reason = approvalReasons[`${approvalIndex}-${productIndex}`];
    if (!reason) {
      toast.warn("Reason is required for changes");
      return;
    }

    if (!product) {
      console.error("No product found for save", { approvalIndex, productIndex });
      return;
    }

    const editedData = editedApprovalData[`${approvalIndex}-${productIndex}`];
    const originalApproval = approvals[approvalIndex];

    const hasChanges =
      editedData.pricePerWp !== product.pricePerWp ||
      editedData.quantity !== product.newQuantity ||
      editedData.shipTo !== product.shipTo;

    if (!hasChanges) {
      toast.warn("No changes detected");
      return;
    }

    const requestType = editedData.pricePerWp !== product.pricePerWp ? "PRICE_CHANGE" : "LINE_ITEM_EDIT";

    const approvalRequest = {
      orderSplitId: originalApproval.orderSplitId,
      requestType,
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
        changedProducts: [
          {
            materialCode: product.materialCode,
            materialDescription: product.materialDescription,
            wattPeak: product.wattPeak,
            oldQuantity: product.oldQuantity,
            newQuantity: editedData.quantity,
            oldPricePerWp: product.oldPricePerWp,
            pricePerWp: editedData.pricePerWp,
            total: editedData.quantity * editedData.pricePerWp,
            reason: reason,
            shipTo: editedData.shipTo,
            salesOrderItem: product.salesOrderItem || null,
          },
        ],
      },
    };

    console.log('approvalRequest', approvalRequest);

    setPendingApprovals((prev) => [...prev, approvalRequest]);
    toast.success(`${requestType} approval saved! Will be sent when you click 'Send for Approval'.`);
    setEditedApprovalData((prev) => {
      const newState = { ...prev };
      delete newState[`${approvalIndex}-${productIndex}`];
      return newState;
    });
    setEditingApprovalItem(null);
  };

  const handleCancelApprovalItem = (approvalIndex: number, productIndex: number) => {
    setEditedApprovalData(prev => {
      const newState = { ...prev };
      delete newState[`${approvalIndex}-${productIndex}`];
      return newState;
    });
    setApprovalReasons(prev => {
      const newState = { ...prev };
      delete newState[`${approvalIndex}-${productIndex}`];
      return newState;
    });
    setEditingApprovalItem(null);
  };

  const handleApprovalItemChange = (approvalIndex: number, productIndex: number, field: string, value: any) => {
    setEditedApprovalData(prev => ({
      ...prev,
      [`${approvalIndex}-${productIndex}`]: {
        ...prev[`${approvalIndex}-${productIndex}`] || {},
        [field]: field === 'quantity' || field === 'pricePerWp' ? Number(value) : value,
      },
    }));
    if (field === 'quantity' || field === 'pricePerWp') {
      setEditedApprovalData(prev => {
        const current = prev[`${approvalIndex}-${productIndex}`] || {};
        const newQuantity = field === 'quantity' ? Number(value) : current.quantity || approvals[approvalIndex].details.changedProducts[productIndex].newQuantity;
        const newPricePerWp = field === 'pricePerWp' ? Number(value) : current.pricePerWp || approvals[approvalIndex].details.changedProducts[productIndex].pricePerWp;
        return {
          ...prev,
          [`${approvalIndex}-${productIndex}`]: {
            ...current,
            quantity: newQuantity,
            pricePerWp: newPricePerWp,
            totalValue: newQuantity * newPricePerWp,
          },
        };
      });
    }
  };

  const handleApprovalReasonChange = (approvalIndex: number, productIndex: number, reason: string) => {
    setApprovalReasons(prev => ({
      ...prev,
      [`${approvalIndex}-${productIndex}`]: reason,
    }));
  };

  const handleSendAllApprovals = async () => {
    if (!orderSplitId || !user?.id || !subOrderData) {
      toast.error("Missing order or user information");
      return;
    }
    const approvalsToSend: any[] = [];
    if (pendingApprovals.length > 0) {
      approvalsToSend.push(...pendingApprovals);
    }
    const changedLineItems = editData?.subOrder.products
      .filter(p => p.isNew || p.quantity !== subOrderData?.subOrder.products[editData.subOrder.products.indexOf(p)]?.quantity || p.shipTo !== subOrderData?.subOrder.products[editData.subOrder.products.indexOf(p)]?.shipTo)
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
        shipTo: p.shipTo,
      }));
    if (changedLineItems.length > 0) {
      approvalsToSend.push({
        orderSplitId,
        requestType: "LINE_ITEM_EDIT",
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
    if (approvalsToSend.length === 0) {
      toast.warn("⚠️ No changes to send for approval");
      return;
    }

    try {
      for (const req of approvalsToSend) {
        console.log("Sending approval request:", req);
        await sendApprovalRequest(req);
        
        // Add activity comment for approval sent
        await addActivityComment(
          "Approval Sent", 
          `${req.requestType} approval sent for sub-order ${subOrderData.subOrder.id}`
        );
        
        toast.success(`${req.requestType} approval request sent!`);
      }
      setPendingApprovals([]);
      setShowLineItemInputs(false);
      await fetchApprovals();
      setShowExtractedData(false);
      setEditExtractedData(null);
    } catch (error: any) {
      console.error("Error sending approval request:", error);
      const errorMessage = error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Failed to send one or more approval requests";
      toast.error(errorMessage);
    }
  };

  const isNonEmptyObject = (obj: any) =>
    obj && typeof obj === "object" && Object.values(obj).some(v => v !== "" && v !== null && v !== undefined);

  const handleExceptionApproval = async () => {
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
        ...subOrderData,
      },
    };

    try {
      console.log("Sending approval request:", req);
      await sendApprovalRequest(req);
      toast.success(`Exception approval request sent!`);
      await fetchApprovals();
      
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
      console.error("Error sending approval request:", error);
      const errorMessage = error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Failed to send one or more approval requests";
      toast.error(errorMessage);
    }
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
          <span className="text-sm font-medium">Back</span>
        </button>
          </div>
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
                <button onClick={handleSave} className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700">
                  Save
                </button>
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
            <div>{subOrderData.subOrder.orderDate}</div>
          </div>
          <div>
            <div className="text-gray-500">Total Value</div>
            <div>₹{subOrderData.subOrder.totalValue}</div>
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
      <div className="bg-[#FFFFFF] p-4 rounded-md shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-blue-800">Product Details</h3>
          <button
            onClick={handleAddLineItem}
            disabled={pricePerWp}
            className={`px-3 py-1 text-sm border rounded ${pricePerWp ? "bg-gray-200 text-gray-400 cursor-not-allowed" : "text-blue-600 hover:bg-blue-50"}`}
          >
            Add Line Item
          </button>
        </div>
        {/* Product Details */}
        <div className="bg-[#FFFFFF] p-4 rounded-md shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-medium text-blue-800">Product Details</h3>
            <button
              onClick={handleAddLineItem}
              disabled={pricePerWp}
              className={`px-3 py-1 text-sm border rounded ${pricePerWp ? "bg-gray-200 text-gray-400 cursor-not-allowed" : "text-blue-600 hover:bg-blue-50"}`}
            >
              Add Line Item
            </button>
          </div>


        {/* Line Item Inputs */}
        {showLineItemInputs && editData?.subOrder.products.filter(p => !p.isRemoved).map((product, index) => (
          <div key={index} className="grid grid-cols-2 md:grid-cols-8 gap-6 text-sm mb-4 p-3 border rounded-md bg-white relative">
            {product.isNew && (
              <button
                onClick={() => handleRemoveLineItem(index)}
                className="absolute top-2 right-2 px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
              >
                Remove
              </button>
            )}
            {/* Line Item Inputs */}
          {showLineItemInputs && editData?.subOrder.products.filter(p => !p.isRemoved).map((product, index) => (
            <div key={index} className="grid grid-cols-2 md:grid-cols-7 gap-6 text-sm mb-4 p-3 border rounded-md bg-white relative">
              {/* Remove Button */}
              {product.isNew && (
                <button
                  onClick={() => handleRemoveLineItem(index)}
                  className="absolute top-2 right-2 px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
                >
                  Remove
                </button>
              )}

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
              </div>

            <div>
              <div className="text-gray-500">Price Per Wp</div>
              {editingPriceIndex === index ? (
                <input
                  type="number"
                  value={product.pricePerWp}
                  onChange={(e) => {
                    handleInputChange("subOrder", `products.${index}.pricePerWp`, Number(e.target.value));
                    setPricePerWp(true);
                  }}
                  className="border rounded p-1 w-full"
                />
              ) : (
                <div className="flex items-center gap-2">
                  <div>{product.pricePerWp}</div>
                  {isEditing && (
                    <button
                      onClick={() => setEditingPriceIndex(index)}
                      className="text-blue-600 hover:underline text-xs"
                    >
                      Edit
                    </button>
                  )}
                </div>
              )}
            </div>

            <div>
              <div className="text-gray-500">Ship To</div>
              {(isEditing || product.isNew) ? (
                <input
                  type="text"
                  value={product.shipTo || ""}
                  onChange={(e) => {
                    handleInputChange("subOrder", `products.${index}.shipTo`, e.target.value);
                    setEditingLineItemIndex(index);
                  }}
                  className="border rounded p-1 w-full"
                />
              ) : (
                <div className="text-red-500">{product.shipTo}</div>
              )}
            </div>
              <div>
                <div className="text-gray-500">Price Per Wp</div>
                {editingPriceIndex === index ? (
                  <input
                    type="number"
                    value={product.pricePerWp}
                    onChange={(e) => handleInputChange("subOrder", `products.${index}.pricePerWp`, Number(e.target.value))}
                    className="border rounded p-1 w-full"
                  />
                ) : (
                  <div className="flex items-center gap-2">
                    <div>{product.pricePerWp}</div>
                  </div>
                )}
              </div>

              <div>
                <div className="text-gray-500">Total Value</div>
                <div>₹{product.totalValue.toLocaleString("en-IN")}</div>
              </div>

            <div>
              {(editingPriceIndex === index || editingLineItemIndex === index) && (
                <div className="space-y-2">
                  <div className="text-gray-500 text-xs">Reason for change</div>
                  <input
                    type="text"
                    value={product.reason || ""}
                    onChange={(e) => handleInputChange("subOrder", `products.${index}.reason`, e.target.value)}
                    className="border rounded p-1 w-full"
                    placeholder="Enter reason"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => editingPriceIndex === index ? handleSavePrice(index) : handleSaveLineItem(index)}
                      className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => editingPriceIndex === index ? handleCancelPrice(index) : handleCancelLineItem(index)}
                      className="px-2 py-1 text-xs border rounded text-gray-600 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
              <div>
                {(editingPriceIndex === index || editingLineItemIndex === index) && (
                  <div className="space-y-2">
                    <div className="text-gray-500 text-xs">Reason for change</div>
                    <input
                      type="text"
                      value={product.reason || ""}
                      onChange={(e) => handleInputChange("subOrder", `products.${index}.reason`, e.target.value)}
                      className="border rounded p-1 w-full"
                      placeholder="Enter reason"
                    />
                    {/*<div className="flex gap-2">
                      <button
                        onClick={() => editingPriceIndex === index ? handleSavePrice(index) : handleSaveLineItem(index)}
                        className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => editingPriceIndex === index ? handleCancelPrice(index) : handleCancelLineItem(index)}
                        className="px-2 py-1 text-xs border rounded text-gray-600 hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                    </div>*/}
                  </div>
                )}
              </div>
            </div>
          ))}

        {/* Existing Product Display */}
        {!showLineItemInputs && (
          <div className="grid grid-cols-2 md:grid-cols-8 gap-6 text-sm mb-4 p-3 border rounded-md bg-white">
            <div>
              <div className="text-gray-500">Material Code</div>
              <div className="text-blue-600 underline cursor-pointer" onClick={() => navigateToBom(subOrderData.subOrder.products[0]?.code)}>
                {subOrderData.subOrder.products[0]?.code}
              </div>
            </div>
            <div>
              <div className="text-gray-500">Material Description</div>
              <div>{subOrderData.subOrder.products[0]?.name}</div>
            </div>
            <div>
              <div className="text-gray-500">Watt Peak</div>
              <div>{subOrderData.subOrder.products[0]?.wattPeak}</div>
            </div>
            <div>
              <div className="text-gray-500">Quantity</div>
              <div>{subOrderData.subOrder.products[0]?.quantity}</div>
            </div>
            <div>
              <div className="text-gray-500">Price Per Wp</div>
              <div>{subOrderData.subOrder.products[0]?.pricePerWp}</div>
            </div>
            <div>
              <div className="text-gray-500">Ship To</div>
              <div className="text-red-500">{subOrderData.subOrder.products[0]?.shipTo}</div>
            </div>
            <div>
              <div className="text-gray-500">Total Value</div>
              <div>₹{subOrderData.subOrder.products[0]?.totalValue}</div>
            </div>
            <div></div>
          </div>
        )}
          {/* Existing Product Display */}
          {!showLineItemInputs && (
            <div className="grid grid-cols-2 md:grid-cols-7 gap-6 text-sm mb-4 p-3 border rounded-md bg-white">
              <div>
                <div className="text-gray-500">Material Code</div>
                <div className="text-blue-600 underline cursor-pointer" onClick={() => navigateToBom(subOrderData.subOrder.products[0]?.code)}>
                  {subOrderData.subOrder.products[0]?.code}
                </div>
              </div>
              <div>
                <div className="text-gray-500">Material Description</div>
                <div>{subOrderData.subOrder.products[0]?.name}</div>
              </div>
              <div>
                <div className="text-gray-500">Watt Peak</div>
                <div>{subOrderData.subOrder.products[0]?.wattPeak}</div>
              </div>
              <div>
                <div className="text-gray-500">Quantity</div>
                <div>{subOrderData.subOrder.products[0]?.quantity}</div>
              </div>
              <div>
                <div className="text-gray-500">Price Per Wp</div>
                <div>{subOrderData.subOrder.products[0]?.pricePerWp}</div>
              </div>
              <div>
                <div className="text-gray-500">Total Value</div>
                <div>₹{subOrderData.subOrder.products[0]?.totalValue}</div>
              </div>
              <div></div>
            </div>
          )}

        {/* Approval Items Editing */}
        {approvalsLoading ? (
          <div className="text-sm text-gray-500 mt-4">Loading approvals...</div>
        ) : (
          approvals
            .filter((a) => a.requestType === "LINE_ITEM_EDIT" && a.orderSplitId === splitId)
            .map((approval, approvalIndex) => (
              <div key={approvalIndex}>
                {approval.details.changedProducts?.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-8 gap-6 text-sm mb-4 p-3 border rounded-md bg-white">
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
                          {editingApprovalItem?.approvalIndex === approvalIndex &&
                            editingApprovalItem?.productIndex === productIndex ? (
                            <input
                              type="number"
                              value={editedApprovalData[`${approvalIndex}-${productIndex}`]?.quantity ?? p.newQuantity}
                              onChange={(e) => handleApprovalItemChange(approvalIndex, productIndex, 'quantity', Number(e.target.value))}
                              className="border rounded p-1 w-full"
                            />
                          ) : (
                            <div>{p.newQuantity}</div>
                          )}
                        </div>
                        <div>
                          <div className="text-gray-500">Price Per Wp</div>
                          {editingApprovalItem?.approvalIndex === approvalIndex &&
                            editingApprovalItem?.productIndex === productIndex ? (
                            <input
                              type="number"
                              value={editedApprovalData[`${approvalIndex}-${productIndex}`]?.pricePerWp ?? p.pricePerWp}
                              onChange={(e) => handleApprovalItemChange(approvalIndex, productIndex, 'pricePerWp', Number(e.target.value))}
                              className="border rounded p-1 w-full"
                            />
                          ) : (
                            <div>{p.pricePerWp}</div>
                          )}
                          {approval.status === "Approved" && (
                            <button
                              onClick={() => handleEditApprovalItem(approvalIndex, productIndex)}
                              className="mt-2 px-2 py-1 text-xs border rounded text-blue-600 hover:bg-blue-50"
                            >
                              Edit
                            </button>
                          )}
                        </div>
                        <div>
                          <div className="text-gray-500">Ship To</div>
                          {editingApprovalItem?.approvalIndex === approvalIndex &&
                            editingApprovalItem?.productIndex === productIndex ? (
                            <input
                              type="text"
                              value={editedApprovalData[`${approvalIndex}-${productIndex}`]?.shipTo ?? p.shipTo}
                              onChange={(e) => handleApprovalItemChange(approvalIndex, productIndex, 'shipTo', e.target.value)}
                              className="border rounded p-1 w-full"
                            />
                          ) : (
                            <div className="text-red-500">{p.shipTo}</div>
                          )}
                        </div>
                        <div>
                          <div className="text-gray-500">Total Value</div>
                          <div>₹{(editedApprovalData[`${approvalIndex}-${productIndex}`]?.totalValue ?? p.total).toLocaleString("en-IN")}</div>
                        </div>
                        <div>
                          {editingApprovalItem?.approvalIndex === approvalIndex &&
                            editingApprovalItem?.productIndex === productIndex ? (
                            <div className="space-y-2">
                              <div className="text-gray-500 text-xs">Reason for change</div>
                              <input
                                type="text"
                                value={approvalReasons[`${approvalIndex}-${productIndex}`] || ""}
                                onChange={(e) => handleApprovalReasonChange(approvalIndex, productIndex, e.target.value)}
                                className="border rounded p-1 w-full"
                                placeholder="Enter reason"
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleSaveApprovalItem(approvalIndex, productIndex, p)}
                                  className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => handleCancelApprovalItem(approvalIndex, productIndex)}
                                  className="px-2 py-1 text-xs border rounded text-gray-600 hover:bg-gray-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              {p.reason && (
                                <>
                                  <div className="text-gray-500 text-xs">Reason</div>
                                  <div>{p.reason}</div>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center">
                          <span
                            className={`text-sm font-medium px-3 py-1 rounded-full ${approval.status === "Pending"
                              ? "text-[#1D4AB8] bg-[#D4E4FE]"
                              : approval.status === "Approved"
                                ? "text-[#060505] bg-[#E3F3E6]"
                                : "text-red-700 bg-red-100"
                              }`}
                          >
                            {approval.status}
                          </span>
                        </div>
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
            ))
        )}
          {/* Approval Price Editing */}
         {approvalsLoading ? (
    <div className="text-sm text-gray-500 mt-4">Loading approvals...</div>
  ) : (
    approvals
      .filter((a) => a.requestType === "LINE ITEM" && a.orderSplitId === splitId)
      .map((approval, approvalIndex) => (
        <div key={approvalIndex}>
          {approval.details.changedProducts?.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-8 gap-6 text-sm mb-4 p-3 border rounded-md bg-white">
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
                    <div>{p.newQuantity}</div>
                  </div>
                 <div>
    <div className="text-gray-500">Price Per Wp</div>
    {editingApprovalPrice?.approvalIndex === approvalIndex &&
    editingApprovalPrice?.productIndex === productIndex ? (
      <input
        type="number"
        value={
          editedApprovalPrices[`${approvalIndex}-${productIndex}`] !== undefined
            ? editedApprovalPrices[`${approvalIndex}-${productIndex}`]
            : p.pricePerWp
        }
        onChange={(e) =>
          handleApprovalPriceChange(approvalIndex, productIndex, Number(e.target.value))
        }
        className="border rounded p-1 w-full"
      />
    ) : (
      <div>{p.pricePerWp}</div>
    )}

    {/* ✅ Show button only if status is Approved */}
    {approval.status === "Approved" && (
      <button
        onClick={() => handleEditApprovalPrice(approvalIndex, productIndex,p)}
        className="mt-2 px-2 py-1 text-xs border rounded text-blue-600 hover:bg-blue-50"
      >
        Edit Price
      </button>
    )}
  </div>

                  <div>
                    <div className="text-gray-500">Total Value</div>
                    <div>₹{p.total}</div>
                  </div>
                  <div>
                    {editingApprovalPrice?.approvalIndex === approvalIndex &&
                    editingApprovalPrice?.productIndex === productIndex ? (
                      <div className="space-y-2">
                        <div className="text-gray-500 text-xs">Reason for change</div>
                        <input
                          type="text"
                          value={approvalReasons[`${approvalIndex}-${productIndex}`] || ""}
                          onChange={(e) =>
                            handleApprovalReasonChange(approvalIndex, productIndex, e.target.value)
                          }
                          className="border rounded p-1 w-full"
                          placeholder="Enter reason"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleSaveApprovalPrice(approvalIndex, productIndex,p)}
                            className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => handleCancelApprovalPrice(approvalIndex, productIndex)}
                            className="px-2 py-1 text-xs border rounded text-gray-600 hover:bg-gray-50"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        {p.reason && (
                          <>
                            <div className="text-gray-500 text-xs">Reason</div>
                            <div>{p.reason}</div>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* ✅ Status Badge */}
                  <div className="flex items-center">
                    <span
                      className={`text-sm font-medium px-3 py-1 rounded-full ${
                        approval.status === "Pending"
                          ? "text-[#1D4AB8] bg-[#D4E4FE]"
                          : approval.status === "Approved"
                          ? "text-[#060505] bg-[#E3F3E6]"
                          : "text-red-700 bg-red-100"
                      }`}
                    >
                      {approval.status}
                    </span>
                  </div>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      ))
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
              <button onClick={handleDeliverySave} className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700">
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
          <div>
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
          </div>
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
              <div className="text-red-500">{subOrderData.delivery.shipTo}</div>
            )}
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
            <div>{subOrderData.payment.term}</div>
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
          <div className="flex justify-between py-1">
            <span className="font-medium text-gray-600">Credit</span>
            <span className="font-bold text-green-600 text-lg">
              {ledgerAmount || ''}
            </span>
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
      
     <div className="flex justify-between py-1">
  <span className="font-medium text-gray-600">Credit</span>
  <span className="font-bold text-green-600 text-lg">
    {ledgerAmount !== undefined && ledgerAmount !== null ? (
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
  </span>
</div>


          </div>

          <div className="mt-4 border-t pt-4 text-sm">
            <div className="flex justify-between py-1">
              <span className="font-medium text-gray-600">Total order amount</span>
              <span className="font-bold text-gray-900 text-lg">
                ₹{subOrderData.payment.totalAmount.toLocaleString("en-IN")}
              </span>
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
                          ₹{editExtractedData?.pendingAmount || "—"}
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
        {/* Activity Feed */}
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

        {/* Comment Input */}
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

      <div className="flex flex-row justify-end items-start p-4 mr-0 gap-6">
        <ShipmentDropdown selected={selected} setSelected={setSelected}></ShipmentDropdown>
        <button
          onClick={handleCreateDispatchOrder}
          className="px-4 py-2 text-sm bg-[#0080F7] text-white rounded hover:bg-blue-700"
        >
          Create Dispatch Order
        </button>
        <div className="flex flex-col gap-2">
          <button
            onClick={handleSendAllApprovals}
            className="px-4 py-2 text-sm bg-[#0080F7] text-white rounded hover:bg-blue-700"
          >
            Send for Approval
          </button>
          <button
            onClick={handleExceptionApproval}
            className="px-4 py-2 text-sm bg-[#FFFFFF] text-[#3D404A] rounded hover:bg-blue-700 hover:text-white"
          >
            Send for Exception Approval
          </button>
        </div>
      </div>
    </div>
  );
}