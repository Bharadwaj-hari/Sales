import { useState, useEffect, useRef } from "react";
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
import Activity from "../../src/assets/Activity.png"
import Comment from "../../src/assets/Comment.png"
import Upload from '../assets/icons/UploadIcon.png'
import { useProformaInvoiceStore } from "../store/performaInvoice.store";
import Redirect from '../assets/Redirect.png';
import MultiLineSelect from '../components/common/Accordion/MultilineSelect/MultiLineSelect';
import Dropdown from "../components/common/Accordion/MultilineSelect/Dropdown";
import { usePDIStore } from '../store/pdi.store';
import { MDCCUpload } from "./MDCCUpload";



interface Product {
  code: string;
  name: string;
  wattPeak: string;
  quantity: number;
  oldQuantity?: number;
  pricePerWp: number;
  originalWp: number;
  oldPricePerWp?: number;
  totalValue: number;
  reason?: string;
  isNew?: boolean;
  isRemoved?: boolean;
  salesOrderItem?: string;
  isEditingPrice?: boolean;
  canEditPrice?: boolean;
  CRDD?: string;
  materialDescription: string;
  editingPrice?: number | "";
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
    crdd?: string;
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

// NEW: Interface for latest approved values
interface LatestApprovedValues {
  quantity: number;
  pricePerWp: number;
  totalValue: number;
  reason?: string;
  approvalDate: string;
  approvalType: string;
}

interface DispatchOrderLineItem {
  code: string;
  name: string;
  wattPeak: string;
  quantity: number;
  pricePerWp: number;
  totalValue: number;
  salesOrderItem?: string;
  materialDescription: string;
  isSelected: boolean;
  editableQuantity: number;
  originalQuantity: number;
}

interface DispatchOrderPopupState {
  isOpen: boolean;
  lineItems: DispatchOrderLineItem[];
  selectedItems: DispatchOrderLineItem[];
}

// UPDATED: Function to get latest approved values for a product - strict salesOrderItem matching
const getLatestApprovedValues = (
  productCode: string,
  salesOrderItem: string,
  approvals: Approval[],
  currentSoNumber: string
): LatestApprovedValues | null => {
  if (!approvals || !productCode || !currentSoNumber) return null;

  // Filter relevant approvals with STRICT salesOrderItem matching
  const relevantApprovals = approvals.filter(approval =>
    (approval.requestType === "LINE ITEM" ||
      approval.requestType === "PRICE CHANGE" ||
      approval.requestType === "LINE ITEM UPDATE") &&
    approval.status === "Approved" &&
    approval.details?.soNumber === currentSoNumber &&
    approval.details?.changedProducts?.some((product: any) => {
      // Strict matching - material code AND salesOrderItem must match exactly
      const materialMatch = product.materialCode === productCode;
      const salesOrderItemMatch = product.salesOrderItem === salesOrderItem;

      return materialMatch && salesOrderItemMatch;
    })
  );

  if (relevantApprovals.length === 0) return null;

  // Sort approvals by creation date (newest first)
  const sortedApprovals = relevantApprovals.sort((a, b) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  // Get the latest approval
  const latestApproval = sortedApprovals[0];

  // Find the product in the changedProducts array with exact matching
  const approvedProduct = latestApproval.details.changedProducts.find((product: any) =>
    product.materialCode === productCode && product.salesOrderItem === salesOrderItem
  );

  if (!approvedProduct) return null;

  return {
    quantity: approvedProduct.newQuantity || approvedProduct.quantity,
    pricePerWp: approvedProduct.pricePerWp,
    totalValue: approvedProduct.total || ((approvedProduct.newQuantity || approvedProduct.quantity) * approvedProduct.pricePerWp),
    reason: approvedProduct.reason,
    approvalDate: latestApproval.createdAt,
    approvalType: latestApproval.requestType
  };
};

// UPDATED: Function to check if product has pending approvals - now checks SO number
// UPDATED: Function to check if product has pending approvals - handles missing salesOrderItem
const hasPendingApprovalsForProduct = (
  productCode: string,
  salesOrderItem: string,
  approvals: Approval[],
  currentSoNumber: string
): boolean => {
  if (!approvals || !productCode || !currentSoNumber) return false;

  return approvals.some(approval =>
    (approval.requestType === "LINE ITEM" ||
      approval.requestType === "PRICE CHANGE" ||
      approval.requestType === "LINE ITEM UPDATE") &&
    approval.status === "Pending" &&
    approval.details?.soNumber === currentSoNumber &&
    approval.details?.changedProducts?.some((product: any) => {
      const materialMatch = product.materialCode === productCode;
      const salesOrderItemMatch =
        !salesOrderItem ||
        salesOrderItem === "000010" ||
        !product.salesOrderItem ||
        product.salesOrderItem === salesOrderItem ||
        product.salesOrderItem === "000010";

      return materialMatch && salesOrderItemMatch;
    })
  );
};
// NEW: Function to check if product has pending approvals

const DispatchOrderPopup = ({
  dispatchOrderPopup,
  setDispatchOrderPopup,
  subOrderData,
  selected,
  setSelected,
  isCreating,
  setIsCreating,
  setCurrentStep,
  setDispatchOrderCreated,
  addActivityComment,
  createDo,
  getProductDisplayValues,
  approvalGroups,
  editedApprovalQuantities,
  splitId,
  fetchDispatchOrders,
  dispatchOrders // Add this prop to get dispatch orders data
}: {
  dispatchOrderPopup: DispatchOrderPopupState;
  setDispatchOrderPopup: React.Dispatch<React.SetStateAction<DispatchOrderPopupState>>;
  subOrderData: SubOrderData | null;
  selected: string;
  setSelected: React.Dispatch<React.SetStateAction<string>>;
  isCreating: boolean;
  setIsCreating: React.Dispatch<React.SetStateAction<boolean>>;
  setCurrentStep: React.Dispatch<React.SetStateAction<number>>;
  setDispatchOrderCreated: React.Dispatch<React.SetStateAction<boolean>>;
  addActivityComment: (activityName: string, comment: string) => Promise<void>;
  createDo: (soNumber: string, shipmentRoute: string, dispatchPayload?: any) => Promise<any>;
  getProductDisplayValues: (product: Product) => any;
  approvalGroups: any[];
  editedApprovalQuantities: { [key: string]: number };
  splitId: string;
  fetchDispatchOrders: (splitId: string) => Promise<void>;
  dispatchOrders: any[]; // Add this prop
}) => {
  const [selectedItems, setSelectedItems] = useState<DispatchOrderLineItem[]>([]);
  const [quantities, setQuantities] = useState<{ [key: string]: number }>({});

  // Function to calculate available quantity for each line item
  const calculateAvailableQuantity = (materialCode: string, salesOrderItem: string, originalQuantity: number): number => {
    if (!dispatchOrders || dispatchOrders.length === 0) {
      return originalQuantity;
    }

    let totalDispatched = 0;

    // Iterate through all dispatch orders
    dispatchOrders.forEach(order => {
      // Check each detail in the dispatch order
      order.details?.forEach((detail: any) => {
        if (detail.lineItems) {
          detail.lineItems.forEach((lineItem: any) => {
            // Match by materialCode AND salesOrderItem
            if (lineItem.materialCode === materialCode && lineItem.salesOrderItem === salesOrderItem) {
              totalDispatched += lineItem.quantity;
            }
          });
        }
      });
    });

    const available = originalQuantity - totalDispatched;
    return Math.max(0, available); // Ensure non-negative
  };

  // Initialize when popup opens - UPDATED: Include available quantity calculation
  useEffect(() => {
    if (dispatchOrderPopup.isOpen && subOrderData) {
      const initialLineItems: DispatchOrderLineItem[] = [];
      const processedProducts = new Set<string>();

      // Add main products
      if (subOrderData.subOrder.products) {
        subOrderData.subOrder.products.forEach(product => {
          const displayValues = getProductDisplayValues(product);
          const uniqueKey = `${product.code}-${product.salesOrderItem || '000010'}`;

          // Only add if not already processed
          if (!processedProducts.has(uniqueKey)) {
            const availableQuantity = calculateAvailableQuantity(
              product.code,
              product.salesOrderItem || '000010',
              displayValues.quantity
            );

            initialLineItems.push({
              code: product.code,
              name: product.name,
              wattPeak: product.wattPeak,
              quantity: availableQuantity, // Use available quantity instead of total quantity
              pricePerWp: displayValues.pricePerWp,
              totalValue: displayValues.totalValue,
              salesOrderItem: product.salesOrderItem,
              materialDescription: product.materialDescription,
              isSelected: false,
              editableQuantity: availableQuantity, // Use available quantity for editing
              originalQuantity: displayValues.quantity // Keep original for reference
            });
            processedProducts.add(uniqueKey);
          }
        });
      }

      // Add approval section products - only if they don't duplicate main products
      approvalGroups.forEach((group, groupIndex) => {
        group.products.forEach((product, productIndex) => {
          const key = `${groupIndex}-${productIndex}`;
          const editedQuantity = editedApprovalQuantities[key];
          const displayQuantity = editedQuantity !== undefined ? editedQuantity : product.newQuantity;
          const uniqueKey = `${product.materialCode}-${product.salesOrderItem || '000010'}`;

          // Only add if this product doesn't exist in main products
          if (!processedProducts.has(uniqueKey)) {
            const availableQuantity = calculateAvailableQuantity(
              product.materialCode,
              product.salesOrderItem || '000010',
              displayQuantity
            );

            initialLineItems.push({
              code: product.materialCode,
              name: product.materialDescription,
              wattPeak: product.wattPeak,
              quantity: availableQuantity, // Use available quantity
              pricePerWp: product.pricePerWp,
              totalValue: product.total,
              salesOrderItem: product.salesOrderItem,
              materialDescription: product.materialDescription,
              isSelected: false,
              editableQuantity: availableQuantity, // Use available quantity for editing
              originalQuantity: product.oldQuantity || product.newQuantity // Keep original for reference
            });
            processedProducts.add(uniqueKey);
          }
        });
      });

      setDispatchOrderPopup(prev => ({
        ...prev,
        lineItems: initialLineItems
      }));
    }
  }, [dispatchOrderPopup.isOpen, subOrderData, dispatchOrders]); // Add dispatchOrders to dependency

  // Rest of the component remains the same...
  const handleCheckboxChange = (item: DispatchOrderLineItem, index: number) => {
    const updatedLineItems = [...dispatchOrderPopup.lineItems];
    updatedLineItems[index].isSelected = !updatedLineItems[index].isSelected;

    setDispatchOrderPopup(prev => ({
      ...prev,
      lineItems: updatedLineItems
    }));

    if (updatedLineItems[index].isSelected) {
      setSelectedItems(prev => [...prev, item]);
      // Initialize quantity with current available value
      setQuantities(prev => ({
        ...prev,
        [item.code + (item.salesOrderItem || '')]: item.editableQuantity
      }));
    } else {
      setSelectedItems(prev => prev.filter(selected =>
        !(selected.code === item.code && selected.salesOrderItem === item.salesOrderItem)
      ));
      setQuantities(prev => {
        const newQuantities = { ...prev };
        delete newQuantities[item.code + (item.salesOrderItem || '')];
        return newQuantities;
      });
    }
  };

  const handleQuantityChange = (item: DispatchOrderLineItem, newQuantity: number) => {
    // Validate that quantity doesn't exceed available quantity
    if (newQuantity > item.quantity) {
      toast.error(`Cannot dispatch more than available quantity (${item.quantity})`);
      return;
    }

    if (newQuantity < 0) {
      toast.error("Quantity cannot be negative");
      return;
    }

    const key = item.code + (item.salesOrderItem || '');
    setQuantities(prev => ({
      ...prev,
      [key]: newQuantity
    }));

    // Update the line items as well
    const updatedLineItems = dispatchOrderPopup.lineItems.map(lineItem => {
      if (lineItem.code === item.code && lineItem.salesOrderItem === item.salesOrderItem) {
        return {
          ...lineItem,
          editableQuantity: newQuantity
        };
      }
      return lineItem;
    });

    setDispatchOrderPopup(prev => ({
      ...prev,
      lineItems: updatedLineItems
    }));
  };

  const calculateTotalQuantity = () => {
    return selectedItems.reduce((total, item) => {
      const key = item.code + (item.salesOrderItem || '');
      return total + (quantities[key] || item.editableQuantity);
    }, 0);
  };

  // Add debug function to see calculated quantities
  const debugAvailableQuantities = () => {
    console.log("=== AVAILABLE QUANTITIES DEBUG ===");
    dispatchOrderPopup.lineItems.forEach(item => {
      const available = calculateAvailableQuantity(
        item.code,
        item.salesOrderItem || '000010',
        item.originalQuantity
      );
      console.log(`${item.code} (${item.salesOrderItem}): Original=${item.originalQuantity}, Available=${available}`);
    });
    console.log("=== END DEBUG ===");
  };

  // Call debug function when popup opens
  useEffect(() => {
    if (dispatchOrderPopup.isOpen) {
      debugAvailableQuantities();
    }
  }, [dispatchOrderPopup.isOpen]);

  // Rest of the component (handleCreateDispatch, handleCancel, etc.) remains the same...
  const handleCreateDispatch = async () => {
    if (selectedItems.length === 0) {
      toast.error("Please select at least one line item");
      return;
    }

    if (!selected) {
      toast.error("Please select a shipment route");
      return;
    }

    const totalDispatchQuantity = calculateTotalQuantity();
    if (totalDispatchQuantity <= 0) {
      toast.error("Total dispatch quantity must be greater than 0");
      return;
    }

    try {
      setIsCreating(true);

      // Create payload for multiple dispatch orders
      const dispatchPayload = {
        soNumber: subOrderData?.subOrder.id,
        shipmentRoute: selected,
        lineItems: selectedItems.map(item => ({
          materialCode: item.code,
          salesOrderItem: item.salesOrderItem || "000010",
          quantity: quantities[item.code + (item.salesOrderItem || '')] || item.editableQuantity,
          originalQuantity: item.originalQuantity
        })),
        totalQuantity: totalDispatchQuantity
      };

      console.log("Creating dispatch order with payload:", dispatchPayload);

      // Call your backend service
      const response = await createDo(subOrderData?.subOrder.id || '', selected, dispatchPayload);
      console.log('dispatch response', response);

      // Extract the dispatch number from the response
      const dispatchNumber = response?.data?.dispatchNumber;

      // Create activity comment with DO number
      const activityComment = dispatchNumber
        ? `Dispatch Order ${dispatchNumber} created for sub-order ${subOrderData?.subOrder.id} with shipment ${selected}. Total quantity: ${totalDispatchQuantity}`
        : `Dispatch order created for sub-order ${subOrderData?.subOrder.id} with shipment ${selected}. Total quantity: ${totalDispatchQuantity}`;

      await addActivityComment("Dispatch Order Created", activityComment);

      setCurrentStep(4);
      setDispatchOrderCreated(true);


      // ✅ CRITICAL: Refresh dispatch orders after creation
      if (splitId) {
        await fetchDispatchOrders(splitId);
      }

      // Close popup
      setDispatchOrderPopup({
        isOpen: false,
        lineItems: [],
        selectedItems: []
      });

      // Clear selected items and quantities
      setSelectedItems([]);
      setQuantities({});

      // Show success message with DO number
      if (dispatchNumber) {
        toast.success(`Dispatch order ${dispatchNumber} created successfully for ${selectedItems.length} line items!`);
      } else {
        toast.success(`Dispatch order created successfully for ${selectedItems.length} line items!`);
      }

    } catch (error) {
      console.error("Error creating dispatch order:", error);
      toast.error("Failed to create dispatch order");
    } finally {
      setIsCreating(false);
    }
  };

  const handleCancel = () => {
    setDispatchOrderPopup({
      isOpen: false,
      lineItems: [],
      selectedItems: []
    });
    setSelectedItems([]);
    setQuantities({});
  };

  if (!dispatchOrderPopup.isOpen) return null;

  return (
    <>
      {/* Overlay Background */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0, 0, 0, 0.3)",
          transition: "opacity 0.3s ease",
          zIndex: 40,
        }}
      />

      {/* Popup Content */}
      <div className="fixed inset-0 z-50 flex justify-end">
        <div
          className="bg-white rounded-l-lg p-6 w-11/12 max-w-4xl h-full overflow-y-auto transform transition-transform duration-300 ease-in-out"
          style={{
            boxShadow: "-4px 0 16px rgba(0, 0, 0, 0.1)"
          }}
        >
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Create Dispatch Order</h2>
            <button
              onClick={handleCancel}
              className="text-gray-500 hover:text-gray-700 text-2xl font-light"
            >
              ×
            </button>
          </div>

          <p className="text-sm text-gray-600 mb-4">
            Select line items and specify quantities for dispatch order creation
          </p>

          {/* Shipment Route Dropdown */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Shipment Route *
            </label>
            <ShipmentDropdown selected={selected} setSelected={setSelected} />
            {!selected && (
              <p className="text-red-500 text-sm mt-1">Please select a shipment route</p>
            )}
          </div>

          {/* Line Items Table */}
          <div className="mb-6">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300 min-w-[800px]">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border border-gray-300 px-4 py-2 text-left">Select</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">Material Code</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">Description</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">Watt Peak</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">Available Qty</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">Dispatch Qty</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">Price/Wp</th>
                  </tr>
                </thead>
                <tbody>
                  {dispatchOrderPopup.lineItems.map((item, index) => (
                    <tr key={`${item.code}-${item.salesOrderItem}-${index}`} className="hover:bg-gray-50">
                      <td className="border border-gray-300 px-4 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={item.isSelected}
                          onChange={() => handleCheckboxChange(item, index)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          disabled={item.quantity === 0} // Disable if no quantity available
                        />
                      </td>
                      <td className="border border-gray-300 px-4 py-2">{item.code}</td>
                      <td className="border border-gray-300 px-4 py-2">{item.materialDescription}</td>
                      <td className="border border-gray-300 px-4 py-2">{item.wattPeak}</td>
                      <td className="border border-gray-300 px-4 py-2">
                        <span className={item.quantity === 0 ? "text-red-500 font-medium" : ""}>
                          {item.quantity}
                          {item.quantity === 0 && " (Out of stock)"}
                        </span>
                      </td>
                      <td className="border border-gray-300 px-4 py-2">
                        {item.isSelected ? (
                          <input
                            type="number"
                            min="0"
                            max={item.quantity}
                            value={quantities[item.code + (item.salesOrderItem || '')] || item.editableQuantity}
                            onChange={(e) => handleQuantityChange(item, Number(e.target.value))}
                            className="w-20 border border-gray-300 rounded px-2 py-1 text-sm"
                            disabled={item.quantity === 0}
                          />
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="border border-gray-300 px-4 py-2">₹{item.pricePerWp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={handleCancel}
              className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateDispatch}
              disabled={selectedItems.length === 0 || !selected || isCreating}
              className={`px-4 py-2 rounded text-white ${selectedItems.length === 0 || !selected || isCreating
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700"
                }`}
            >
              {isCreating ? "Creating..." : "Create Dispatch Order"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default function SubOrderFullDetails() {

  // In your SubOrderFullDetails component, update the useProformaInvoiceStore usage
  const { invoices, fetchInvoicesBySplitOrder, loading: invoicesLoading, error: invoicesError } = useProformaInvoiceStore();
  const [isPriceEditMode, setIsPriceEditMode] = useState(false);
  const { uploadFile, uploading, extractedData, updateExtractedData } = useDocumentStore();
  const { requestPDI, getPDIStatus, pdiStatus, requesting, canRequest, checkCanRequest } = usePDIStore();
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
  const [isSendingApprovals, setIsSendingApprovals] = useState(false);
  const [deliveryValidationErrors, setDeliveryValidationErrors] = useState<{
    incoterm?: string;
    shipFrom?: string;
    shipTo?: string;
  }>({});
  // Add these states near your other state declarations
  const [materialDropdownOpen, setMaterialDropdownOpen] = useState<number | null>(null);
  const [materialSearch, setMaterialSearch] = useState<string>("");
  const [filteredMaterials, setFilteredMaterials] = useState<any[]>([]);
  const [deliveryChanges, setDeliveryChanges] = useState<{
    incoterm?: string;
    shipFrom?: string;
    shipTo?: string;
  }>({});
  const [masterOrderTotalvalue, setMasterOrderTotalvalue] = useState('');
  const [isSendingException, setIsSendingException] = useState(false);
  const { createInvoice } = useProformaInvoiceStore();
  const [showProformaPopup, setShowProformaPopup] = useState(false);
  const [customerPO, setCustomerPO] = useState('');
  const [poDate, setPoDate] = useState('');
  const [hasExistingProformaInvoice, setHasExistingProformaInvoice] = useState(false);
  const [existingPOData, setExistingPOData] = useState<{ customerPO: string; poDate: string } | null>(null);

  const [dispatchOrderPopup, setDispatchOrderPopup] = useState<DispatchOrderPopupState>({
    isOpen: false,
    lineItems: [],
    selectedItems: []
  });

  const dispatchOrders = useSalesStore((state) => state.dispatchOrders);
  const loadingDispatchOrders = useSalesStore((state) => state.loadingDispatchOrders);
  const fetchDispatchOrders = useSalesStore((state) => state.fetchDispatchOrders);
  const [showMDCCUpload, setShowMDCCUpload] = useState(false);
  const [selectedCustomerEmail, setSelectedCustomerEmail] = useState('');


  const INCOTERMS_OPTIONS = [
    { value: 'EXW', label: 'EXW - Ex Works' },
    { value: 'FOB', label: 'FOB - Free On Board' },
    { value: 'CIF', label: 'CIF - Cost, Insurance & Freight' },
    { value: 'DDP', label: 'DDP - Delivered Duty Paid' },
    { value: 'DAP', label: 'DAP - Delivered At Place' },
    { value: 'DAT', label: 'DAT - Delivered At Terminal' },
    { value: 'CPT', label: 'CPT - Carriage Paid To' },
    { value: 'CIP', label: 'CIP - Carriage and Insurance Paid To' },
    { value: 'FCA', label: 'FCA - Free Carrier' },
    { value: 'FAS', label: 'FAS - Free Alongside Ship' },
    { value: 'CFR', label: 'CFR - Cost and Freight' }
  ];

  const SHIP_FROM_OPTIONS = [
    { value: '1001', label: '1001 - Falta Manufacturing Unit' },
    { value: '1015', label: '1015 - TamilNadu Manufacturing Unit' },
    { value: '1017', label: '1017 - TamilNadu Manufacturing Unit' },
    { value: '1025', label: '1025 - FALTA ODM 6 UNIT' },
    { value: '1026', label: '1026 - CHENNAI ODM 7 UNIT' },
    { value: '1027', label: '1027 - FALTA ODM 8 UNIT' }
  ];
  const [shipToOptions, setShipToOptions] = useState<any[]>([]);
  const [loadingShipTo, setLoadingShipTo] = useState(false);
  const [currentSubOrder, setCurrentSubOrder] = useState<any>(null);
  const [accountInfo, setAccountInfo] = useState<any>(null);
  const [loadingAccountInfo, setLoadingAccountInfo] = useState(false);

  const [isDeliveryModified, setIsDeliveryModified] = useState(false);

  // NEW: State to track latest approved values for display
  const [latestApprovedValuesMap, setLatestApprovedValuesMap] = useState<Map<string, LatestApprovedValues>>(new Map());

  const navigate = useNavigate();
  const navigateToBom = (material_id: string) => {
    navigate('/bom/' + material_id);
  };

  // Fetch proforma invoices when splitId is available
  useEffect(() => {
    const fetchProformaInvoices = async () => {
      console.log('Fetching invoices for splitId:', splitId);
      if (splitId) {
        try {
          await fetchInvoicesBySplitOrder(splitId);
          console.log('Invoices fetched successfully');
        } catch (error) {
          console.error('Error fetching invoices:', error);
        }
      }
    };

    fetchProformaInvoices();
  }, [splitId, fetchInvoicesBySplitOrder]);

  // Debug effect to log invoices
  useEffect(() => {
    console.log('Current invoices in SubOrderFullDetails:', invoices);
    if (invoices && invoices.length > 0) {
      setHasExistingProformaInvoice(true);
      // Get PO data from the first version
      const firstVersion = invoices.reduce((earliest, current) =>
        current.version < earliest.version ? current : earliest
      );

      if (firstVersion.invoiceData?.billingDetails) {
        setExistingPOData({
          customerPO: firstVersion.invoiceData.billingDetails.customerPO,
          poDate: firstVersion.invoiceData.billingDetails.poDate
        });
      }
    } else {
      setHasExistingProformaInvoice(false);
      setExistingPOData(null);
    }
  }, [invoices]);

  const refreshDispatchOrders = async () => {
    if (splitId) {
      try {
        await fetchDispatchOrders(splitId);
        console.log("Dispatch orders refreshed successfully");
      } catch (error) {
        console.error("Error refreshing dispatch orders:", error);
      }
    }
  };


  useEffect(() => {
    if (splitId) {
      getPDIStatus(splitId);
      checkCanRequest(splitId);
    }
  }, [splitId]);

  const showPDIButton = currentSubOrder?.PDIRequested === false && hasApprovedPayment && canRequest;
  const showMDCCButton = currentSubOrder?.PDIRequested === true;

  const handleRequestPDI = async () => {
    if (!splitId || !user?.id) return;

    try {
      await requestPDI(splitId, user.id);
      // Refresh the PDI status after requesting
      await getPDIStatus(splitId);
      await checkCanRequest(splitId);
      toast.success("PDI requested successfully!");
    } catch (error) {
      console.error("Failed to request PDI:", error);
      toast.error("Failed to request PDI");
    }
  };

  // Proforma Invoice Popup Component - UPDATED: Fixed input focus issue
  const ProformaInvoicePopup = ({
    isOpen,
    onClose,
    onGenerate,
    customerPO,
    setCustomerPO,
    poDate,
    setPoDate,
    isFirstVersion,
    existingPOData
  }: {
    isOpen: boolean;
    onClose: () => void;
    onGenerate: () => void;
    customerPO: string;
    setCustomerPO: (value: string) => void;
    poDate: string;
    setPoDate: (value: string) => void;
    isFirstVersion: boolean;
    existingPOData: { customerPO: string; poDate: string } | null;
  }) => {
    const popupRef = useRef<HTMLDivElement>(null);

    // Handle click outside to close
    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
          onClose();
        }
      };

      if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside);
      }

      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, [isOpen, onClose]);

    // Focus management
    useEffect(() => {
      if (isOpen && popupRef.current) {
        // Focus on first input when popup opens
        const firstInput = popupRef.current.querySelector('input');
        if (firstInput) {
          setTimeout(() => firstInput.focus(), 100);
        }
      }
    }, [isOpen]);

    const handleGenerate = () => {
      onGenerate();
    };

    const handleInputChange = (setter: (value: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setter(e.target.value);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      // Prevent event propagation for input keys
      if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Delete') {
        e.stopPropagation();
      }
    };

    if (!isOpen) return null;

    return (
      <>
        {/* Overlay Background */}
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.3)",
            transition: "opacity 0.3s ease",
            zIndex: 50,
          }}
          onClick={onClose}
        />

        {/* Popup Content */}
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            ref={popupRef}
            className="bg-white rounded-l-lg p-6 w-11/12 max-w-md h-full overflow-y-auto transform transition-transform duration-300 ease-in-out"
            style={{
              boxShadow: "-4px 0 16px rgba(0, 0, 0, 0.1)"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Generate Proforma Invoice</h2>
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-700 text-2xl font-light bg-transparent border-none cursor-pointer"
                type="button"
              >
                ×
              </button>
            </div>

            <p className="text-sm text-gray-600 mb-4">
              {isFirstVersion
                ? "Please enter Customer Purchase Order details"
                : "Generating new version of Proforma Invoice with existing PO details"}
            </p>

            {/* Conditionally show inputs only for first version */}
            {isFirstVersion ? (
              <>
                {/* Customer PO Input */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Customer PO Number *
                  </label>
                  <input
                    type="text"
                    value={customerPO}
                    onChange={handleInputChange(setCustomerPO)}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter Customer PO Number"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                    autoFocus
                  />
                </div>

                {/* PO Date Input */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    PO Date *
                  </label>
                  <input
                    type="date"
                    value={poDate}
                    onChange={handleInputChange(setPoDate)}
                    onKeyDown={handleKeyDown}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </>
            ) : (
              /* Show existing PO info for subsequent versions */
              <div className="mb-6 p-4 bg-blue-50 rounded-md">
                <h3 className="font-medium text-blue-800 mb-2">Using Existing PO Details</h3>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Customer PO:</span> {customerPO}
                  </div>
                  <div>
                    <span className="font-medium">PO Date:</span> {poDate}
                  </div>
                  <p className="text-blue-600 text-xs mt-2">
                    PO details are carried over from the first Proforma Invoice version.
                  </p>
                </div>
              </div>
            )}

            {/* Buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
                type="button"
              >
                Cancel
              </button>
              <button
                onClick={handleGenerate}
                disabled={isFirstVersion && (!customerPO.trim() || !poDate)}
                className={`px-4 py-2 rounded text-white transition-colors ${(isFirstVersion && (!customerPO.trim() || !poDate))
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700"
                  }`}
                type="button"
              >
                {isFirstVersion ? "Generate Proforma Invoice" : "Generate New Version"}
              </button>
            </div>
          </div>
        </div>
      </>
    );
  };

  useEffect(() => {
    const fetchAccountInformation = async () => {
      if (!selectedOrder?.opportunity?.opportunity_id) return;

      const isLocalEnv = process.env.NODE_ENV === 'development';

      if (isLocalEnv) {
        // Use dummy data for local development
        setAccountInfo({
          salesOffices: [{ value: 'AA2', label: 'AA2 - Local Office' }],
          salesGroups: [{ value: 'AA1', label: 'AA1 - Local Group' }],
          soldToParties: [],
          billToParties: [
            {
              value: subOrderData?.delivery.shipTo || '1003738',
              label: subOrderData?.delivery.shipTo || '1003738',
              fullAddress: currentSubOrder?.accountInfo?.shipToFullAddress || "Dummy Address for Local Development"
            }
          ],
          shipToParties: [
            {
              value: subOrderData?.delivery.shipTo || '1003738',
              label: subOrderData?.delivery.shipTo || '1003738',
              fullAddress: currentSubOrder?.accountInfo?.shipToFullAddress || "Dummy Address for Local Development",
              street: "New Dhan Mandi Road, Near Syndicate",
              city: "SREE GANGA NAGAR",
              country: "IN",
              postalCode: "335001",
              telephone: "000-000-0000",
              email: "dummy@example.com",
              salesGroup: "AA1",
              salesOffice: "AA2"
            }
          ],
          paymentTerms: [],
          salesPerson: selectedOrder?.opportunity?.opportunity_owner || ""
        });
        return;
      }

      try {
        setLoadingAccountInfo(true);
        // Fetch account information using opportunity ID (same as OrderDetails)
        const response = await getAccountInformation(selectedOrder.opportunity.opportunity_id);

        if (response?.data) {
          setAccountInfo(response.data);

          // Also update shipToOptions from the account info
          if (response.data.shipToParties) {
            const options = response.data.shipToParties.map((party: any) => ({
              value: party.value,
              label: party.label,
              fullAddress: party.fullAddress,
              street: party.street,
              city: party.city,
              country: party.country,
              postalCode: party.postalCode,
              telephone: party.telephone,
              email: party.email,
              salesGroup: party.salesGroup,
              salesOffice: party.salesOffice
            }));
            setShipToOptions(options);
          }
        }
      } catch (error) {
        console.error('Failed to fetch account information:', error);
        // Fallback to current values
        setShipToOptions([
          {
            value: subOrderData?.delivery.shipTo || '1003738',
            label: subOrderData?.delivery.shipTo || '1003738',
            fullAddress: currentSubOrder?.accountInfo?.shipToFullAddress || "Address not available"
          }
        ]);
      } finally {
        setLoadingAccountInfo(false);
      }
    };

    if (selectedOrder?.opportunity?.opportunity_id) {
      fetchAccountInformation();
    }
  }, [selectedOrder?.opportunity?.opportunity_id, subOrderData, currentSubOrder]);

  function transformOrder(master: any, sub: any, prices: any[] = []): SubOrderData {
    const materials = sub.materials || master.lineItems || [];
    console.log('master', master);
    console.log('materials', materials);

    const products = materials.map((material: any) => {
      const productCode = material?.materialCode;
      const matchedPrice = prices.find(p => p.material.toLowerCase() === productCode.toLowerCase());
      console.log('prices', matchedPrice);
      const productName = selectedOrder.lineItems[0].material_description;
      console.log('productName', productName);
      const wattPeak = selectedOrder.lineItems[0].wattPeak;
      const CRDD = master.requested_delivery_date;

      console.log('CRDD', CRDD);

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
        originalWp: pricePerWp,
        oldPricePerWp: pricePerWp,
        totalValue: totalValue,
        isRemoved: false,
        salesOrderItem: material?.salesOrderItem || "000010",
        CRDD: CRDD,
        materialDescription: material?.material_description || ""
      };
    });

    const totalValue = products.reduce((sum: number, product: Product) => sum + product.totalValue, 0);

    return {
      subOrder: {
        id: sub.soNumber || "N/A",
        customer: master.opportunity?.account?.account_name || "Shashank",
        orderDate: sub.orderDate,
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
        crdd: master.requested_delivery_date || ""
      },
      delivery: {
        incoterm: sub.incotermsClassification || "",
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


  // NEW: Function to update latest approved values map
  // UPDATED: Function to update latest approved values map
  const updateLatestApprovedValues = () => {
    if (!subOrderData || !approvals) return;

    const newMap = new Map<string, LatestApprovedValues>();

    subOrderData.subOrder.products.forEach(product => {
      const salesOrderItem = product.salesOrderItem || "000010";
      const key = `${product.code}-${salesOrderItem}`;
      const latestValues = getLatestApprovedValues(
        product.code,
        salesOrderItem,
        approvals,
        subOrderData.subOrder.id // Pass current SO number
      );

      if (latestValues) {
        newMap.set(key, latestValues);
      }
    });
    setMasterOrderTotalvalue(subOrderData.masterOrder.totalValue.toLocaleString("en-IN"));
    setLatestApprovedValuesMap(newMap);
  };

  useEffect(() => {
    const fetchShipToOptions = async () => {
      if (!subOrderData?.delivery?.shipTo) return;

      const isLocalEnv = process.env.NODE_ENV === 'development';

      if (isLocalEnv) {
        // Use dummy data for local development
        setShipToOptions([
          {
            value: subOrderData.delivery.shipTo,
            label: subOrderData.delivery.shipTo,
            fullAddress: currentSubOrder?.accountInfo?.shipToFullAddress || "Dummy Address for Local Development"
          }
        ]);
        return;
      }

      try {
        setLoadingShipTo(true);
        // Fetch account information for shipTo parties
        const accountInfo = await getAccountInformation(subOrderData.delivery.shipTo);

        if (accountInfo?.data) {
          const options = accountInfo.data.shipToParties?.map((party: any) => ({
            value: party.value,
            label: party.label,
            fullAddress: party.fullAddress,
            street: party.street,
            city: party.city,
            country: party.country,
            postalCode: party.postalCode,
            telephone: party.telephone,
            email: party.email,
            salesGroup: party.salesGroup,
            salesOffice: party.salesOffice
          })) || [];

          setShipToOptions(options);
        }
      } catch (error) {
        console.error('Failed to fetch shipTo options:', error);
        // Fallback to current value
        setShipToOptions([
          {
            value: subOrderData.delivery.shipTo,
            label: subOrderData.delivery.shipTo,
            fullAddress: "Address not available"
          }
        ]);
      } finally {
        setLoadingShipTo(false);
      }
    };

    if (subOrderData) {
      fetchShipToOptions();
    }
  }, [subOrderData, currentSubOrder]);
  useEffect(() => {
    updateLatestApprovedValues();
  }, [approvals, subOrderData]);

  useEffect(() => {
    if (splitId) {
      fetchDispatchOrders(splitId);
    }
  }, [splitId, fetchDispatchOrders]);







  // Add this useEffect to debug the prices data
  useEffect(() => {
    console.log('Available prices data:', prices);
  }, [prices]);

  // Add this to debug when materials are filtered
  useEffect(() => {
    if (materialDropdownOpen !== null && materialSearch) {
      const filtered = getFilteredMaterials(materialSearch);
      console.log('Filtered materials for search:', materialSearch, filtered);
    }
  }, [materialSearch, materialDropdownOpen]);

  const handleRedirectToProformaInvoices = () => {
    navigate('/performa-invoices', {
      state: { splitOrderId: splitId }
    });
  };

  // Add this to debug editData changes
  useEffect(() => {
    console.log('Current editData products:', editData?.subOrder.products);
  }, [editData?.subOrder.products]);

  const handleGenerateProformaInvoice = async () => {
    try {

      let finalCustomerPO = customerPO;
      let finalPODate = poDate;


      if (hasExistingProformaInvoice && existingPOData) {
        finalCustomerPO = existingPOData.customerPO;
        finalPODate = existingPOData.poDate;
      } else {
        // For first version, validate inputs

      }

      // Collect all product details from both main section and approval sections
      const allProductDetails = [];

      // 1. Add products from main section
      if (editData?.subOrder.products) {
        editData.subOrder.products
          .filter(p => !p.isRemoved)
          .forEach(product => {
            const displayValues = getProductDisplayValues(product);

            // Convert pricePerWp to number if it's a string
            const pricePerWp = typeof displayValues.pricePerWp === 'string'
              ? parseFloat(displayValues.pricePerWp)
              : displayValues.pricePerWp;

            allProductDetails.push({
              materialCode: product.code,
              materialDescription: product.name || selectedOrder.lineItems[0]?.material_description || '',
              wattPeak: product.wattPeak || selectedOrder.lineItems[0]?.wattPeak || '',
              quantity: displayValues.quantity,
              pricePerWp: pricePerWp,
              totalValue: displayValues.totalValue,
              salesOrderItem: product.salesOrderItem || "000010",
              reason: product.reason,
              isNew: product.isNew,
              CRDD: product.CRDD || subOrderData?.masterOrder.crdd
            });
          });
      }

      // 2. Add products from approval sections
      approvalGroups.forEach((group, groupIndex) => {
        group.products.forEach((product, productIndex) => {
          const key = `${groupIndex}-${productIndex}`;
          const editedQuantity = editedApprovalQuantities[key];
          const editedPrice = editedApprovalPrices[key];

          // Convert pricePerWp to number if it's a string
          const pricePerWp = editedPrice !== undefined
            ? (typeof editedPrice === 'string' ? parseFloat(editedPrice) : editedPrice)
            : (typeof product.pricePerWp === 'string' ? parseFloat(product.pricePerWp) : product.pricePerWp);

          allProductDetails.push({
            materialCode: product.materialCode,
            materialDescription: product.materialDescription || '',
            wattPeak: product.wattPeak || '',
            quantity: editedQuantity !== undefined ? editedQuantity : product.newQuantity,
            pricePerWp: pricePerWp,
            totalValue: product.total,
            salesOrderItem: product.salesOrderItem || "000010",
            reason: product.reason || approvalReasons[key] || approvalQtyReasons[key],
            isNew: product.isNew,
            CRDD: product.crdd || subOrderData?.masterOrder.crdd,
            source: 'approval_section'
          });
        });
      });

      // 3. FILTER: Remove duplicate salesOrderItems, keep only the latest one
      const uniqueProductDetails = filterLatestSalesOrderItemsForProforma(allProductDetails);

      // 4. Get shipTo party details (clean up unnecessary properties)
      const shipToPartyDetails = accountInfo?.shipToParties?.find(
        (party: any) => party.value === subOrderData?.delivery.shipTo
      ) || {
        name: subOrderData?.subOrder.customer || '',
        street: currentSubOrder?.accountInfo?.shipToFullAddress || '',
        city: '',
        postalCode: '',
        region: '',
        country: 'IN',
        telephone: '',
        email: ''
      };

      // Clean up shipToParty - remove unnecessary properties
      const cleanShipToParty = {
        name: shipToPartyDetails.name,
        street: shipToPartyDetails.street,
        city: shipToPartyDetails.city,
        postalCode: shipToPartyDetails.postalCode,
        region: shipToPartyDetails.region,
        country: shipToPartyDetails.country,
        telephone: shipToPartyDetails.telephone,
        email: shipToPartyDetails.email
      };

      // Remove soldToPartyDetails and soldToParty since backend handles it
      const payload = {
        opportunityId: null,
        splitOrderId: splitId,
        invoiceData: {}, // Keep existing structure
        productDetails: uniqueProductDetails,
        shipToParty: cleanShipToParty,
        customerPO: finalCustomerPO, // Add Customer PO
        poDate: finalPODate, // Add PO Date
        // REMOVED: soldToPartyDetails and soldToParty
        createdBy: user.id,
      };

      console.log("Sending Proforma Invoice Payload:", payload);

      const response = await createInvoice(payload);

      if (response) {
        console.log("Created Invoice:", response);
        toast.success("Proforma invoice generated successfully!");

        // Close the popup and reset form
        if (!hasExistingProformaInvoice) {
          setShowProformaPopup(false);
          setCustomerPO('');
          setPoDate('');
        } else {
          // For subsequent versions, just close the popup but don't reset
          setShowProformaPopup(false);
        }

        navigate(`/performa-invoice/${response.id}`);
      }
    } catch (error) {
      console.error("❌ Failed to create Proforma Invoice:", error);
      toast.error("Failed to generate proforma invoice");
    }
  };

  // NEW: Function to filter only the latest salesOrderItem for proforma invoice
  const filterLatestSalesOrderItemsForProforma = (products: any[]) => {
    // Group by salesOrderItem and materialCode combination
    const productMap = new Map();

    products.forEach(product => {
      const key = `${product.salesOrderItem}-${product.materialCode}`;

      // If we haven't seen this combination, or if this product is newer (has edits or from approval section)
      if (!productMap.has(key)) {
        productMap.set(key, product);
      } else {
        const existingProduct = productMap.get(key);

        // Priority: products with edits > products from approval section > main section
        const currentHasEdits = product.source === 'approval_section' ||
          (product.editedQuantity !== undefined) ||
          (product.editedPrice !== undefined);

        const existingHasEdits = existingProduct.source === 'approval_section' ||
          (existingProduct.editedQuantity !== undefined) ||
          (existingProduct.editedPrice !== undefined);

        if (currentHasEdits && !existingHasEdits) {
          productMap.set(key, product);
        } else if (product.source === 'approval_section' && existingProduct.source !== 'approval_section') {
          productMap.set(key, product);
        }
        // Otherwise keep the existing one
      }
    });

    return Array.from(productMap.values());
  };


  const validateLineItemChanges = (): boolean => {
    const errors: { [key: string]: string } = {}

    if (editData) {
      editData.subOrder.products.forEach((product, index) => {
        if (product.quantity !== product.oldQuantity && !product.reason?.trim()) {
          errors[`lineitem-${index}`] = "Reason is required for quantity change";
        }

        if (product.isNew && !product.isRemoved && !product.reason?.trim()) {
          errors[`newlineitem-${index}`] = "Reason is required for new line item";
        }
      });
    }

    approvals
      .filter(a => (a.requestType === "LINE ITEM" || a.requestType === "LINE ITEM UPDATE") && a.orderSplitId === splitId)
      .forEach((approval, approvalIndex) => {
        approval.details.changedProducts?.forEach((product, productIndex) => {
          const key = `${approvalIndex}-${productIndex}`;
          const editedQuantity = editedApprovalQuantities[key];
          const reason = approvalQtyReasons[key];

          const hasQuantityChange = editedQuantity !== undefined && editedQuantity !== product.newQuantity;

          if (hasQuantityChange && !reason?.trim()) {
            errors[`approval-lineitem-${key}`] = "Reason is required for quantity change";
          }
        });
      });

    setLineItemValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const hasApprovalSectionEdits = (): boolean => {
    return Object.keys(editedApprovalQuantities).length > 0 ||
      Object.keys(editedApprovalPrices).length > 0;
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
        setLedgerAmount(17557);
        return;
      }

      const soldToPartyId = subOrderData.delivery.shipTo;
      console.log('sales subOrderData', subOrderData)
      setLoadingLedger(true);
      try {
        const data = await approvalService.getLedgerBalance(soldToPartyId);
        const amount = data?.response;
        setLedgerAmount(amount ? parseFloat(amount) : 17557);
        setLedgerBalance(data);
      } catch (error: any) {
        console.error("❌ Error fetching ledger balance:", error);
        toast.error("Failed to fetch ledger balance");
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
    const errors: { incoterm?: string; shipFrom?: string; shipTo?: string } = {};

    if (!editData.delivery.incoterm?.trim()) {
      errors.incoterm = "Incoterm is required";
    }

    if (!editData.delivery.shipFrom?.trim()) {
      errors.shipFrom = "Ship From is required";
    }

    if (!editData.delivery.shipTo?.trim()) {
      errors.shipTo = "Ship To is required";
    }

    if (Object.keys(errors).length > 0) {
      setDeliveryValidationErrors(errors);
      toast.error("Please fill in all delivery details");
      return;
    }

    setDeliveryValidationErrors({});

    // Capture ALL delivery changes, not just the ones that are different
    const deliveryChanges = {
      incoterm: editData.delivery.incoterm,
      shipFrom: editData.delivery.shipFrom,
      shipTo: editData.delivery.shipTo,
    };

    // Get the latest approved values to compare against
    const latestApproved = getLatestApprovedDeliveryValues();
    const currentDisplayValues = latestApproved || subOrderData?.delivery;

    // Check if there are actual changes from what's currently displayed
    const hasActualChanges =
      deliveryChanges.incoterm !== currentDisplayValues?.incoterm ||
      deliveryChanges.shipFrom !== currentDisplayValues?.shipFrom ||
      deliveryChanges.shipTo !== currentDisplayValues?.shipTo;

    if (!hasActualChanges) {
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
        // Include original values for reference
        originalDelivery: latestApproved || subOrderData?.delivery
      },
    };

    setPendingApprovals(prev => [...prev, approval]);
    toast.success("Delivery edit saved! Click 'Send for Approval' to submit.");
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
    setDeliveryChanges({});
    setIsDeliveryModified(false);
    setDeliveryValidationErrors({});
    setEditData(subOrderData);
    setEditingDelivery(false);
    setDeliveryValidationErrors({});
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

    if (approvals && orderSplitId) {
      const related = approvals.filter(
        (a) => (a.requestType === "PAYMENT" || a.requestType === "EXCEPTION") && a.orderSplitId === splitId
      );
      setPaymentApprovals(related);
      const approvedPayment = related.find(a => a.status === "Approved");
      const hasApproved = !!approvedPayment;
      setHasApprovedPayment(hasApproved);

      if (approvedPayment) {
        if (approvedPayment.id !== lastApprovedPaymentId) {
          setLastApprovedPaymentId(approvedPayment.id);
          setDispatchOrderCreated(false);
        }
      }
    }
  }, [approvals, orderSplitId, splitId]);

  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  useEffect(() => {
    if (activities && activities.length > 0) {
      const hasDispatchCreated = activities.some(activity =>
        activity?.activityName === "Dispatch Order Created" ||
        activity?.comment?.includes("Dispatch created")
      );

      if (hasDispatchCreated) {
        setCurrentStep(4);
        setDispatchOrderCreated(true);
      }
    }
  }, [activities]);

  useEffect(() => {
    const hasPaymentApprovals = approvals.some(
      a => a.requestType === "PAYMENT" && a.orderSplitId === splitId
    );

    if (extractedData && !hasPaymentApprovals) {
      setEditExtractedData(extractedData);
      setShowExtractedData(true);
    } else {
      setShowExtractedData(false);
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
      console.log('selectedOrder', selectedOrder);
      console.log('currentSubOrder', currentSubOrder);

      if (currentSubOrder) {
        const output = transformOrder(selectedOrder, currentSubOrder, prices);
        console.log('output', output);
        setSubOrderData(output);
        setEditData(output);
        const totalQty = output.subOrder.products.reduce((sum, product) => sum + product.quantity, 0);
        setOriginalTotalQuantity(totalQty);
      }
    }
  }, [selectedOrder, splitId]);

  useEffect(() => {
    const fetchSoDetails = async () => {
      if (!subOrderData?.subOrder?.id) return;
      try {
        console.log('subOrderData', subOrderData);
        const res = await getSoDetails(subOrderData.subOrder.id);
        console.log('res', res);
        const amount = res?.data?.d?.TotalNetAmount || "0";
        console.log('totalAmonut', amount);
        setTotalAmount(amount)
      } catch (err) {
        console.error("Error fetching SO details:", err);
      }
    };

    fetchSoDetails();
  }, [subOrderData?.subOrder?.id]);

  const handleCreateDispatchOrder = async () => {
    if (!selected) {
      toast.error("Please select a shipment route before creating dispatch order");
      return;
    }
    try {
      console.log("Creating dispatch order for:", subOrderData?.subOrder.id);
      setIsCreating(true)
      let d = await createDo(subOrderData?.subOrder.id, selected);

      await addActivityComment(
        "Dispatch Order Created",
        `Dispatch order created for sub-order ${subOrderData?.subOrder.id} with shipment ${selected} with DO ${d?.data}`
      );

      setCurrentStep(4);
      setDispatchOrderCreated(true);

      await refreshDispatchOrders();
      toast.success("Dispatch order created successfully!");
      setIsCreating(false)

    } catch (error) {
      console.error("Error creating dispatch order:", error);
      toast.error("Failed to create dispatch order");
      setIsCreating(false)
    }
  };

  const handleEdit = () => {
    const updatedEditData = { ...subOrderData };

    if (updatedEditData?.subOrder?.products) {
      updatedEditData.subOrder.products = updatedEditData.subOrder.products.map(product => {
        const key = `${product.code}-${product.salesOrderItem || "000010"}`;
        const latestValues = latestApprovedValuesMap.get(key);

        if (latestValues) {
          return {
            ...product,
            quantity: latestValues.quantity,
            oldQuantity: product.oldQuantity,
            pricePerWp: latestValues.pricePerWp,
            oldPricePerWp: product.oldPricePerWp,
            totalValue: latestValues.totalValue
          };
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

    setShowLineItemInputs(false);
    setShowCancelLineItem(false);
    setLineItemChanged(false);
    setEditingLineItemIndex(null);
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

        // Handle the editingPrice field
        if (productField === "editingPrice") {
          currentProduct.editingPrice = value;

          // If it's a valid number, also update pricePerWp
          if (value !== "" && !isNaN(Number(value))) {
            currentProduct.pricePerWp = Number(value);

            // Recalculate total value
            const materialMultiplier = Number(currentProduct.code.slice(-4, -1)) || 1;
            currentProduct.totalValue = Number(currentProduct.quantity) * currentProduct.pricePerWp * materialMultiplier;
          }
        } else {
          currentProduct[productField] = value;

          if (productField === "quantity" || productField === "pricePerWp") {
            const materialMultiplier = Number(currentProduct.code.slice(-4, -1)) || 1;
            currentProduct.totalValue = Number(currentProduct.quantity) * currentProduct.pricePerWp * materialMultiplier;

            if (productField === "quantity" && currentProduct.quantity !== currentProduct.oldQuantity) {
              setLineItemChanged(true);
              setEditingLineItemIndex(productIndex);
            }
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
        originalWp: 0,
        totalValue: 0,
        reason: "",
        isNew: true,
        isRemoved: false,
        isEditingPrice: false,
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

  const handleNewLineItemPriceChange = (index: number, newPrice: number) => {
    setEditData(prev => {
      if (!prev) return prev;

      const updatedProducts = [...prev.subOrder.products];
      const currentProduct = { ...updatedProducts[index] };

      // Update the price
      currentProduct.pricePerWp = newPrice;

      // Mark that this price has been manually edited
      currentProduct.isEditingPrice = true;

      // Recalculate total value
      const materialMultiplier = Number(currentProduct.code.slice(-4, -1)) || 1;
      currentProduct.totalValue = Number(currentProduct.quantity) * currentProduct.pricePerWp * materialMultiplier;

      updatedProducts[index] = currentProduct;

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

    setPriceValidationErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[`price-${index}`];
      delete newErrors[`approval-price-${index}`];
      return newErrors;
    });
    const key = `main-${index}`;
    setEditedApprovalPrices(prev => ({
      ...prev,
      [key]: newPrice
    }));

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

    if (editData) {
      editData.subOrder.products.forEach((product, index) => {
        const minPrice = product.oldPricePerWp || product.pricePerWp;
        if (product.pricePerWp < minPrice) {
          errors[`price-${index}`] = `Price cannot be less than ${minPrice}`;
        }
      });
    }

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

  const hasAnyPendingApprovals = (): boolean => {
    const hasPendingPaymentApprovals = paymentApprovals.some(
      approval => approval.status === "Pending"
    );

    const hasPendingLineItemApprovals = approvals.some(
      approval =>
        (approval.requestType === "LINE ITEM" ||
          approval.requestType === "LINE ITEM UPDATE" ||
          approval.requestType === "PRICE CHANGE") &&
        approval.orderSplitId === splitId &&
        approval.status === "Pending"
    );

    const hasPendingExceptionApprovals = approvals.some(
      approval =>
        approval.requestType === "EXCEPTION" &&
        approval.orderSplitId === splitId &&
        approval.status === "Pending"
    );

    const hasPendingDeliveryApprovals = approvals.some(
      approval =>
        approval.requestType === "DELIVERY_EDIT" &&
        approval.orderSplitId === splitId &&
        approval.status === "Pending"
    );

    return hasPendingPaymentApprovals ||
      hasPendingLineItemApprovals ||
      hasPendingExceptionApprovals ||
      hasPendingDeliveryApprovals;
  };

  const debugQuantityCalculation = () => {
    console.log("=== DETAILED QUANTITY DEBUG ===");

    let mainTotal = 0;
    console.log("MAIN PRODUCTS:");
    editData?.subOrder.products
      .filter(p => !p.isRemoved)
      .forEach(p => {
        console.log(`- ${p.code} (${p.salesOrderItem}): ${p.quantity}`);
        mainTotal += p.quantity;
      });
    console.log(`Main Total: ${mainTotal}`);

    console.log("APPROVAL CHANGES:");
    let approvalTotal = 0;
    approvals
      .filter(a =>
        (a.requestType === "LINE ITEM" || a.requestType === "LINE ITEM UPDATE") &&
        a.orderSplitId === splitId
      )
      .forEach((approval, approvalIndex) => {
        approval.details.changedProducts?.forEach((product, productIndex) => {
          const key = `${approvalIndex}-${productIndex}`;
          const editedQuantity = editedApprovalQuantities[key];
          const quantityToUse = editedQuantity !== undefined ? editedQuantity : product.newQuantity;
          console.log(`- ${product.materialCode}: ${quantityToUse}`);
          approvalTotal += quantityToUse;
        });
      });
    console.log(`Approval Total: ${approvalTotal}`);

    console.log(`Grand Total: ${mainTotal + approvalTotal}`);
    console.log("=== END DEBUG ===");
  };

  const debugApprovalQuantities = () => {
    console.log("=== APPROVAL QUANTITIES DEBUG ===");
    Object.entries(editedApprovalQuantities).forEach(([key, value]) => {
      const [groupIndex, productIndex] = key.split('-').map(Number);
      const approval = approvals[groupIndex];
      const product = approval?.details?.changedProducts?.[productIndex];

      if (product) {
        console.log(`Key ${key}: ${product.materialCode} (${product.salesOrderItem}) - Edited: ${value}, Original: ${product.newQuantity}`);
      }
    });
    console.log("=== END APPROVAL DEBUG ===");
  };

  useEffect(() => {
    console.log("🔄 Quantity state updated:");
    console.log("editedApprovalQuantities:", editedApprovalQuantities);
    console.log("Current total:", calculateTotalQuantityWithApprovals());
  }, [editedApprovalQuantities, editData]);


  const calculateTotalQuantityWithApprovals = (): number => {
    console.log("=== CALCULATING TOTAL QUANTITY ===");

    const quantityByItem = new Map<string, number>();

    // 1️⃣ Seed with main products - use edited quantities
    const mainProducts = (editData?.subOrder.products || []).filter(p => !p.isRemoved);
    mainProducts.forEach(p => {
      const key = p.salesOrderItem ? `SO-${p.salesOrderItem}` : `MAT-${p.code}`;
      const qty = Number(p.quantity) || 0;
      quantityByItem.set(key, qty);
      console.log(`Main product: ${p.code} (${p.salesOrderItem || "-"}) - Quantity: ${qty}`);
    });

    console.log("After main products:", [...quantityByItem.entries()]);

    // 2️⃣ Apply approvals — process NEWEST first so latest changes take priority
    const sortedApprovals = [...approvals]
      .filter(
        a =>
          (a.requestType === "LINE ITEM" || a.requestType === "LINE ITEM UPDATE") &&
          a.orderSplitId === splitId
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); // newest first

    sortedApprovals.forEach((approval, groupIndex) => {
      (approval.details.changedProducts || []).forEach((product, productIndex) => {
        const editedKey = `${groupIndex}-${productIndex}`;
        const editedQty = editedApprovalQuantities[editedKey];

        // ✅ CRITICAL FIX: Check if this product exists in main products with different quantity
        const mainProduct = mainProducts.find(p =>
          p.code === product.materialCode &&
          p.salesOrderItem === product.salesOrderItem
        );

        let quantityToUse;

        if (mainProduct && mainProduct.quantity !== product.newQuantity) {
          // ✅ If main product has different quantity, use the main product's quantity
          quantityToUse = Number(mainProduct.quantity);
          console.log(`🔄 Overriding approval quantity with main product quantity: ${product.materialCode} - ${product.newQuantity} -> ${quantityToUse}`);
        } else if (editedQty !== undefined) {
          // Use edited approval quantity
          quantityToUse = Number(editedQty);
        } else {
          // Use original approval quantity
          quantityToUse = Number(product.newQuantity || 0);
        }

        const materialCode = String(product.materialCode || "");
        const salesOrderItem = product.salesOrderItem || null;
        const key = salesOrderItem ? `SO-${salesOrderItem}` : `MAT-${materialCode}`;

        console.log(
          `Approval product: ${materialCode} (${salesOrderItem}) - Quantity: ${quantityToUse}, Edited: ${editedQty !== undefined
          }, HasMainOverride: ${mainProduct && mainProduct.quantity !== product.newQuantity}`
        );

        // ✅ Always overwrite — newest approval is processed first
        quantityByItem.set(key, quantityToUse);
      });
    });

    // 3️⃣ Final total
    const finalEntries = [...quantityByItem.entries()];
    const totalQuantity = finalEntries.reduce((a, [, b]) => a + b, 0);

    console.log("Final totals per item:", finalEntries);
    console.log(`Final total quantity: ${totalQuantity}`);
    console.log("=== END CALCULATION ===");

    return totalQuantity;
  };



  const hasApprovalSectionPriceChanges = (): boolean => {
    let hasChanges = false;

    approvals
      .filter(a =>
        (a.requestType === "PRICE CHANGE" || a.requestType === "LINE ITEM") &&
        a.orderSplitId === splitId
      )
      .forEach((approval, approvalIndex) => {
        approval.details.changedProducts?.forEach((product, productIndex) => {
          const key = `${approvalIndex}-${productIndex}`;
          const editedPrice = editedApprovalPrices[key];

          if (editedPrice !== undefined && editedPrice !== product.pricePerWp) {
            const reason = approvalReasons[key] || product.reason;
            if (reason && reason.trim() !== "") {
              hasChanges = true;
            }
          }
        });
      });

    console.log("🔍 Approval section price changes detected:", hasChanges);
    return hasChanges;
  };

  const getPendingApprovalNames = (): string[] => {
    const pendingNames: string[] = [];

    // Check for pending payment approvals
    const pendingPaymentApprovals = paymentApprovals.filter(
      approval => approval.status === "Pending"
    );
    if (pendingPaymentApprovals.length > 0) {
      pendingNames.push("Payment Approval");
    }

    // Check for pending line item approvals
    const pendingLineItemApprovals = approvals.filter(
      approval =>
        (approval.requestType === "LINE ITEM" ||
          approval.requestType === "LINE ITEM UPDATE" ||
          approval.requestType === "PRICE CHANGE") &&
        approval.orderSplitId === splitId &&
        approval.status === "Pending"
    );

    if (pendingLineItemApprovals.length > 0) {
      pendingLineItemApprovals.forEach(approval => {
        const approvalType = approval.requestType === "PRICE CHANGE"
          ? "Price Change"
          : "Line Item Change";

        const productCodes = approval.details?.changedProducts?.map(p => p.materialCode) || [];
        const productNames = productCodes.length > 0
          ? ` (${productCodes.join(', ')})`
          : '';

        pendingNames.push(`${approvalType} Approval${productNames}`);
      });
    }

    // Check for pending exception approvals
    const pendingExceptionApprovals = approvals.filter(
      approval =>
        approval.requestType === "EXCEPTION" &&
        approval.orderSplitId === splitId &&
        approval.status === "Pending"
    );
    if (pendingExceptionApprovals.length > 0) {
      pendingNames.push("Exception Approval");
    }

    // Check for pending delivery approvals (both backend and local)
    const pendingDeliveryApprovals = approvals.filter(
      approval =>
        approval.requestType === "DELIVERY_EDIT" &&
        approval.orderSplitId === splitId &&
        approval.status === "Pending"
    );

    if (pendingDeliveryApprovals.length > 0) {
      pendingNames.push("Delivery Edit Approval");
    }

    return pendingNames;
  };

  // Function to get latest approved delivery values from approvals
  const getLatestApprovedDeliveryValues = (): { incoterm: string; shipFrom: string; shipTo: string } | null => {
    if (!approvals || !subOrderData) return null;

    // Find the latest APPROVED DELIVERY_EDIT approval for this order
    const deliveryApprovals = approvals
      .filter(approval =>
        approval.requestType === "DELIVERY_EDIT" &&
        approval.orderSplitId === splitId &&
        approval.status === "Approved"
      )
      .sort((a, b) => new Date(b.requestedDate || b.createdAt).getTime() - new Date(a.requestedDate || a.createdAt).getTime());

    if (deliveryApprovals.length === 0) return null;

    const latestApprovedDelivery = deliveryApprovals[0];
    const deliveryChanges = latestApprovedDelivery.details?.deliveryChanges;

    if (!deliveryChanges) return null;

    // Return the approved delivery values, falling back to original values if specific fields weren't changed
    return {
      incoterm: deliveryChanges.incoterm || subOrderData.delivery.incoterm,
      shipFrom: deliveryChanges.shipFrom || subOrderData.delivery.shipFrom,
      shipTo: deliveryChanges.shipTo || subOrderData.delivery.shipTo
    };
  };

  // Function to check if there's a pending delivery approval
  const hasPendingDeliveryApproval = (): boolean => {
    return approvals.some(approval =>
      approval.requestType === "DELIVERY_EDIT" &&
      approval.orderSplitId === splitId &&
      approval.status === "Pending"
    );
  };

  // NEW: Function to filter only the latest salesOrderItem for payment approval
  const filterLatestSalesOrderItemsForPayment = (lineItems: any[]) => {
    // Group by salesOrderItem and materialCode combination
    const itemMap = new Map();

    lineItems.forEach(item => {
      const key = `${item.salesOrderItem}-${item.materialCode}`;
      const existingItem = itemMap.get(key);

      if (!existingItem) {
        // First time seeing this combination
        itemMap.set(key, item);
      } else {
        // Priority rules for which item to keep:
        // 1. Items from approval section with edits
        // 2. Items from approval section without edits  
        // 3. Items from main section

        const currentIsFromApproval = item.source === 'approval_section_current';
        const existingIsFromApproval = existingItem.source === 'approval_section_current';

        const currentHasEdits = item.hasEdits ||
          (item.editedQuantity !== undefined) ||
          (item.editedPrice !== undefined);
        const existingHasEdits = existingItem.hasEdits ||
          (existingItem.editedQuantity !== undefined) ||
          (existingItem.editedPrice !== undefined);

        // If current item is from approval section and existing is not, replace
        if (currentIsFromApproval && !existingIsFromApproval) {
          itemMap.set(key, item);
        }
        // If both are from approval section, prefer the one with edits
        else if (currentIsFromApproval && existingIsFromApproval) {
          if (currentHasEdits && !existingHasEdits) {
            itemMap.set(key, item);
          }
          // If both have edits or both don't have edits, keep the existing one
          // (assuming it's processed in order of importance)
        }
        // If current is from main section and existing is from approval section, keep existing
        // No action needed - keep the existing approval section item
      }
    });

    console.log("Filtered line items for payment:", Array.from(itemMap.values()));
    return Array.from(itemMap.values());
  };

  const handleSendAllApprovals = async () => {
    const pendingApprovalNames = getPendingApprovalNames();

    if (pendingApprovalNames.length > 0) {
      toast.error(
        <div>
          Approval request already in progress for this sub-order. Please wait until the current approval is completed
          <ul className="list-disc list-inside mt-1">
            {pendingApprovalNames.map((name, index) => (
              <li key={index} className="text-sm">{name}</li>
            ))}
          </ul>
        </div>,
        { autoClose: 5000 }
      );
      return;
    }

    if (hasAnyPendingApprovals()) {
      toast.error("Cannot send new approvals while existing approvals are pending");
      return;
    }

    if (!orderSplitId || !user?.id || !subOrderData) {
      toast.error("Missing order or user information");
      return;
    }

    setIsSendingApprovals(true);

    console.log("=== DEBUG: Starting approval process ===");
    console.log("editedApprovalPrices:", editedApprovalPrices);
    console.log("approvalReasons:", approvalReasons);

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

    const hasApprovalSectionPriceChanges = Object.keys(editedApprovalPrices).some(key => {
      if (key.startsWith('main-')) return false;

      const [approvalIndex, productIndex] = key.split('-').map(Number);
      const approval = approvals[approvalIndex];
      const product = approval?.details?.changedProducts?.[productIndex];
      const reason = approvalReasons[key];

      return product &&
        editedApprovalPrices[key] !== undefined &&
        editedApprovalPrices[key] !== product.pricePerWp &&
        reason?.trim();
    });

    const isSendingPriceChanges =
      isPriceEditMode ||
      editData?.subOrder.products.some(p => {
        const priceChanged = (p.editingPrice !== undefined && p.editingPrice !== "" && Number(p.editingPrice) !== p.oldPricePerWp) ||
          (p.pricePerWp !== p.oldPricePerWp);
        const hasQuantityChange = salesOrderItemsWithQuantityChange.has(p.salesOrderItem);
        return priceChanged && !hasQuantityChange;
      }) ||
      hasApprovalSectionPriceChanges;

    if (isSendingLineItemChanges && !validateLineItemChanges()) {
      toast.error("Please provide reasons for all line item changes");
      setIsSendingApprovals(false);
      return;
    }

    if (isSendingPriceChanges) {
      if (!validatePriceChanges()) {
        toast.error("For Price Change requests, the Price Per Wp entered should be greater than the Min Price Per Wp");
        setIsSendingApprovals(false);
        return;
      }
      if (!validatePriceChangeReasons()) {
        toast.error("Please provide reasons for all price changes");
        setIsSendingApprovals(false);
        return;
      }
    }

    const approvalsToSend: any[] = [];
    const processedLineItems = new Set();
    const allPriceChanges: any[] = [];

    // Process approval section price changes
    approvals
      .filter(a =>
        (a.requestType === "PRICE CHANGE" || a.requestType === "LINE ITEM") &&
        a.orderSplitId === splitId
      )
      .forEach((approval, approvalIndex) => {
        approval.details.changedProducts?.forEach((product, productIndex) => {
          const key = `${approvalIndex}-${productIndex}`;
          const editedPrice = editedApprovalPrices[key];
          const reason = approvalReasons[key];

          const hasPriceChange = editedPrice !== undefined && editedPrice !== product.pricePerWp;
          const hasQuantityChange = editedApprovalQuantities[key] !== undefined;


          if (hasPriceChange && !hasQuantityChange && reason?.trim()) {
            const lineItemKey = `${product.salesOrderItem || "000010"}-${product.materialCode}-price-${approvalIndex}-${productIndex}`;

            if (processedLineItems.has(lineItemKey)) {
              console.log(`Skipping duplicate price change: ${lineItemKey}`);
              return;
            }

            processedLineItems.add(lineItemKey);
            const materialMultiplier = Number(product.materialCode.slice(-4, -1)) || 1;




            allPriceChanges.push({
              materialCode: product.materialCode,
              materialDescription: product.materialDescription,
              wattPeak: product.wattPeak,
              oldQuantity: product.oldQuantity,
              newQuantity: product.newQuantity,
              oldPricePerWp: product.pricePerWp,
              pricePerWp: editedPrice,
              originalWp: product.originalWp,
              newTotal: product.newQuantity * editedPrice * materialMultiplier,
              oldTotal: product.newQuantity * product.pricePerWp * materialMultiplier,
              reason: reason,
              salesOrderItem: product.salesOrderItem,
              crdd: subOrderData.masterOrder.crdd,
              isNew: product.isNew,
              source: 'approval_section',
              approvalIndex: approvalIndex,
              productIndex: productIndex
            });
          }
        });
      });

    const allLineItemChanges: any[] = [];

    // Process approval section quantity changes
    approvals
      .filter(a =>
        (a.requestType === "LINE ITEM" || a.requestType === "LINE ITEM UPDATE") &&
        a.orderSplitId === splitId
      )
      .forEach((approval, approvalIndex) => {
        approval.details.changedProducts?.forEach((product, productIndex) => {
          const key = `${approvalIndex}-${productIndex}`;
          const editedQuantity = editedApprovalQuantities[key];
          const editedPrice = editedApprovalPrices[key];
          const reason = approvalQtyReasons[key] ?? approvalReasons[key] ?? product.reason;

          const hasQuantityChange = editedQuantity !== undefined && editedQuantity !== product.newQuantity;
          const hasPriceChange = editedPrice !== undefined && editedPrice !== (product.oldPricePerWp ?? product.pricePerWp);

          if (hasQuantityChange && (reason || product.reason)) {
            const lineItemKey = `${product.salesOrderItem || "000010"}-${product.materialCode}-${approvalIndex}-${productIndex}`;

            if (processedLineItems.has(lineItemKey)) {
              console.log(`Skipping duplicate line item: ${lineItemKey}`);
              return;
            }

            processedLineItems.add(lineItemKey);

            const finalQuantity = editedQuantity !== undefined ? editedQuantity : product.newQuantity;
            const finalPrice = editedPrice !== undefined ? editedPrice : product.pricePerWp;
            const oldQuantity = product.oldQuantity || product.newQuantity;

            allLineItemChanges.push({
              materialCode: product.materialCode,
              materialDescription: product.materialDescription,
              wattPeak: product.wattPeak,
              oldQuantity: oldQuantity,
              newQuantity: finalQuantity,
              oldPricePerWp: product.oldPricePerWp ?? product.pricePerWp,
              pricePerWp: finalPrice,
              originalWp: product.originalWp,
              total: finalQuantity * finalPrice,
              reason: reason || product.reason || "Quantity adjustment in approval section",
              salesOrderItem: product.salesOrderItem, // Keep original salesOrderItem
              isNew: product.isNew || false,
              source: 'approval_section',
              approvalIndex: approvalIndex,
              productIndex: productIndex
            });
          }
        });
      });

    // Process new line items from main section
    const newLineItems = editData?.subOrder.products
      .filter(p => p.isNew && !p.isRemoved && p.reason)
      .map(p => {
        const lineItemKey = `${p.code}-${p.salesOrderItem}-new`;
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
        originalWp: p.originalWp,
        total: p.totalValue,
        reason: p.reason || "N/A",
        isNew: true,
        source: 'main_section_new'
      })) || [];

    allLineItemChanges.push(...newLineItems);
    newLineItems.forEach(item => {
      processedLineItems.add(item.lineItemKey);
    });

    // Process updated line items from main section - FIXED SALES ORDER ITEM ASSIGNMENT
    const updatedLineItems = editData?.subOrder.products
      .filter(p => !p.isNew && !p.isRemoved && p.quantity !== p.oldQuantity && p.reason)
      .map(p => {
        const baseItem = p.salesOrderItem || "000010";
        const uniqueSalesOrderItem = `${baseItem}`;
        const lineItemKey = `${p.code}-${uniqueSalesOrderItem}-updated`;

        const latestApprovedValues = getLatestApprovedValues(
          p.code,
          p.salesOrderItem,
          approvals,
          subOrderData?.subOrder.id || ""
        );

        const latestQuantity = latestApprovedValues?.quantity || p.oldQuantity;
        return { ...p, lineItemKey, uniqueSalesOrderItem, latestQuantity };
      })
      .filter(p => {
        const isPriceChange = isPriceEditMode &&
          p.pricePerWp !== p.oldPricePerWp &&
          p.reason?.trim();

        const hasQuantityChange = p.quantity !== p.latestQuantity;
        return !processedLineItems.has(p.lineItemKey) && !isPriceChange && hasQuantityChange;
      })
      .map(p => ({
        materialCode: selectedOrder.lineItems[0].material_code,
        materialDescription: selectedOrder.lineItems[0].material_description,
        wattPeak: selectedOrder.lineItems[0].wattPeak,
        oldQuantity: p.latestQuantity,
        newQuantity: p.quantity,
        oldPricePerWp: p.pricePerWp,
        pricePerWp: p.pricePerWp,
        originalWp: p.originalWp,
        total: p.totalValue,
        reason: p.reason,
        isNew: false,
        salesOrderItem: p.uniqueSalesOrderItem || "000010", // CRITICAL FIX: Use the product's actual salesOrderItem
        source: 'main_section_updated'
      })) || [];

    allLineItemChanges.push(...updatedLineItems);
    updatedLineItems.forEach(item => {
      processedLineItems.add(item.lineItemKey);
    });

    if (allLineItemChanges.length > 0) {

      const combinedLineItemApproval = {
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
          crdd: subOrderData.masterOrder.crdd,
          quantity: allLineItemChanges.reduce((sum, p) => sum + p.newQuantity, 0),
          changedProducts: allLineItemChanges,
          changeType: "COMBINED",
          masterOrderQuantity: subOrderData.masterOrder.quantity,
          masterOrderTotalvalue: subOrderData.masterOrder.totalValue,
          expectedDeliveryDate: subOrderData?.subOrder?.requestedDeliveryDate || '',
        },
      };

      approvalsToSend.push(combinedLineItemApproval);
    }

    // Process price changes for existing products in main section
    const existingProducts = editData?.subOrder.products.filter(p => !p.isNew && !p.isRemoved) || [];
    existingProducts.forEach(product => {
      const key = `main-${editData?.subOrder.products.indexOf(product)}`;
      const newPrice = product.editingPrice !== undefined && product.editingPrice !== ""
        ? Number(product.editingPrice)
        : (editedApprovalPrices[key] ?? product.pricePerWp);
      const reason = approvalReasons[key] ?? product.reason;
      const hasQuantityChange = salesOrderItemsWithQuantityChange.has(product.salesOrderItem);

      const salesOrderItem = product.salesOrderItem || "000010";
      const latestApprovedValues = getLatestApprovedValues(
        product.code,
        salesOrderItem,
        approvals,
        subOrderData?.subOrder.id || ""
      );

      // Use the latest approved price as old price, fallback to current oldPricePerWp
      const correctOldPrice = latestApprovedValues?.pricePerWp || product.oldPricePerWp || product.pricePerWp;


      const shouldCreatePriceChange =
        (isPriceEditMode && reason && reason.trim() !== "" && newPrice !== product.oldPricePerWp) ||
        (reason && reason.trim() !== "" && newPrice !== product.oldPricePerWp && !hasQuantityChange && !product.isNew);

      if (shouldCreatePriceChange) {
        const lineItemKey = `${product.code}-${product.salesOrderItem}-pricechange`;

        if (processedLineItems.has(lineItemKey)) {
          return;
        }
        processedLineItems.add(lineItemKey);

        const materialMultiplier = Number(product.code.slice(-4, -1)) || 1;

        allPriceChanges.push({
          materialCode: product.code,
          materialDescription: selectedOrder.lineItems[0].material_description,
          wattPeak: selectedOrder.lineItems[0].wattPeak,
          oldQuantity: product.oldQuantity || product.quantity,
          newQuantity: product.quantity,
          oldPricePerWp: correctOldPrice,
          pricePerWp: newPrice,
          originalWp: product.originalWp,
          oldTotal: product.quantity * correctOldPrice * materialMultiplier,
          newTotal: product.quantity * newPrice * materialMultiplier,
          reason,
          salesOrderItem: product.salesOrderItem || "000010",
          source: 'main_section',
          productIndex: editData?.subOrder.products.indexOf(product)
        });
      }
    });

    if (allPriceChanges.length > 0) {
      const combinedPriceChangeApproval = {
        orderSplitId,
        requestType: "PRICE CHANGE",
        requestedBy: user.id,
        status: "Pending",
        customer: subOrderData.subOrder.customer,
        orderAmount: allPriceChanges.reduce((sum, p) => sum + p.newTotal, 0).toString(),
        orderId: subOrderData.subOrder.id,
        details: {
          soNumber: subOrderData.subOrder.id,
          customer: subOrderData.subOrder.customer,
          orderDate: subOrderData.subOrder.orderDate,
          masterCrdd: subOrderData.masterOrder.crdd,
          totalValue: totalAmount,
          opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
          salesPerson: selectedOrder.salesPerson || "N/A",
          totalquantity: originalTotalQuantity,
          crdd: subOrderData.subOrder.requestedDeliveryDate,
          masterOrderQuantity: subOrderData.masterOrder.quantity,
          masterOrderTotalvalue: subOrderData.masterOrder.totalValue,
          changedProducts: allPriceChanges,
          changeType: "COMBINED_PRICE_CHANGE",
          totalOldValue: allPriceChanges.reduce((sum, p) => sum + p.oldTotal, 0),
          totalNewValue: allPriceChanges.reduce((sum, p) => sum + p.newTotal, 0),
          expectedDeliveryDate: subOrderData?.subOrder?.requestedDeliveryDate || '',
        },
      };

      approvalsToSend.push(combinedPriceChangeApproval);
      console.log(`✅ Combined ${allPriceChanges.length} price changes into single request`);
    }

    const currentDisplayLineItems = [];

    // Add main section products with their display values
    if (editData?.subOrder.products) {
      editData.subOrder.products
        .filter(p => !p.isRemoved)
        .forEach(product => {
          const displayValues = getProductDisplayValues(product);
          currentDisplayLineItems.push({
            materialCode: product.code,
            materialDescription: product.name || selectedOrder.lineItems[0]?.material_description || '',
            wattPeak: product.wattPeak || selectedOrder.lineItems[0]?.wattPeak || '',
            quantity: displayValues.quantity,
            pricePerWp: displayValues.pricePerWp,
            totalValue: displayValues.totalValue,
            salesOrderItem: product.salesOrderItem || "000010",
            reason: product.reason,
            isNew: product.isNew,
            CRDD: product.CRDD || subOrderData?.masterOrder.crdd,
            source: 'main_section_current'
          });
        });
    }

    // Add approval section products with their current display values
    approvalGroups.forEach((group, groupIndex) => {
      group.products.forEach((product, productIndex) => {
        const key = `${groupIndex}-${productIndex}`;
        const editedQuantity = editedApprovalQuantities[key];
        const editedPrice = editedApprovalPrices[key];

        currentDisplayLineItems.push({
          materialCode: product.materialCode,
          materialDescription: product.materialDescription || '',
          wattPeak: product.wattPeak || '',
          quantity: editedQuantity !== undefined ? editedQuantity : product.newQuantity,
          pricePerWp: editedPrice !== undefined ? editedPrice : product.pricePerWp,
          totalValue: product.total,
          salesOrderItem: product.salesOrderItem || "000010",
          reason: product.reason || approvalReasons[key] || approvalQtyReasons[key],
          isNew: product.isNew,
          CRDD: product.crdd || subOrderData?.masterOrder.crdd,
          source: 'approval_section_current'
        });
      });
    });
    // 4. PROCESS LINE ITEM CHANGES (keep your existing line item logic)

    // Process payment approvals
    const hasExistingPaymentApproval = approvals.some(
      a => a.requestType === "PAYMENT" && a.orderSplitId === splitId && a.status === "Pending"
    );

    if (isNonEmptyObject(editExtractedData) && !hasExistingPaymentApproval) {
      const uniqueCurrentLineItems = filterLatestSalesOrderItemsForPayment(currentDisplayLineItems);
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
            totalValue: totalAmount,
            quantity: subOrderData.subOrder.products.reduce((sum, p) => sum + p.quantity, 0),
            expectedDeliveryDate: subOrderData.subOrder.requestedDeliveryDate,
            currentLineItems: uniqueCurrentLineItems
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
    }

    // Process delivery approvals
    const deliveryApprovals = pendingApprovals.filter(a => a.requestType === "DELIVERY_EDIT");
    if (deliveryApprovals.length > 0) {
      approvalsToSend.push(...deliveryApprovals);
    }


    if (approvalsToSend.length === 0) {
      toast.warn("No changes to send for approval");
      setIsSendingApprovals(false);
      return;
    }

    // Remove duplicates
    const uniqueApprovals = approvalsToSend.reduce((acc, current) => {
      const key = current.details.changedProducts
        ?.map(product => `${product.materialCode}-${product.salesOrderItem}-${current.requestType}-${product.approvalIndex || ''}-${product.productIndex || ''}`)
        .join('|') || current.requestType;

      if (!acc[key]) {
        acc[key] = current;
      }
      return acc;
    }, {} as Record<string, any>);

    const finalApprovalsToSend = Object.values(uniqueApprovals);


    /*console.log("📋 Approval details:", finalApprovalsToSend.map(a => ({
      type: a.requestType,
      products: a.details.changedProducts?.map(p => ({
        materialCode: p.materialCode,
        salesOrderItem: p.salesOrderItem,
        isNew: p.isNew
      })) || []
    })));*/

    const hasFinalLineItemChanges = finalApprovalsToSend.some(
      approval => approval.requestType === "LINE ITEM" || approval.requestType === "LINE ITEM UPDATE"
    );

    const hasFinalPriceChanges = finalApprovalsToSend.some(
      approval => approval.requestType === "PRICE CHANGE"
    );

    if (isPriceEditMode || (hasFinalPriceChanges && !hasFinalLineItemChanges)) {

    } else if (hasFinalLineItemChanges) {
      const totalQuantity = calculateTotalQuantityWithApprovals();

      if (Math.abs(totalQuantity - originalTotalQuantity) > 0.001) {
        toast.error(`Total quantity mismatch! Expected ${originalTotalQuantity}, but got ${totalQuantity}. Please ensure the total quantity matches the original.`);
        setIsSendingApprovals(false);
        return;
      }

    }

    try {

      console.group("🧾 Final Approvals to Send");
      finalApprovalsToSend.forEach((approval, index) => {
        console.log(`\n📦 [${index + 1}] Request Type: ${approval.requestType}`);
        console.log("➡️ Approval Payload:", approval);

        if (approval.details?.changedProducts?.length > 0) {
          approval.details.changedProducts.forEach((p, i) => {
            console.log(`   🔹 Product ${i + 1}:`);
            console.log(`      - Material Code: ${p.materialCode}`);
            console.log(`      - SalesOrderItem: ${p.salesOrderItem}`);
            console.log(`      - Old Price/Wp: ${p.oldPricePerWp}`);
            console.log(`      - New Price/Wp: ${p.pricePerWp}`);
            console.log(`      - Original Wp: ${p.originalWp}`);
            console.log(`      - Reason: ${p.reason}`);
          });
        } else {
          console.log("   ⚠️ No changedProducts found for this request");
        }
      });
      console.groupEnd();

      for (const req of finalApprovalsToSend) {
        await sendApprovalRequest(req);
        await fetchApprovals();
        await addActivityComment("Approval Sent", `${req.requestType} approval sent for sub-order ${subOrderData.subOrder.id}`);
        toast.success(`${req.requestType} approval request sent!`);
      }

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
      setLineItemChanged(false);
      setPricePerWp(false);
      setEditingLineItemIndex(null);
      setShowCancelLineItem(false);
      useDocumentStore.getState().clearExtractedData();
      setIsDeliveryModified(false);
      setDeliveryChanges({});
      setIsEditing(false);

      setEditData(prev => {
        if (!prev) return prev;
        const resetProducts = prev.subOrder.products.map(p => ({
          ...p,
          oldQuantity: p.quantity,
          oldPricePerWp: p.pricePerWp,
          reason: "",
          isNew: false,
          isRemoved: false,
          isEditingPrice: false
        }));
        return {
          ...prev,
          subOrder: {
            ...prev.subOrder,
            products: resetProducts.filter(p => !p.isRemoved),
          },
        };
      });

      if (selectedOrder && splitId) {
        const currentSubOrder = selectedOrder.splitOrders.find((v: any) => v.id === splitId);
        if (currentSubOrder) {
          const output = transformOrder(selectedOrder, currentSubOrder, prices);
          setSubOrderData(output);
          setEditData(output);
        }
      }

    } catch (error: any) {
      console.error("Error sending approval request:", error);
      toast.error(error.response?.data?.message || error.message || "Failed to send approval requests");
    } finally {
      setIsSendingApprovals(false);
    }
  };

  // Add these functions near your other handler functions:

  useEffect(() => {
    if (isDeliveryModified && Object.keys(deliveryChanges).length > 0) {
      const deliveryApproval = {
        orderSplitId,
        requestType: "DELIVERY_EDIT",
        requestedBy: user.id,
        status: "Pending",
        customer: subOrderData?.subOrder.customer || "",
        orderAmount: subOrderData?.subOrder.totalValue.toString() || "0",
        orderId: subOrderData?.subOrder.id || "",
        details: {
          soNumber: subOrderData?.subOrder.id || "",
          customer: subOrderData?.subOrder.customer || "",
          orderDate: subOrderData?.subOrder.orderDate || "",
          totalValue: subOrderData?.subOrder.totalValue || 0,
          opportunityId: selectedOrder.opportunity?.opportunity_id || "N/A",
          salesPerson: selectedOrder.salesPerson || "N/A",
          crdd: subOrderData?.subOrder.requestedDeliveryDate || "",
          deliveryChanges,
          originalDelivery: getLatestApprovedDeliveryValues() || subOrderData?.delivery
        },
      };

      // Add to pending approvals if not already there
      setPendingApprovals(prev => {
        const existing = prev.find(a => a.requestType === "DELIVERY_EDIT");
        if (existing) {
          return prev.map(a => a.requestType === "DELIVERY_EDIT" ? deliveryApproval : a);
        }
        return [...prev, deliveryApproval];
      });
    }
  }, [isDeliveryModified, deliveryChanges]);

  const handleDeliveryInputChange = (field: string, value: string) => {
    setDeliveryChanges(prev => ({
      ...prev,
      [field]: value
    }));

    // Automatically mark delivery as modified when any field changes
    setIsDeliveryModified(true);
  };

  const handleDeliveryApprovalRequest = async () => {
    if (!subOrderData) return;

    const errors: { incoterm?: string; shipFrom?: string; shipTo?: string } = {};

    // Get the latest approved values to compare against
    const latestApproved = getLatestApprovedDeliveryValues();
    const currentDisplayValues = latestApproved || subOrderData.delivery;

    // Use the deliveryChanges values, fallback to current display values if not changed
    const finalDeliveryChanges = {
      incoterm: deliveryChanges.incoterm !== undefined ? deliveryChanges.incoterm : currentDisplayValues.incoterm,
      shipFrom: deliveryChanges.shipFrom !== undefined ? deliveryChanges.shipFrom : currentDisplayValues.shipFrom,
      shipTo: deliveryChanges.shipTo !== undefined ? deliveryChanges.shipTo : currentDisplayValues.shipTo,
    };

    // Validate required fields
    if (!finalDeliveryChanges.incoterm?.trim()) {
      errors.incoterm = "Incoterm is required";
    }
    if (!finalDeliveryChanges.shipFrom?.trim()) {
      errors.shipFrom = "Ship From is required";
    }
    if (!finalDeliveryChanges.shipTo?.trim()) {
      errors.shipTo = "Ship To is required";
    }

    if (Object.keys(errors).length > 0) {
      setDeliveryValidationErrors(errors);
      toast.error("Please fill in all delivery details");
      return;
    }

    setDeliveryValidationErrors({});

    // Check if there are actual changes from what's currently displayed
    const hasActualChanges =
      finalDeliveryChanges.incoterm !== currentDisplayValues.incoterm ||
      finalDeliveryChanges.shipFrom !== currentDisplayValues.shipFrom ||
      finalDeliveryChanges.shipTo !== currentDisplayValues.shipTo;

    if (!hasActualChanges) {
      toast.warn("No changes in delivery details");
      setIsDeliveryModified(false);
      setDeliveryChanges({});
      return;
    }

    try {
      const approval = {
        orderSplitId,
        requestType: "DELIVERY_EDIT",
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
          deliveryChanges: finalDeliveryChanges,
          // Include original values for reference
          originalDelivery: currentDisplayValues
        },
      };

      console.log("Sending delivery approval:", approval);

      await sendApprovalRequest(approval);
      await fetchApprovals();
      await addActivityComment(
        "Approval Sent",
        `DELIVERY_EDIT approval sent for sub-order ${subOrderData.subOrder.id}`
      );

      toast.success("Delivery edit approval request sent!");

      // Reset the form
      setIsDeliveryModified(false);
      setDeliveryChanges({});

    } catch (error: any) {
      console.error("Error sending delivery approval request:", error);
      toast.error(error.response?.data?.message || error.message || "Failed to send delivery approval request");
    }
  };

  // Add these functions near your other helper functions

  // Function to handle material selection
  // Fixed handleMaterialSelect function with better debugging


  const handleMaterialSelect = (index: number, materialCode: string) => {
    console.log('🔄 handleMaterialSelect called:', { index, materialCode });

    // Find the matched price - use the exact field name from your data
    const matchedPrice = prices.find(p => {
      // Your data uses "material" field, so use that directly
      const materialField = p.material; // Use the exact field name from your data
      const isMatch = materialField === materialCode; // Exact match, case-sensitive

      if (isMatch) {
        console.log('✅ Found matching price:', {
          material: p.material,
          description: p.description,
          price: p.price,
          wattPeak: p.wattPeak
        });
      }

      return isMatch;
    });

    console.log('🔍 Search result for material:', materialCode, matchedPrice);

    if (matchedPrice) {
      setEditData(prev => {
        if (!prev) {
          console.log('❌ No previous editData');
          return prev;
        }

        console.log('📝 Previous products:', prev.subOrder.products);

        const updatedProducts = [...prev.subOrder.products];
        const currentProduct = { ...updatedProducts[index] };

        // Update product details with selected material
        currentProduct.code = materialCode;
        currentProduct.name = matchedPrice.description || "Unknown Material";
        currentProduct.wattPeak = (matchedPrice.wattPeak || "0").toString();

        // Use the price from the matched material
        const newPrice = Number(matchedPrice.price || 0);
        currentProduct.pricePerWp = newPrice;
        currentProduct.originalWp = newPrice;
        currentProduct.oldPricePerWp = newPrice;

        // Calculate total value
        const materialMultiplier = Number(materialCode.slice(-4, -1)) || 1;
        currentProduct.totalValue = Number(currentProduct.quantity) * currentProduct.pricePerWp * materialMultiplier;

        updatedProducts[index] = currentProduct;

        const totalValue = updatedProducts
          .filter(p => !p.isRemoved)
          .reduce((sum, product) => sum + product.totalValue, 0);

        console.log('✅ Updated product:', currentProduct);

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

        return newState;
      });

      // Close dropdown and clear search
      setMaterialDropdownOpen(null);
      setMaterialSearch("");
    } else {
      console.warn('❌ No matching price found for material:', materialCode);
      console.log('🔍 Available materials:', prices.map(p => p.material));
      toast.error(`No price data found for material: ${materialCode}`);
      setMaterialDropdownOpen(null);
      setMaterialSearch("");
    }
  };
  // Improved filtered materials function
  // Improved filtered materials function
  // Improved filtered materials function - only show material codes
  const getFilteredMaterials = (search: string) => {
    if (!search.trim()) return prices.slice(0, 10);

    const filtered = prices.filter(material => {
      const materialCode = material.material; // Use exact field name

      return materialCode?.includes(search); // Exact contains match
    }).slice(0, 10);

    console.log('🔍 Filtered materials for search:', search, filtered.map(m => m.material));
    return filtered;
  };
  // Add this useEffect to handle closing dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (materialDropdownOpen !== null) {
        const dropdowns = document.querySelectorAll('.material-dropdown-container');
        let clickedInside = false;

        dropdowns.forEach(dropdown => {
          if (dropdown.contains(event.target as Node)) {
            clickedInside = true;
          }
        });

        if (!clickedInside) {
          setMaterialDropdownOpen(null);
          setMaterialSearch("");
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [materialDropdownOpen]);

  const handleExceptionApporval = async () => {
    if (hasAnyPendingApprovals()) {
      toast.error("Cannot send exception approval while existing approvals are pending");
      return;
    }

    if (!orderSplitId || !user?.id || !subOrderData) {
      toast.error("Missing order or user information");
      return;
    }

    setIsSendingException(true);

    try {
      // Get current display state of ALL products (main + approval sections)
      const allDisplayProducts = [];

      // Add main section products
      if (editData?.subOrder.products) {
        editData.subOrder.products
          .filter(p => !p.isRemoved)
          .forEach(product => {
            const displayValues = getProductDisplayValues(product);
            allDisplayProducts.push({
              source: 'main_section',
              materialCode: product.code,
              materialDescription: product.name,
              wattPeak: product.wattPeak,
              displayQuantity: displayValues.quantity,
              displayPricePerWp: displayValues.pricePerWp,
              displayTotalValue: displayValues.totalValue,
              salesOrderItem: product.salesOrderItem || "000010",
              hasLatestApproved: displayValues.hasLatestApproved,
              approvalInfo: displayValues.approvalInfo
            });
          });
      }

      // Add approval section products
      approvalGroups.forEach((group, groupIndex) => {
        group.products.forEach((product, productIndex) => {
          const key = `${groupIndex}-${productIndex}`;
          const editedQuantity = editedApprovalQuantities[key];
          const editedPrice = editedApprovalPrices[key];

          allDisplayProducts.push({
            source: 'approval_section',
            materialCode: product.materialCode,
            materialDescription: product.materialDescription,
            wattPeak: product.wattPeak,
            displayQuantity: editedQuantity !== undefined ? editedQuantity : product.newQuantity,
            displayPricePerWp: editedPrice !== undefined ? editedPrice : product.pricePerWp,
            displayTotalValue: product.total,
            salesOrderItem: product.salesOrderItem || "000010",
            approvalGroupIndex: groupIndex,
            approvalProductIndex: productIndex,
            approvalType: group.approvals[0]?.type,
            approvalStatus: group.approvals[0]?.status,
            hasEdits: editedQuantity !== undefined || editedPrice !== undefined
          });
        });
      });

      // NEW: Filter to only include the latest updated salesOrderItem payloads
      const filteredProducts = filterLatestSalesOrderItems(allDisplayProducts);
      console.log('suborder total value', totalAmount.toString());

      const exceptionPayload = {
        orderSplitId,
        requestType: "EXCEPTION",
        requestedBy: user.id,
        status: "Pending",
        customer: subOrderData.subOrder.customer,
        orderAmount: totalAmount.toString(),
        orderId: subOrderData.subOrder.id,
        details: {
          ...subOrderData,
          // Replace products with filtered comprehensive data
          products: filteredProducts,
          subOrderTotalValue: totalAmount,
          // Include summary information
          summary: {
            totalProducts: filteredProducts.length,
            mainSectionProducts: filteredProducts.filter(p => p.source === 'main_section').length,
            approvalSectionProducts: filteredProducts.filter(p => p.source === 'approval_section').length,
            totalQuantity: calculateTotalQuantityWithApprovals(),
            hasEdits: filteredProducts.some(p => p.hasEdits) ||
              editedApprovalPrices.length > 0 ||
              editedApprovalQuantities.length > 0
          }
        }
      };

      console.log("Sending filtered exception approval:", exceptionPayload);
      await sendApprovalRequest(exceptionPayload);

      await addActivityComment(
        "Exception Sent",
        `EXCEPTION APPROVAL sent for ${subOrderData.subOrder.id}`
      );

      toast.success(`Exception approval sent`);
      await fetchApprovals();

    } catch (error: any) {
      console.error("Error sending exception approval:", error);
      toast.error(error.response?.data?.message || error.message || "Failed to send exception approval");
    } finally {
      setIsSendingException(false);
    }
  };

  // NEW: Function to filter only the latest updated salesOrderItem payloads
  const filterLatestSalesOrderItems = (products: any[]) => {
    // Group products by salesOrderItem
    const groupedBySalesOrderItem = products.reduce((acc, product) => {
      const salesOrderItem = product.salesOrderItem || "000010";
      if (!acc[salesOrderItem]) {
        acc[salesOrderItem] = [];
      }
      acc[salesOrderItem].push(product);
      return acc;
    }, {});

    // For each salesOrderItem group, find the product with the latest update
    const filteredProducts = [];

    Object.keys(groupedBySalesOrderItem).forEach(salesOrderItem => {
      const productsInGroup = groupedBySalesOrderItem[salesOrderItem];

      if (productsInGroup.length === 1) {
        // Only one product for this salesOrderItem, include it
        filteredProducts.push(productsInGroup[0]);
      } else {
        // Multiple products for same salesOrderItem, find the latest one
        // Priority: products with edits > products with latest approved > others

        const productsWithEdits = productsInGroup.filter(p => p.hasEdits);
        if (productsWithEdits.length > 0) {
          // Include products that have edits
          filteredProducts.push(...productsWithEdits);
        } else {
          // Find products with latest approval info
          const productsWithApprovalInfo = productsInGroup.filter(p => p.approvalInfo);

          if (productsWithApprovalInfo.length > 0) {
            // Sort by approval date descending and take the latest
            const sortedByApprovalDate = productsWithApprovalInfo.sort((a, b) =>
              new Date(b.approvalInfo.approvalDate).getTime() - new Date(a.approvalInfo.approvalDate).getTime()
            );
            filteredProducts.push(sortedByApprovalDate[0]);
          } else {
            // No approval info, just take the first one (or implement other logic)
            filteredProducts.push(productsInGroup[0]);
          }
        }
      }
    });

    console.log("Filtered products for exception approval:", filteredProducts);
    return filteredProducts;
  };

  // ALTERNATIVE: More sophisticated filtering based on your specific business rules
  const filterLatestSalesOrderItemsAdvanced = (products: any[]) => {
    // Group by salesOrderItem and materialCode combination
    const productMap = new Map();

    products.forEach(product => {
      const key = `${product.salesOrderItem}-${product.materialCode}`;
      const existingProduct = productMap.get(key);

      if (!existingProduct) {
        // First time seeing this combination
        productMap.set(key, product);
      } else {
        // Decide which one to keep based on your business rules
        // Priority rules:
        // 1. Products with edits
        // 2. Products from main section
        // 3. Products with latest approval
        // 4. Higher quantity (or other criteria)

        const currentHasEdits = product.hasEdits;
        const existingHasEdits = existingProduct.hasEdits;

        if (currentHasEdits && !existingHasEdits) {
          productMap.set(key, product);
        } else if (!currentHasEdits && existingHasEdits) {
          // Keep existing one with edits
        } else if (product.source === 'main_section' && existingProduct.source === 'approval_section') {
          productMap.set(key, product);
        } else if (product.approvalInfo && existingProduct.approvalInfo) {
          // Both have approval info, take the latest
          const currentDate = new Date(product.approvalInfo.approvalDate);
          const existingDate = new Date(existingProduct.approvalInfo.approvalDate);
          if (currentDate > existingDate) {
            productMap.set(key, product);
          }
        } else if (product.approvalInfo && !existingProduct.approvalInfo) {
          productMap.set(key, product);
        }
        // Add more business rules as needed
      }
    });

    return Array.from(productMap.values());
  };
  const handleEditPriceAll = () => {
    setIsPriceEditingMode(true);
    setIsPriceEditMode(true);
    setPricePerWp(true);

    setEditData(prev => {
      if (!prev) return prev;

      const updatedProducts = prev.subOrder.products.map(product => {
        const salesOrderItem = product.salesOrderItem || "000010";
        const canEditPrice = !hasPendingLineItemApprovals() ||
          hasApprovedLineItemForProduct(product.code, salesOrderItem);

        return {
          ...product,
          isEditingPrice: canEditPrice,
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

  const validatePriceChangeReasons = (): boolean => {
    const errors: { [key: string]: string } = {};

    if (editData) {
      editData.subOrder.products.forEach((product, index) => {
        const priceChangedNow =
          editedApprovalPrices[`main-${index}`] !== undefined &&
          editedApprovalPrices[`main-${index}`] !== product.oldPricePerWp;

        if (priceChangedNow && !product.reason?.trim()) {
          errors[`price-${index}`] = "Reason is required for price change";
        }
      });
    }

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

          if (priceChanged && !reason?.trim()) {
            errors[`approval-price-${key}`] = "Reason is required for price change";
          }
        });
      });

    setPriceValidationErrors(prev => ({ ...prev, ...errors }));
    return Object.keys(errors).length === 0;
  };

  const isNonEmptyObject = (obj: any) =>
    obj && typeof obj === "object" && Object.values(obj).some(v => v !== "" && v !== null && v !== undefined);


  const handleCancelAllPrices = () => {
    setIsPriceEditingMode(false);
    setPricePerWp(false);
    setIsPriceEditMode(false);
    setEditData(prev => {
      if (!prev) return prev;

      const updatedProducts = prev.subOrder.products.map(product => ({
        ...product,
        pricePerWp: product.oldPricePerWp || product.pricePerWp,
        editingPrice: undefined,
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

    if (hasPaymentApproval) {
      return isAmountSufficient;
    }

    return true;
  };

  useEffect(() => {
    setLocalApprovals(approvals);
  }, [approvals]);

  const groupedApprovals = approvals
    .filter((a) => (a.requestType === "LINE ITEM" || a.requestType === "PRICE CHANGE" || a.requestType === "LINE ITEM UPDATE") && a.orderSplitId === splitId)
    .sort((a, b) => new Date(b.requestedDate || b.createdAt).getTime() - new Date(a.requestedDate || a.createdAt).getTime())
    .reduce((acc, approval) => {
      approval.details.changedProducts?.forEach((p) => {
        // Create unique key by combining salesOrderItem AND materialCode
        const key = `${p.salesOrderItem || "000010"}-${p.materialCode}`;

        if (!acc[key]) {
          acc[key] = {
            salesOrderItem: p.salesOrderItem || "000010",
            materialCode: p.materialCode,
            approvals: [],
            products: []
          };
        }

        acc[key].approvals.push({
          type: approval.requestType,
          status: approval.status,
          requestedDate: approval.requestedDate || new Date(approval.createdAt).toLocaleDateString(),
          approvalId: approval.id
        });

        // Only add product if it matches the exact salesOrderItem and materialCode
        const existingProductIndex = acc[key].products.findIndex(
          existing => existing.materialCode === p.materialCode && existing.salesOrderItem === p.salesOrderItem
        );

        if (existingProductIndex === -1) {
          acc[key].products.push({
            ...p,
            approvalIndex: acc[key].approvals.length - 1
          });
        } else if (approval.status === "Approved") {
          // Replace with approved version if this approval is approved
          acc[key].products[existingProductIndex] = {
            ...p,
            approvalIndex: acc[key].approvals.length - 1
          };
        }
      });

      return acc;
    }, {} as Record<string, {
      salesOrderItem: string;
      materialCode: string;
      approvals: {
        type: string;
        status: string;
        requestedDate: string;
        approvalId: number;
      }[];
      products: any[];
    }>);
  const approvalGroups = Object.values(groupedApprovals);

  const handleApprovalQuantityChange = (
    groupIndex: number,
    productIndex: number,
    newQuantity: number
  ) => {
    const approval = approvals.find((a, idx) => idx === groupIndex);
    const product = approval?.details?.changedProducts?.[productIndex];

    if (!product) return;

    const key = `${groupIndex}-${productIndex}`;

    // Clear any existing validation errors
    setQuantityValidationErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[`approval-quantity-${key}`];
      return newErrors;
    });

    // Clear line item validation errors
    setLineItemValidationErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[`approval-lineitem-${key}`];
      return newErrors;
    });

    // Update the edited quantity
    setEditedApprovalQuantities(prev => ({
      ...prev,
      [key]: newQuantity
    }));

    // Validate if reason is required for quantity change
    const currentReason = approvalQtyReasons[key];
    const originalQuantity = product.oldQuantity || product.newQuantity;

    if (newQuantity !== originalQuantity && !currentReason?.trim()) {
      setLineItemValidationErrors(prev => ({
        ...prev,
        [`approval-lineitem-${key}`]: "Reason is required for quantity change"
      }));
    }

    console.log("✅ Approval quantity change recorded:", {
      key,
      materialCode: product.materialCode,
      newQuantity,
      originalQuantity
    });
  };

  // Update your useEffect that sets subOrderData
  useEffect(() => {
    if (selectedOrder && splitId) {
      const currentSubOrder = selectedOrder.splitOrders.find((v: any) => v.id === splitId);
      console.log('selectedOrder', selectedOrder);
      console.log('currentSubOrder', currentSubOrder);

      // Store currentSubOrder in state
      setCurrentSubOrder(currentSubOrder);

      if (currentSubOrder) {
        const output = transformOrder(selectedOrder, currentSubOrder, prices);
        setSubOrderData(output);
        setEditData(output);
        const totalQty = output.subOrder.products.reduce((sum, product) => sum + product.quantity, 0);
        setOriginalTotalQuantity(totalQty);
      }
    }
  }, [selectedOrder, splitId]);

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

    const key = relatedProductIndex !== undefined
      ? `${groupIndex}-${productIndex}-${relatedProductIndex}`
      : `${groupIndex}-${productIndex}`;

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

    console.log("✅ Approval price change recorded without modifying main product list");
  };
  const handleApprovalReasonChange = (
    groupIndex: number,
    productIndex: number,
    reason: string,
    relatedProductIndex?: number
  ) => {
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

  const hasApprovedPriceChange = (productCode: string, salesOrderItem: string = "000010"): boolean => {
    const productApprovalGroup = approvalGroups.find(group =>
      group.salesOrderItem === salesOrderItem &&
      group.products.some(p => p.materialCode === productCode)
    );

    return productApprovalGroup?.approvals.some(approval =>
      approval.type === "PRICE CHANGE" && approval.status === "Approved"
    ) || false;
  };

  const hasPendingApprovals = (productCode: string, salesOrderItem: string = "000010"): boolean => {
    const productApprovalGroup = approvalGroups.find(group =>
      group.salesOrderItem === salesOrderItem &&
      group.products.some(p => p.materialCode === productCode)
    );

    return productApprovalGroup?.approvals.some(approval =>
      approval.status === "Pending"
    ) || false;
  };

  // NEW: Function to get display values for product (latest approved or current)
  // UPDATED: Function to get display values for product (latest approved or current)
  const getProductDisplayValues = (product: Product) => {
    const salesOrderItem = product.salesOrderItem || "000010";
    const key = `${product.code}-${salesOrderItem}`;
    const latestValues = getLatestApprovedValues(
      product.code,
      salesOrderItem,
      approvals,
      subOrderData?.subOrder.id || "" // Pass current SO number
    );

    if (latestValues) {
      return {
        quantity: latestValues.quantity,
        pricePerWp: latestValues.pricePerWp,
        totalValue: latestValues.totalValue,
        hasLatestApproved: true,
        approvalInfo: latestValues
      };
    }

    return {
      quantity: product.quantity,
      pricePerWp: product.pricePerWp,
      totalValue: product.totalValue,
      hasLatestApproved: false,
      approvalInfo: null
    };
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
          <h3 className="font-medium text-[#0080F7]">Sub order detail</h3>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <button onClick={handleCancel} className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50">
                  Cancel
                </button>
              </>
            ) : (
              <div className="flex gap-x-2">

                <button
                  onClick={() => {
                    // If there are existing invoices, directly generate without showing popup
                    if (hasExistingProformaInvoice) {
                      handleGenerateProformaInvoice();
                    } else {
                      // If no invoices exist, show the popup to collect PO details
                      setShowProformaPopup(true);
                    }
                  }}
                  className="px-3 py-1 text-sm border rounded text-[#1177FF] border-[#1177FF]"
                >
                  Generate Performa Invoice
                </button>
                <button onClick={handleEdit} className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50">
                  Edit
                </button>
                <button><img src={Redirect} onClick={handleRedirectToProformaInvoices} /></button>
              </div>

            )}
          </div>
        </div>

        {/* Sub Order Details with solid vertical separators */}
        <div className="grid grid-cols-2 md:grid-cols-6 text-sm divide-x divide-gray-300">
          <div className="px-4 py-2">
            <div className="text-[#3D404A] font-normal">So Number</div>
            <div className="text-[#3D404A] font-medium">{subOrderData.subOrder.id || "-"}</div>
          </div>

          <div className="px-4 py-2">
            <div className="text-[#3D404A] font-normal">Customer</div>
            <div className="text-[#3D404A] font-medium">{subOrderData.subOrder.customer}</div>
          </div>

          <div className="px-4 py-2">
            <div className="text-[#3D404A] font-normal">Order date</div>
            <div className="text-[#3D404A] font-medium">
              {subOrderData.subOrder.orderDate}
            </div>
          </div>

          <div className="px-4 py-2">
            <div className="text-[#3D404A] font-normal">Quantity</div>
            <div className="text-[#3D404A] font-medium">{originalTotalQuantity}</div>
          </div>

          <div className="px-4 py-2">
            <div className="text-[#3D404A] font-normal">Total Value</div>
            <div className="text-[#3D404A] font-medium">₹{totalAmount}</div>
          </div>

          <div className="px-4 py-2">
            <div className="text-[#3D404A] font-normal">Expected Delivery</div>
            <div className="text-[#3D404A] font-medium">
              {currentSubOrder?.requestedDeliveryDate || subOrderData?.subOrder?.requestedDeliveryDate ?
                new Date(currentSubOrder?.requestedDeliveryDate || subOrderData.subOrder.requestedDeliveryDate).toLocaleDateString("en-GB").replace(/\//g, "-")
                : "N/A"
              }
            </div>
          </div>
        </div>

        {/* Horizontal dotted line separator between entities */}
        <hr
          className="my-5 border-0"
          style={{
            borderTop: "1px dotted #D0D3D9",
            borderImage:
              "repeating-linear-gradient(to right, #D0D3D9 0, #D0D3D9 16px, transparent 16px, transparent 32px) 1",
          }}
        />

        <h3 className="font-semibold text-[#7D7D7D] mb-4">
          Master Order Detail
        </h3>

        {/* Master Order Details with solid vertical separators */}
        <div className="grid grid-cols-2 md:grid-cols-6 text-sm divide-x divide-gray-300">
          <div className="px-4 py-2">
            <div className="text-[#3D404A] font-normal">Opportunity ID</div>
            <div className="text-[#3D404A] font-medium">{selectedOrder.opportunity?.opportunity_id || ''}</div>
          </div>

          <div className="px-4 py-2">
            <div className="text-[#3D404A] font-normal">Customer</div>
            <div className="text-[#3D404A] font-medium">{subOrderData.masterOrder.customer}</div>
          </div>

          <div className="px-4 py-2">
            <div className="text-[#3D404A] font-normal">Quantity</div>
            <div className="text-[#3D404A] font-medium">{subOrderData.masterOrder.quantity}</div>
          </div>

          <div className="px-4 py-2">
            <div className="text-[#3D404A] font-normal">Sales Person</div>
            <div className="text-[#3D404A] font-medium">{selectedOrder.opportunity.opportunity_owner}</div>
          </div>

          <div className="px-4 py-2">
            <div className="text-[#3D404A] font-normal">Total Value</div>
            <div className="text-[#3D404A] font-medium">₹{masterOrderTotalvalue}</div>
          </div>

          <div className="px-4 py-2">
            <div className="text-[#3D404A] font-normal">CRDD</div>
            <div className="text-[#3D404A] font-medium">
              {subOrderData?.masterOrder?.crdd
                ? new Date(subOrderData.masterOrder.crdd)
                  .toLocaleDateString("en-GB")
                  .replace(/\//g, "-")
                : "N/A"}
            </div>
          </div>
        </div>
      </div>
      {/* Product Details */}
      <div className="bg-[#FFFFFF] p-4 rounded-md shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-[#0080F7]">Product Details</h3>
          {/* NEW: Display latest approved values indicator
            <div className="flex items-center gap-2 text-sm">
            <div className="text-sm text-gray-600">
              Total Quantity:
              <span className={`ml-2 font-semibold ${calculateTotalQuantityWithApprovals() === originalTotalQuantity
                ? 'text-green-600'
                : 'text-red-600'
                }`}>
                {calculateTotalQuantityWithApprovals()} / {originalTotalQuantity} (Original)
              </span>
            </div>
          </div>
           */}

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
                  disabled={lineItemChanged || showCancelLineItem}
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


        <div className="mb-6">
          {Object.entries(
            editData?.subOrder.products.reduce((groups, product) => {
              const key = product.salesOrderItem || "000010";
              if (!groups[key]) {
                groups[key] = [];
              }
              groups[key].push(product);
              return groups;
            }, {} as Record<string, Product[]>)
          ).map(([salesOrderItem, products]) => {
            const approvalGroup = approvalGroups.find(g => g.salesOrderItem === salesOrderItem);

            return (
              <div key={salesOrderItem} className="mb-6">
                {products
                  .filter(p => !p.isNew)
                  .map((product, index) => {
                    const globalIndex = editData?.subOrder.products.findIndex(p => p === product) || 0;
                    const approvalProduct = approvalGroup?.products.find(ap =>
                      ap.materialCode === product.code
                    );

                    const approvalStatus = approvalGroup?.approvals[0]?.status;
                    const approvalType = approvalGroup?.approvals[0]?.type;
                    const hasPendingChanges = approvalStatus === "Pending" && approvalProduct && (
                      approvalProduct.pricePerWp !== product.pricePerWp ||
                      approvalProduct.newQuantity !== product.quantity ||
                      approvalProduct.total !== product.totalValue
                    );

                    // NEW: Get display values (latest approved or current)
                    const displayValues = getProductDisplayValues(product);
                    const hasLatestApproved = displayValues.hasLatestApproved;
                    const approvalInfo = displayValues.approvalInfo;

                    return (
                      <div key={globalIndex} className="grid grid-cols-13 gap-4 text-sm mb-4 p-3 bg-white rounded-lg items-start relative">
                        {/* Material Code */}
                        <div className="col-span-2 pr-4 border-r border-gray-300">
                          <div className="text-[#3D404A] font-normal">Material Code</div>
                          <div className="text-blue-600 underline cursor-pointer" onClick={() => navigateToBom(product.code)}>
                            {selectedOrder.lineItems[0].material_code}

                          </div>
                        </div>

                        {/* Material Descritpion */}
                        <div className="col-span-3 pr-4 border-r border-gray-300">
                          <div className="text-[#3D404A] font-normal">Material Description</div>
                          <div>{selectedOrder.lineItems[0].material_description}</div>
                        </div>

                        {/* Watt Peak */}
                        <div className="col-span-1.5 pr-4 border-r border-gray-300">
                          <div className="text-[#3D404A] font-normal">Watt Peak</div>
                          <div>{selectedOrder.lineItems[0].wattPeak}</div>
                        </div>

                        {/* Quantity - UPDATED: Show latest approved values */}
                        <div className="col-span-1 pr-4 border-r border-gray-300">
                          <div className="text-[#3D404A] font-normal">Quantity</div>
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
                                disabled={approvalStatus === "Pending"}
                              />
                              {approvalStatus === "Pending" && (
                                <div className="text-xs text-gray-500 mt-1">
                                  Quantity cannot be edited - pending approval
                                </div>
                              )}
                            </div>
                          ) : (
                            <div>
                              {hasPendingChanges ? (
                                <div className="space-y-1">
                                  <div className="text-xs text-gray-500">

                                  </div>
                                  <div>
                                    {approvalProduct.newQuantity}
                                  </div>
                                </div>
                              ) : hasLatestApproved ? (
                                <div className="space-y-1">
                                  <div className="text-grey-600 font-medium">
                                    {displayValues.quantity}
                                  </div>

                                </div>
                              ) : (
                                <div>{product.quantity}</div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Quantity in Watt - UPDATED: Show latest approved values */}
                        <div className="col-span-2 pr-4 border-r border-gray-300">
                          <div className="text-[#3D404A] font-normal">Quantity(W)</div>
                          <div>
                            {(() => {
                              let displayQuantity = displayValues.quantity;
                              const totalKw = selectedOrder.lineItems[0].wattPeak * displayQuantity;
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

                        {isEditing && (
                          <div className="col-span-1 pr-4 border-r border-gray-300">
                            <div className="text-[#3D404A] font-normal">Min Price Per WP</div>
                            <div className="text-gray-600 font-medium">
                              {product.originalWp}
                            </div>
                          </div>
                        )}

                        {/* Price Per Wp - UPDATED: Show latest approved values 
                        <div className="col-span-2 pr-4 border-r border-gray-300">
                          <div className="text-[#3D404A] font-normal"> {isPriceEditingMode ? "Enter New Price" : "Sales Price Per Wp"}</div>
                          {isPriceEditingMode ? (
                            <div className="space-y-1">
                              <input
                                type="number"
                                  value={isPriceEditingMode ? "" : product.pricePerWp || ""}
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
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              {hasPendingChanges ? (
                                <div className="space-y-1">
                                  <div className="text-xs text-gray-500">

                                  </div>
                                  <div className="text-gray-600 font-medium">
                                    {approvalProduct.pricePerWp}
                                  </div>
                                </div>
                              ) : hasLatestApproved ? (
                                <div className="space-y-1">
                                  <div className="text-grey-600 font-medium">
                                    {displayValues.pricePerWp}
                                  </div>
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
                        </div>*/}

                        <div className="col-span-2 pr-4 border-r border-gray-300">
                          <div className="text-[#3D404A] font-normal">
                            {isPriceEditingMode ? "Enter New Price" : "Sales Price Per Wp"}
                          </div>
                          {isPriceEditingMode ? (
                            <div className="space-y-1">
                              <input
                                type="number"
                                value={product.editingPrice !== undefined ? product.editingPrice : ""}
                                onChange={(e) => {
                                  const value = e.target.value === "" ? "" : Number(e.target.value);
                                  handleInputChange("subOrder", `products.${globalIndex}.editingPrice`, value);
                                }}
                                onBlur={(e) => {
                                  // When user leaves the field, update the actual pricePerWp if there's a value
                                  if (e.target.value !== "" && !isNaN(Number(e.target.value))) {
                                    handleInputChange("subOrder", `products.${globalIndex}.pricePerWp`, Number(e.target.value));
                                  }
                                }}
                                className="border rounded p-1 w-full"
                                disabled={hasPendingApprovals(product.code, product.salesOrderItem || "000010") &&
                                  !hasApprovedPriceChange(product.code, product.salesOrderItem || "000010")}
                                placeholder="Enter new price"
                              />
                              {hasPendingApprovals(product.code, product.salesOrderItem || "000010") &&
                                !hasApprovedPriceChange(product.code, product.salesOrderItem || "000010") && (
                                  <div className="text-xs text-red-500 mt-1">
                                    Price editing disabled - pending approvals exist
                                  </div>
                                )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              {hasPendingChanges ? (
                                <div className="space-y-1">
                                  <div className="text-gray-600 font-medium">
                                    {approvalProduct.pricePerWp}
                                  </div>
                                </div>
                              ) : hasLatestApproved ? (
                                <div className="space-y-1">
                                  <div className="text-grey-600 font-medium">
                                    {displayValues.pricePerWp}
                                  </div>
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


                        {/* Reason - UPDATED: Show latest approved reason */}
                        <div>
                          {isPriceEditingMode ? (
                            <div className="w-[100px] border-r border-gray-300 pr-6 space-y-2">
                              <input
                                type="text"
                                value={product.reason || ""}
                                onChange={(e) => handleInputChange("subOrder", `products.${globalIndex}.reason`, e.target.value)}
                                className="border rounded p-1 w-full"
                                placeholder="Reason for change"
                              />
                            </div>
                          ) : (hasPendingChanges || hasLatestApproved) && (approvalProduct?.reason || approvalInfo?.reason) ? (
                            <div className="space-y-2">
                              {/*<div className="text-gray-500 text-xs">
                                {hasLatestApproved ? 'Approval Reason' : 'Pending Reason'}
                              </div>
                              <div className="text-xs text-gray-600 p-1 rounded bg-gray-50">
                                {hasLatestApproved ? approvalInfo?.reason : approvalProduct?.reason}
                                {hasLatestApproved && (
                                  <div className="text-green-500 text-xs mt-1">
                                    ✓ {approvalInfo?.approvalType} - {new Date(approvalInfo!.approvalDate).toLocaleDateString()}
                                  </div>
                                )}
                              </div> */}
                            </div>
                          ) : null}

                          {editingLineItemIndex === globalIndex && (
                            <div className="mt-2">
                              <input
                                type="text"
                                value={product.reason || ""}
                                onChange={(e) => handleInputChange("subOrder", `products.${globalIndex}.reason`, e.target.value)}
                                placeholder=" "
                                className={`border rounded p-1 w-20 text-xs ${lineItemValidationErrors[`lineitem-${globalIndex}`] ? 'border-red-500' : ''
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
                      </div>
                    );
                  })}
              </div>

            );
          })}
        </div>

        <hr
          className="my-5 border-0"
          style={{
            borderTop: "1px dotted #D0D3D9",
            borderImage:
              "repeating-linear-gradient(to right, #D0D3D9 0, #D0D3D9 16px, transparent 16px, transparent 32px) 1",
          }}
        />




        {showLineItemInputs &&
          editData?.subOrder.products
            .filter((p) => !p.isRemoved && p.isNew)
            .map((product, index) => {
              const globalIndex = editData.subOrder.products.findIndex((p) => p === product);
              const isDropdownOpen = materialDropdownOpen === globalIndex;

              return (
                <div key={globalIndex}>
                  {/* === Product Entry Block === */}
                  <div className="relative grid grid-cols-13 gap-4 text-sm mb-4 p-4 rounded-md bg-white items-start">
                    {/* Material Code Dropdown */}
                    <div className="col-span-2 pr-4 border-r border-gray-300">
                      <div className="relative material-dropdown-container">
                        <input
                          type="text"
                          value={isDropdownOpen ? materialSearch : product.code}
                          onChange={(e) => {
                            if (isDropdownOpen) {
                              setMaterialSearch(e.target.value);
                            } else {
                              handleInputChange("subOrder", `products.${globalIndex}.code`, e.target.value);
                            }
                          }}
                          onFocus={() => {
                            setMaterialDropdownOpen(globalIndex);
                            setMaterialSearch("");
                            setFilteredMaterials(getFilteredMaterials(""));
                          }}
                          placeholder="Select Code"
                          className="border rounded p-2 w-full pr-8 leading-tight"
                        />

                        {/* Dropdown Arrow */}
                        <div className="absolute right-2 top-1/2 transform -translate-y-1/2 pointer-events-none">
                          <svg
                            className={`w-4 h-4 text-gray-500 transition-transform ${isDropdownOpen ? "rotate-180" : ""
                              }`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>

                        {isDropdownOpen && (
                          <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                            {filteredMaterials.length > 0 ? (
                              filteredMaterials.map((material) => (
                                <div
                                  key={material.material}
                                  className="px-3 py-2 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                                  onClick={() => handleMaterialSelect(globalIndex, material.material)}
                                >
                                  <div className="font-medium text-sm">{material.material}</div>
                                </div>
                              ))
                            ) : (
                              <div className="px-3 py-2 text-sm text-gray-500">
                                No materials found for "{materialSearch}"
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Material Description */}
                    <div className="col-span-3 pr-4 border-r border-gray-300">
                      <div className="min-h-[42px] flex items-center">{product.name}</div>
                    </div>

                    {/* Watt Peak */}
                    <div className="col-span-1 pr-4 border-r border-gray-300">
                      <div className="min-h-[42px] flex items-center">{product.wattPeak}</div>
                    </div>

                    {/* Quantity */}
                    <div className="col-span-1 pr-4 border-r border-gray-300">
                      <input
                        type="number"
                        value={product.quantity || " "}
                        placeholder="Enter Quantity"
                        onChange={(e) => {
                          const newQuantity = Number(e.target.value);
                          handleInputChange("subOrder", `products.${globalIndex}.quantity`, newQuantity);
                          if (newQuantity !== product.oldQuantity) setEditingLineItemIndex(globalIndex);
                        }}
                        className="border rounded p-2 w-full bg-[#F2F2F2]"
                      />
                    </div>

                    {/* Quantity in Watt */}
                    <div className="col-span-2 pr-4 border-r border-gray-300">
                      <div className="min-h-[42px] flex items-center">
                        {(() => {
                          const totalKw = Number(product.wattPeak) * Number(product.quantity);

                          // ✅ Show empty if wattPeak or quantity is missing/zero
                          if (!product.wattPeak || !product.quantity || totalKw === 0) return "";

                          if (totalKw >= 1_000_000) return `${(totalKw / 1_000_000).toFixed(2)} MW`;
                          if (totalKw >= 1_000) return `${(totalKw / 1_000).toFixed(2)} kW`;
                          return `${totalKw} W`;
                        })()}
                      </div>
                    </div>

                    <div className="col-span-1 pr-4 border-r border-gray-300">
                      <div className="min-h-[42px] flex items-center text-gray-600 font-medium">
                        {product.originalWp || "0"}
                      </div>
                    </div>

                    {/* Price Per Wp */}
                    <div className="col-span-1 pr-4 border-r border-gray-300">
                      <input
                        type="number"
                        value={product.pricePerWp || " "}
                        placeholder="Enter value"
                        onChange={(e) =>
                          handleNewLineItemPriceChange(globalIndex, Number(e.target.value))
                        }
                        className={`border rounded bg-[#FBFBFB] p-2 w-full ${priceValidationErrors[`price-${globalIndex}`] ? "border-red-500" : ""
                          }`}
                      />
                      {priceValidationErrors[`price-${globalIndex}`] && (
                        <div className="text-red-500 text-xs mt-1">
                          {priceValidationErrors[`price-${globalIndex}`]}
                        </div>
                      )}
                    </div>

                    {/* Reason */}
                    <div className="col-span-2 pr-4">
                      {(pricePerWp || product.isNew) && (
                        <div className="space-y-1">
                          <input
                            type="text"
                            value={product.reason || ""}
                            onChange={(e) =>
                              handleInputChange("subOrder", `products.${globalIndex}.reason`, e.target.value)
                            }
                            className={`border rounded p-2 w-full ${lineItemValidationErrors[`newlineitem-${globalIndex}`] ||
                              priceValidationErrors[`price-${globalIndex}`]
                              ? "border-red-500"
                              : ""
                              }`}
                            placeholder="Reason for change"
                          />
                        </div>
                      )}
                    </div>

                    {/* Delete Button - Positioned absolutely at right corner */}
                    {product.isNew && (
                      <div className="absolute -right-2 -top-2">
                        <img
                          src={Delete}
                          alt="Delete"
                          className="w-8 h-8 cursor-pointer hover:opacity-70 transition-opacity"
                          onClick={() => handleRemoveLineItem(globalIndex)}
                        />
                      </div>
                    )}
                  </div>

                  {/* === Dotted Line Separator === */}
                  <hr
                    className="my-5 border-0"
                    style={{
                      borderTop: "1px dotted #D0D3D9",
                      borderImage:
                        "repeating-linear-gradient(to right, #D0D3D9 0, #D0D3D9 16px, transparent 16px, transparent 32px) 1",
                    }}
                  />
                </div>
              );
            })}

        {/* Approval Groups - UPDATED: Show latest approved values in approval section */}
        {approvalsLoading ? (
          <div className="text-sm text-gray-500 mt-4">Loading approvals...</div>
        ) : (
          approvalGroups.map((group, groupIndex) => {
            if (group.salesOrderItem === "000010") return null;

            const uniqueProducts = group.products.reduce((acc, product) => {
              if (!acc.find(p => p.materialCode === product.materialCode)) {
                acc.push(product);
              }
              const existsInMain = editData?.subOrder.products.some(
                mainProduct =>
                  mainProduct.code === product.materialCode &&
                  String(mainProduct.salesOrderItem) === String(product.salesOrderItem) &&
                  !mainProduct.isNew
              );

              if (!existsInMain && !acc.find(p => p.materialCode === product.materialCode)) {
                acc.push(product);
              }
              return acc;
            }, []);

            return (
              <div key={groupIndex} className="mb-4 bg-white rounded-md ">

                <div className="p-4">
                  {uniqueProducts.map((p, productIndex) => {
                    const approvalStatus = group.approvals[0]?.status;
                    const isApproved = approvalStatus === "Approved";
                    const isPending = approvalStatus === "Pending";

                    // NEW: Get latest approved values for this product in approval section
                    const latestApprovedValues = getLatestApprovedValues(
                      p.materialCode,
                      p.salesOrderItem,
                      approvals,
                      subOrderData?.subOrder.id || "" // Pass current SO number
                    );

                    const relatedProducts = group.products.filter(
                      product => product.materialCode === p.materialCode
                    );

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
                        <div className="grid grid-cols-13 gap-4 text-sm mb-4 p-3 bg-white rounded items-start">
                          {/* Material Code */}
                          <div className="col-span-2 pr-4 border-r border-gray-300">

                            <div
                              className="text-blue-600 underline cursor-pointer"
                              onClick={() => navigateToBom(p.materialCode)}
                            >
                              {p.materialCode}
                            </div>
                          </div>

                          {/* Material Description */}
                          <div className="col-span-3 pr-4 border-r border-gray-300">

                            <div>{p.materialDescription}</div>
                          </div>

                          {/* Watt Peak */}
                          <div className="col-span-1 pr-4 border-r border-gray-300">

                            <div>{p.wattPeak}</div>
                          </div>

                          {/* Quantity Field - UPDATED: Show latest approved values 
                          <div className="col-span-1 pr-4 border-r border-gray-300">

                            {showLineItemInputs ? (
                              <div className="space-y-2">

                                <input
                                  type="number"
                                  value={editedApprovalQuantities[`${groupIndex}-${productIndex}`] ?? p.newQuantity}
                                  onChange={(e) => {
                                    const newValue = Number(e.target.value);
                                    handleApprovalQuantityChange(groupIndex, productIndex, newValue);
                                  }}
                                  placeholder="New Quantity"
                                  className="border rounded p-1 w-full"
                                  min="0"
                                  disabled={approvalStatus === "Pending"}
                                />
                                {approvalStatus === "Pending" && (
                                  <div className="text-xs text-gray-500">
                                    Quantity cannot be edited - pending approval
                                  </div>
                                )}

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
                                ) : isApproved && latestApprovedValues ? (
                                  <div className="space-y-1">
                                    <div className="text-grey-600 font-medium">
                                      {latestApprovedValues.quantity}

                                    </div>
                                  </div>
                                ) : (
                                  <div className="mb-1">
                                    <span className="font-medium text-grey-600">{p.newQuantity}</span>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>*/}

                          <div className="col-span-1 pr-4 border-r border-gray-300">

                            {showLineItemInputs ? (
                              <div className="space-y-2">

                                <input
                                  type="number"
                                  value={editedApprovalQuantities[`${groupIndex}-${productIndex}`] ?? p.newQuantity}
                                  onChange={(e) => {
                                    const newValue = Number(e.target.value);
                                    handleApprovalQuantityChange(groupIndex, productIndex, newValue);
                                  }}
                                  placeholder="New Quantity"
                                  className="border rounded p-1 w-full"
                                  min="0"
                                  disabled={approvalStatus === "Pending"}
                                />
                                {approvalStatus === "Pending" && (
                                  <div className="text-xs text-gray-500">
                                    Quantity cannot be edited - pending approval
                                  </div>
                                )}

                                <div className="mt-2">

                                  {/*   <input
                                    type="text"
                                    value={approvalQtyReasons[`${groupIndex}-${productIndex}`] ?? ""}
                                    onChange={(e) => handleApprovalQtyReasonChange(groupIndex, productIndex, e.target.value)}
                                    placeholder="Reason for quantity change"
                                    className={`border rounded p-1 w-full text-xs ${lineItemValidationErrors[`approval-lineitem-${groupIndex}-${productIndex}`] ? 'border-red-500' : ''
                                      }`}
                                  />{lineItemValidationErrors[`approval-lineitem-${groupIndex}-${productIndex}`] && (
                                    <div className="text-red-500 text-xs mt-1">
                                      {lineItemValidationErrors[`approval-lineitem-${groupIndex}-${productIndex}`]}
                                    </div>
                                  )} */}
                                </div>
                              </div>
                            ) : (
                              <div>
                                {isPending ? (
                                  <div className="space-y-1">
                                    <div className="text-xs text-gray-500">

                                    </div>
                                    <div className="text-gray-600 font-medium">
                                      {p.newQuantity}
                                    </div>
                                  </div>
                                ) : isApproved && latestApprovedValues ? (
                                  <div className="space-y-1">
                                    <div className="text-grey-600 font-medium">
                                      {latestApprovedValues.quantity}
                                    </div>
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
                          <div className="col-span-2 pr-4 border-r border-gray-300">

                            <div>
                              {(() => {
                                const displayQuantity = latestApprovedValues?.quantity || p.newQuantity;
                                const totalW = p.wattPeak * displayQuantity;
                                if (totalW >= 1_000_000) return `${(totalW / 1_000_000).toFixed(2)} MW`;
                                if (totalW >= 1000) return `${(totalW / 1000).toFixed(2)} kW`;
                                return `${totalW} W`;
                              })()}

                            </div>
                          </div>

                          {isEditing && (<div className="col-span-1 pr-4 border-r border-gray-300">
                            <div className="text-gray-600 font-medium">
                              {p.originalWp || p.oldPricePerWp || "0"}
                            </div>
                          </div>)
                          }

                          {/* Price Per Wp - UPDATED: Show latest approved values */}
                          <div className="col-span-2 pr-4 border-r border-gray-300">
                            {hasDifferingPrice ? (
                              <div className="space-y-1">
                                {relatedProducts.map((product, idx) => {
                                  const uniqueKey = `${groupIndex}-${productIndex}-${idx}`;

                                  // Get the original price for validation (last approved price)
                                  const originalPrice = product.oldPricePerWp || product.pricePerWp;

                                  return (
                                    <div key={uniqueKey}>
                                      {isPriceEditingMode ? (
                                        <div className="mb-2">
                                          <div className="text-xs text-gray-500 mb-1">
                                            {group.approvals[product.approvalIndex]?.type.split('_').join(' ')}
                                          </div>
                                          <input
                                            type="number"
                                            value={editedApprovalPrices[uniqueKey] !== undefined ? editedApprovalPrices[uniqueKey] : ""}
                                            onChange={(e) => {
                                              const value = e.target.value === "" ? "" : Number(e.target.value);
                                              setEditedApprovalPrices(prev => ({
                                                ...prev,
                                                [uniqueKey]: value
                                              }));

                                              // Real-time validation
                                              if (value !== "" && !isNaN(Number(value)) && Number(value) < originalPrice) {
                                                setPriceValidationErrors(prev => ({
                                                  ...prev,
                                                  [`approval-${uniqueKey}`]: `Price cannot be less than ${originalPrice}`
                                                }));
                                              } else {
                                                setPriceValidationErrors(prev => {
                                                  const newErrors = { ...prev };
                                                  delete newErrors[`approval-${uniqueKey}`];
                                                  return newErrors;
                                                });
                                              }

                                              // Reason validation
                                              if (value !== "" && Number(value) !== originalPrice && !approvalReasons[uniqueKey]?.trim()) {
                                                setPriceValidationErrors(prev => ({
                                                  ...prev,
                                                  [`approval-price-${uniqueKey}`]: "Reason is required for price change"
                                                }));
                                              } else {
                                                setPriceValidationErrors(prev => {
                                                  const newErrors = { ...prev };
                                                  delete newErrors[`approval-price-${uniqueKey}`];
                                                  return newErrors;
                                                });
                                              }
                                            }}
                                            onBlur={(e) => {
                                              // Final validation when user leaves the field
                                              if (e.target.value !== "" && !isNaN(Number(e.target.value))) {
                                                const finalValue = Number(e.target.value);
                                                setEditedApprovalPrices(prev => ({
                                                  ...prev,
                                                  [uniqueKey]: finalValue
                                                }));

                                                if (finalValue < originalPrice) {
                                                  setPriceValidationErrors(prev => ({
                                                    ...prev,
                                                    [`approval-${uniqueKey}`]: `Price cannot be less than ${originalPrice}`
                                                  }));
                                                }
                                              }
                                            }}
                                            className={`border rounded p-1 w-full text-sm ${priceValidationErrors[`approval-${uniqueKey}`] ? 'border-red-500' : ''}`}
                                            disabled={hasPendingLineItemApprovals() && group.approvals[0]?.status !== "Approved"}
                                            placeholder="Enter new price"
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

                                          <div className="mt-2">
                                            <input
                                              type="text"
                                              value={approvalReasons[uniqueKey] ?? ""}
                                              onChange={(e) => {
                                                handleApprovalReasonChange(groupIndex, productIndex, e.target.value, idx);

                                                // Clear reason validation error when user starts typing
                                                if (e.target.value.trim()) {
                                                  setPriceValidationErrors(prev => {
                                                    const newErrors = { ...prev };
                                                    delete newErrors[`approval-price-${uniqueKey}`];
                                                    return newErrors;
                                                  });
                                                }
                                              }}
                                              className={`border rounded p-1 w-full text-xs ${priceValidationErrors[`approval-price-${uniqueKey}`] ? 'border-red-500' : ''}`}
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
                                              <div className="text-gray-600 font-medium">
                                                {product.pricePerWp}
                                              </div>
                                            </div>
                                          ) : isApproved && latestApprovedValues ? (
                                            <div className="space-y-1">
                                              <div className="text-grey-600 font-medium">
                                                {latestApprovedValues.pricePerWp}
                                              </div>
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
                                      value={editedApprovalPrices[`${groupIndex}-${productIndex}`] !== undefined ? editedApprovalPrices[`${groupIndex}-${productIndex}`] : ""}
                                      onChange={(e) => {
                                        const value = e.target.value === "" ? "" : Number(e.target.value);
                                        setEditedApprovalPrices(prev => ({
                                          ...prev,
                                          [`${groupIndex}-${productIndex}`]: value
                                        }));

                                        // Get the original price for this product
                                        const originalPrice = p.oldPricePerWp || p.pricePerWp;

                                        // Real-time validation
                                        if (value !== "" && !isNaN(Number(value)) && Number(value) < originalPrice) {
                                          setPriceValidationErrors(prev => ({
                                            ...prev,
                                            [`approval-${groupIndex}-${productIndex}`]: `Price cannot be less than ${originalPrice}`
                                          }));
                                        } else {
                                          setPriceValidationErrors(prev => {
                                            const newErrors = { ...prev };
                                            delete newErrors[`approval-${groupIndex}-${productIndex}`];
                                            return newErrors;
                                          });
                                        }

                                        // Reason validation
                                        if (value !== "" && Number(value) !== originalPrice && !approvalReasons[`${groupIndex}-${productIndex}`]?.trim()) {
                                          setPriceValidationErrors(prev => ({
                                            ...prev,
                                            [`approval-price-${groupIndex}-${productIndex}`]: "Reason is required for price change"
                                          }));
                                        } else {
                                          setPriceValidationErrors(prev => {
                                            const newErrors = { ...prev };
                                            delete newErrors[`approval-price-${groupIndex}-${productIndex}`];
                                            return newErrors;
                                          });
                                        }
                                      }}
                                      onBlur={(e) => {
                                        if (e.target.value !== "" && !isNaN(Number(e.target.value))) {
                                          const finalValue = Number(e.target.value);
                                          setEditedApprovalPrices(prev => ({
                                            ...prev,
                                            [`${groupIndex}-${productIndex}`]: finalValue
                                          }));

                                          const originalPrice = p.oldPricePerWp || p.pricePerWp;
                                          if (finalValue < originalPrice) {
                                            setPriceValidationErrors(prev => ({
                                              ...prev,
                                              [`approval-${groupIndex}-${productIndex}`]: `Price cannot be less than ${originalPrice}`
                                            }));
                                          }
                                        }
                                      }}
                                      className={`border rounded p-1 w-full ${priceValidationErrors[`approval-${groupIndex}-${productIndex}`] ? 'border-red-500' : ''}`}
                                      placeholder="Enter new price"
                                    />
                                    {priceValidationErrors[`approval-${groupIndex}-${productIndex}`] && (
                                      <div className="text-red-500 text-xs mt-1">
                                        {priceValidationErrors[`approval-${groupIndex}-${productIndex}`]}
                                      </div>
                                    )}


                                  </div>
                                ) : (
                                  <div>
                                    {isPending ? (
                                      <div className="space-y-1">
                                        <div className="text-xs text-gray-500">
                                          {/* Optional: Show original price */}
                                        </div>
                                        <div className="text-gray-600 font-medium">
                                          {p.pricePerWp}
                                        </div>
                                      </div>
                                    ) : isApproved && latestApprovedValues ? (
                                      <div className="space-y-1">
                                        <div className="text-grey-600 font-medium">
                                          {latestApprovedValues.pricePerWp}
                                        </div>
                                      </div>
                                    ) : (
                                      <div>{p.pricePerWp}</div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Reason - UPDATED: Show latest approved reason */}
                          {showLineItemInputs && (
                            <div className="mt-2">
                              {lineItemValidationErrors[`approval-quantity-${groupIndex}-${productIndex}`] && (
                                <div className="text-red-500 text-xs mt-1">
                                  {lineItemValidationErrors[`approval-quantity-${groupIndex}-${productIndex}`]}
                                </div>
                              )}

                              {/* Reason Input */}
                              <input
                                type="text"
                                value={approvalQtyReasons[`${groupIndex}-${productIndex}`] ?? ""}
                                onChange={(e) =>
                                  handleApprovalQtyReasonChange(groupIndex, productIndex, e.target.value)
                                }
                                placeholder="Reason for quantity change"
                                className={`border rounded p-1 w-full text-xs mt-2 ${lineItemValidationErrors[`approval-lineitem-${groupIndex}-${productIndex}`]
                                  ? "border-red-500"
                                  : ""
                                  }`}
                              />
                            </div>
                          )}


                          <div className="w-[100px] pr-4 border-r border-gray-300">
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
                                            value={approvalReasons[`${groupIndex}-${productIndex}`] ?? ""}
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
                                    value={approvalReasons[`${groupIndex}-${productIndex}`] ?? ""}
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
                                  <div>


                                  </div>
                                )}
                              </div>
                            )}
                          </div>


                        </div>
                        <hr
                          className="my-5 border-0"
                          style={{
                            borderTop: "1px dotted #D0D3D9",
                            borderImage:
                              "repeating-linear-gradient(to right, #D0D3D9 0, #D0D3D9 16px, transparent 16px, transparent 32px) 1",
                          }}
                        />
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
          <h3 className="font-medium text-[#0080F7]">Delivery Details</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          {/* Incoterm Dropdown */}
          <div>
            <div className="text-[#3D404A] font-normal mb-2">Incoterm</div>
            <div>
              {isEditing ? (
                <Dropdown
                  options={INCOTERMS_OPTIONS}
                  value={deliveryChanges.incoterm !== undefined ? deliveryChanges.incoterm : (getLatestApprovedDeliveryValues()?.incoterm || subOrderData.delivery.incoterm)}
                  onChange={(value) => handleDeliveryInputChange('incoterm', value)}
                  placeholder="Select Incoterm"
                  disabled={hasPendingDeliveryApproval()}
                  searchable={true}
                />
              ) : (
                <div className="p-2 border border-transparent">
                  {getLatestApprovedDeliveryValues()?.incoterm || subOrderData.delivery.incoterm}
                </div>
              )}
              {deliveryValidationErrors.incoterm && (
                <div className="text-red-500 text-xs mt-1">{deliveryValidationErrors.incoterm}</div>
              )}
            </div>
          </div>

          {/* Ship From Dropdown */}
          <div>
            <div className="text-[#3D404A] font-normal mb-2">Ship From</div>
            <div>
              {isEditing ? (
                <Dropdown
                  options={SHIP_FROM_OPTIONS}
                  value={deliveryChanges.shipFrom !== undefined ? deliveryChanges.shipFrom : (getLatestApprovedDeliveryValues()?.shipFrom || subOrderData.delivery.shipFrom)}
                  onChange={(value) => handleDeliveryInputChange('shipFrom', value)}
                  placeholder="Select Ship From"
                  disabled={hasPendingDeliveryApproval()}
                  searchable={true}
                />
              ) : (
                <div className="p-2 border border-transparent">
                  {SHIP_FROM_OPTIONS.find(opt => opt.value === (getLatestApprovedDeliveryValues()?.shipFrom || subOrderData.delivery.shipFrom))?.label ||
                    getLatestApprovedDeliveryValues()?.shipFrom || subOrderData.delivery.shipFrom}
                </div>
              )}
              {deliveryValidationErrors.shipFrom && (
                <div className="text-red-500 text-xs mt-1">{deliveryValidationErrors.shipFrom}</div>
              )}
            </div>
          </div>

          {/* Ship To Dropdow */}
          <div>
            <div className="text-[#3D404A] font-normal mb-2">Ship To</div>
            <div>
              {isEditing ? (
                <MultiLineSelect
                  options={shipToOptions}
                  value={deliveryChanges.shipTo !== undefined ? deliveryChanges.shipTo : (getLatestApprovedDeliveryValues()?.shipTo || subOrderData.delivery.shipTo)}
                  onChange={(value) => handleDeliveryInputChange('shipTo', value)}
                  placeholder={loadingShipTo ? "Loading..." : "Select Ship To"}
                  disabled={hasPendingDeliveryApproval() || loadingShipTo}
                />
              ) : (
                <div className="p-2 border border-transparent">
                  <div>{getLatestApprovedDeliveryValues()?.shipTo || subOrderData.delivery.shipTo}</div>
                  <div className="text-xs text-gray-600 mt-1">
                    {currentSubOrder?.accountInfo?.shipToFullAddress}
                  </div>
                </div>
              )}
              {deliveryValidationErrors.shipTo && (
                <div className="text-red-500 text-xs mt-1">{deliveryValidationErrors.shipTo}</div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Dispatch Orders Section */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-[#0080F7]">Dispatch Orders</h3>
          <button
            onClick={refreshDispatchOrders}
            className="px-3 py-1 text-sm border rounded text-gray-600 hover:bg-gray-50"
            disabled={loadingDispatchOrders}
          >
            {loadingDispatchOrders ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {loadingDispatchOrders ? (
          <div className="text-center py-4">
            <svg className="animate-spin h-6 w-6 text-blue-600 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
            </svg>
            <p className="text-sm text-gray-500 mt-2">Loading dispatch orders...</p>
          </div>
        ) : dispatchOrders?.length === 0 ? (
          <div className="text-center py-6 text-gray-500">
            No dispatch orders created yet
          </div>
        ) : (
          <div className="space-y-4">
            {dispatchOrders?.map((order) => (
              <div key={order.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-[#3D404A] font-normal">Dispatch Order No</div>
                    <div className="text-[#3D404A] font-medium">{order.dispatchOrderNo}</div>
                  </div>

                  <div>
                    <div className="text-[#3D404A] font-normal">Quantity</div>
                    <div className="text-[#3D404A] font-medium">{order.quantity}</div>
                  </div>

                  <div>
                    <div className="text-[#3D404A] font-normal">Created Date</div>
                    <div className="text-[#3D404A] font-medium">
                      {new Date(order.createdAt).toLocaleDateString('en-GB')}
                    </div>
                  </div>

                  <div>
                    <div className="text-[#3D404A] font-normal">Status</div>
                    <div className="text-[#3D404A] font-medium text-green-600">Created</div>
                  </div>
                </div>

                {/* Display dispatch details if available */}
                {order.details && order.details.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="text-[#3D404A] font-normal mb-2">Dispatch Details:</div>
                    {order.details.map((detail, index) => (
                      <div key={index} className="text-xs text-gray-600 bg-gray-50 p-2 rounded mb-1">
                        {detail.type === 'MULTIPLE_ITEMS' ? (
                          <div>
                            <strong>Multiple Items Dispatch</strong>
                            <div>Total Quantity: {detail.totalQuantity}</div>
                            <div>Shipment Route: {detail.shipmentRoute}</div>
                            {detail.lineItems && (
                              <div className="mt-1">
                                Line Items:
                                <ul className="list-disc list-inside ml-2">
                                  {detail.lineItems.map((item, itemIndex) => (
                                    <li key={itemIndex}>
                                      {item.materialCode} - {item.quantity} units
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <strong>Full Order Dispatch</strong>
                            <div>Total Quantity: {detail.totalQuantity}</div>
                            <div>Shipment Route: {detail.shipmentRoute}</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment Details */}
      <div className="bg-white p-4 rounded-md shadow-sm">
        <h3 className="font-medium text-[#0080F7] mb-4">Payment Details</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-sm">
          <div>
            <div className="text-[#3D404A] font-normal">Payment Term</div>
            <div>{subOrderData.payment.term}</div>
          </div>
          <div>
            <div className="text-[#3D404A] font-normal">Billed To</div>
            <div>{subOrderData.payment.billedTo}</div>
            <div>{currentSubOrder.accountInfo?.shipToFullAddress}</div>
          </div>

          <div className="py-1">
            <div className="text-[#3D404A] font-normal">Credit Balance</div>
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
              className="cursor-pointer px-4 py-2 rounded-md font-medium flex flex-col items-center justify-between  h-24 hover:bg-blue-50"
            >
              {/* Top text */}
              <span className="text-[#1177FF] text-center">
                {uploading ? "Extracting..." : "Drag & Drop"}
              </span>

              {/* Optional "Or" text */}
              <p className="text-gray-500 mt-2">Or</p>

              {/* Bottom horizontal section */}
              <div className="flex items-center gap-2 mt-auto">
                <span className="text-[#1177FF] text-sm">Upload document</span>
                <img src={Upload} alt="Upload" className="w-2 h-2" />
              </div>
            </label>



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
                    <span className="text-[#3D404A] font-normal">Payment Type</span>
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
                    <span className="text-[#3D404A] font-normal">LC Number</span>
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
                    <span className="text-[#3D404A] font-normal">Date of Issue</span>
                    {isEditingExtracted ? (
                      <input
                        type="date"
                        value={editExtractedData?.dateOfIssue || ""}
                        onChange={(e) => handleExtractedChange("dateOfIssue", e.target.value)}
                        className="border rounded p-1 w-40 text-right"
                      />
                    ) : (
                      <span>
                        {editExtractedData?.dateOfIssue
                          ? new Date(editExtractedData.dateOfIssue).toLocaleDateString('en-GB')
                          : '—'}
                      </span>

                    )}
                  </div>
                </div>

                <div className="w-px bg-gray-300"></div>

                <div className="flex-1 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[#3D404A] font-normal">Amount</span>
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
                    <span className="text-[#3D404A] font-normal">Latest Shipment Date</span>
                    {isEditingExtracted ? (
                      <input
                        type="date"
                        value={editExtractedData?.latestShipmentDate || ""}
                        onChange={(e) => handleExtractedChange("latestShipmentDate", e.target.value)}
                        className="border rounded p-1 w-40 text-right"
                      />
                    ) : (
                      <span>
                        {editExtractedData?.latestShipmentDate
                          ? new Date(editExtractedData.latestShipmentDate).toLocaleDateString('en-GB')
                          : '—'}
                      </span>

                    )}
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#3D404A] font-normal">Pending Amount</span>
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
                    {/*  <span className={`px-2 py-1 rounded text-xs font-medium ${approval.status === "Pending"
                      ? "text-[#1D4AB8] bg-[#D4E4FE]"
                      : approval.status === "Approved"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                      }`}>
                      {approval.status}
                    </span>*/}
                    <div className="flex gap-8">
                      <div className="flex-1 space-y-3">
                        {["paymentType", "lcNumber", "dateOfIssue"].map((field) => (
                          <div key={field} className="flex justify-between items-center">
                            <span className="text-[#3D404A] font-normal">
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
                              <span className="text-[#3D404A] font-normal">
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
                    <img src={Comment} />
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


      <div className="flex flex-row justify-end items-start p-4 mr-0 gap-6">
        {hasApprovedPayment && !isEditing && !hasAnyPendingApprovals() && (
          <button
            onClick={() => setDispatchOrderPopup(prev => ({ ...prev, isOpen: true }))}
            className="px-4 py-2 text-sm rounded bg-[#0080F7] text-white hover:bg-blue-700"
          >
            Create Dispatch Order
          </button>
        )}
        {(!dispatchOrderCreated) && (
          <div className="flex flex-col gap-2">
            <button
              onClick={handleSendAllApprovals}
              disabled={!isSendForApprovalEnabled() || isSendingApprovals}
              className={`px-4 py-2 text-sm rounded flex items-center justify-center ${!isSendForApprovalEnabled() || isSendingApprovals
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-[#0080F7] text-white hover:bg-blue-700"
                }`}
            >
              {isSendingApprovals ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 text-white mr-2"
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
                  Sending...
                </>
              ) : (
                "Send for Approval"
              )}
            </button>

            <button
              onClick={handleExceptionApporval}
              disabled={isSendingException}
              className={`px-4 py-2 text-sm rounded flex items-center justify-center ${isSendingException
                ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                : "bg-[#FFFFFF] text-[#3D404A] hover:bg-blue-700 hover:text-white"
                }`}
            >
              {isSendingException ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 text-gray-500 mr-2"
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
                  Sending...
                </>
              ) : (
                "Send for Exception Approval"
              )}
            </button>
            {showPDIButton && (
              <button
                onClick={handleRequestPDI}
                disabled={requesting}
                className={`px-4 py-2 text-sm rounded flex items-center justify-center ${requesting
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                  : "bg-[#FFFFFF] text-[#3D404A] hover:bg-blue-700 hover:text-white"
                  }`}
              >
                {requesting ? (
                  <>
                    <svg
                      className="animate-spin h-4 w-4 text-gray-500 mr-2"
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
                    Requesting PDI...
                  </>
                ) : (
                  "Request PDI"
                )}
              </button>
            )}

            {showMDCCButton && (
              <button
                onClick={() => {
                  setSelectedCustomerEmail(subOrderData?.subOrder.customer || '');
                  setShowMDCCUpload(true);
                }}
                className="px-4 py-2 text-sm rounded bg-green-600 text-white hover:bg-green-700"
              >
                Request MDCC
              </button>
            )}

            {showMDCCUpload && (
              <MDCCUpload
                onClose={() => setShowMDCCUpload(false)}
                splitOrderId={splitId} // Use the splitOrderId from your component
              />
            )}


          </div>
        )}
      </div>


      <ProformaInvoicePopup
        isOpen={showProformaPopup}
        onClose={() => {
          setShowProformaPopup(false);
          // Only reset if it's the first version
          if (!hasExistingProformaInvoice) {
            setCustomerPO('');
            setPoDate('');
          }
        }}
        onGenerate={handleGenerateProformaInvoice}
        customerPO={hasExistingProformaInvoice ? (existingPOData?.customerPO || '') : customerPO}
        setCustomerPO={hasExistingProformaInvoice ? () => { } : setCustomerPO} // No-op for subsequent versions
        poDate={hasExistingProformaInvoice ? (existingPOData?.poDate || '') : poDate}
        setPoDate={hasExistingProformaInvoice ? () => { } : setPoDate} // No-op for subsequent versions
        isFirstVersion={!hasExistingProformaInvoice} // Pass whether this is the first version
        existingPOData={existingPOData}
      />
      {/* Dispatch Order Popup */}
      <DispatchOrderPopup
        dispatchOrderPopup={dispatchOrderPopup}
        setDispatchOrderPopup={setDispatchOrderPopup}
        subOrderData={subOrderData}
        selected={selected}
        setSelected={setSelected}
        isCreating={isCreating}
        setIsCreating={setIsCreating}
        setCurrentStep={setCurrentStep}
        setDispatchOrderCreated={setDispatchOrderCreated}
        addActivityComment={addActivityComment}
        createDo={createDo}
        getProductDisplayValues={getProductDisplayValues}
        approvalGroups={approvalGroups}
        editedApprovalQuantities={editedApprovalQuantities}
        splitId={splitId}
        fetchDispatchOrders={fetchDispatchOrders}
        dispatchOrders={dispatchOrders} // Add this line
      />
    </div>
  );
}