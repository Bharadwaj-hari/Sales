import { useState, useEffect, useRef } from 'react';
import { OrderSplitRequest, OrderSplitSummary } from '../Service/order-split.service';
import { useSalesStore } from '../store/sales.store';
import { getAccountInformation, getPaymentTerms } from '../Service/sales.service';
import { useNavigate } from 'react-router-dom';
import { debounce } from 'lodash';
import { useActivityStore } from "../store/activity.store";

interface OrderSplitModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: number;
  customerName: string;
  orderDate: string;
  onSuccess?: () => void;
  originalMaterials: Array<{
    grand_total: number;
    materialCode: string;
    quantity: number;
    pricePerWp: number;
    description?: string;
  }>;
  accountInfo: {
    salesOffices: Array<{ value: string; label: string }>;
    salesGroups: Array<{ value: string; label: string }>;
    soldToParties: Array<{
      value: string;
      label: string;
      fullAddress: string;
      street: string;
      city: string;
      country: string;
      postalCode: string;
      telephone: string;
      email: string;
      salesGroup: string;
      salesOffice: string;
    }>;
    billToParties: Array<{
      value: string;
      label: string;
      fullAddress: string;
      street: string;
      city: string;
      country: string;
      postalCode: string;
      telephone: string;
      email: string;
      salesGroup: string;
      salesOffice: string;
    }>;
    shipToParties: Array<{
      value: string;
      label: string;
      fullAddress: string;
      street: string;
      city: string;
      country: string;
      postalCode: string;
      telephone: string;
      email: string;
      salesGroup: string;
      salesOffice: string;
    }>;
    paymentTerms: Array<{ value: string; label: string }>;
    onSuborderCreated?: (suborderId: string, splitOrderId: string) => void;
    salesPerson: string;
  };
}

interface MaterialItem {
  materialCode: string;
  quantity: number;
  pricePerWp: number;
  totalValue: number;
  description?: string;
}

interface PaymentTerm {
  Payment_Terms: string;
  Payment_Terms_Explanation: string;
}

interface AdditionalDetails {
  requestedDeliveryDate: string;
  shippingCondition: string;
  completeDeliveryIsDefined: boolean;
  incotermsClassification: string;
  priceListType: string;
  salesGroup: string;
  salesOffice: string;
  sdDocumentReason: string;
}

const PlantCode = [
  {
    "Plant": "1001",
    "Name": "Falta Manufacturing Unit"
  },
  {
    "Plant": "1015",
    "Name": "TamilNadu Manufacturing Unit"
  },
  {
    "Plant": "1017",
    "Name": "TamilNadu Manufacturing Unit"
  },
  {
    "Plant": "1025",
    "Name": "FALTA ODM 6 UNIT"
  },
  {
    "Plant": "1026",
    "Name": "CHENNAI ODM 7 UNIT"
  },
  {
    "Plant": "1027",
    "Name": "FALTA ODM 8 UNIT"
  }
]

// Dummy data for local development
const dummyShipToParties = [
  {
    fullAddress: "1003738 New Dhan Mandi Road, Near Syndicate, SREE GANGA NAGAR, IN - 335001"
  },
  {
    customer :"1003738"
  }
];

const dummyBillToParties = [
  {
    fullAddress: "1003738 New Dhan Mandi Road, Near Syndicate, SREE GANGA NAGAR, IN - 335001"
  },
  {
    customer :"1003738"
  }
];

const OrderSplitModal: React.FC<OrderSplitModalProps> = ({
  isOpen,
  onClose,
  orderId,
  customerName,
  orderDate,
  onSuccess,
  originalMaterials,
  accountInfo,
  onSuborderCreated,
  salesPerson
}) => {
  const [formData, setFormData] = useState({
    originalOrderId: orderId.toString(),
    shipFrom: '',
    shipTo: '',
    billTo: '',
    paymentTerm: '',
    comments: '',
    salesPerson
  });

  const navigate = useNavigate();
  const [materialItems, setMaterialItems] = useState<MaterialItem[]>([]);
  const { splitOrder } = useSalesStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remainingMaterials, setRemainingMaterials] = useState(originalMaterials);
  const { addActivity } = useActivityStore();

  // Payment term search state
  const [paymentTermSearch, setPaymentTermSearch] = useState('');
  const [paymentTerms, setPaymentTerms] = useState<PaymentTerm[]>([]);
  const [filteredPaymentTerms, setFilteredPaymentTerms] = useState<PaymentTerm[]>([]);
  const [showPaymentTermsDropdown, setShowPaymentTermsDropdown] = useState(false);
  const [isLoadingPaymentTerms, setIsLoadingPaymentTerms] = useState(false);
    const isLocalEnv = process.env.NODE_ENV === 'development';

  // Additional details state
  const [showAdditionalDetails, setShowAdditionalDetails] = useState(false);
  const [additionalDetails, setAdditionalDetails] = useState<AdditionalDetails>({
    requestedDeliveryDate: new Date().toISOString().split('T')[0],
    shippingCondition: '01',
    completeDeliveryIsDefined: false,
    incotermsClassification: 'EXW',
    priceListType: '01',
     salesGroup: (isLocalEnv && (!accountInfo?.salesGroups?.length)) ? 'AA1' : accountInfo?.salesGroups?.[0]?.value || '',
  salesOffice: (isLocalEnv && (!accountInfo?.salesOffices?.length)) ? 'AA2' : accountInfo?.salesOffices?.[0]?.value || '',
    sdDocumentReason: 'A01'
  });

  console.log('accountInfo', accountInfo);

  // Refs for dropdowns
  const paymentTermsRef = useRef<HTMLDivElement>(null);

  // Determine if we're in local environment and API data is empty

  const hasShipToData = accountInfo?.shipToParties?.length > 0;
  const hasBillToData = accountInfo?.billToParties?.length > 0;

  // Use dummy data if in local env and API data is empty
  const shipToParties = (isLocalEnv && !hasShipToData) ? dummyShipToParties : accountInfo?.shipToParties || [];
  const billToParties = (isLocalEnv && !hasBillToData) ? dummyBillToParties : accountInfo?.billToParties || [];

  // Shipping conditions options
  const shippingConditions = [
    { value: '01', label: '01 - Standard Shipping' },
    { value: '02', label: '02 - Express Shipping' },
    { value: '03', label: '03 - Priority Shipping' }
  ];

  // Incoterms options
  const incotermsOptions = [
    { value: 'EXW', label: 'EXW - Ex Works' },
    { value: 'FOB', label: 'FOB - Free On Board' },
    { value: 'CIF', label: 'CIF - Cost, Insurance & Freight' },
    { value: 'DDP', label: 'DDP - Delivered Duty Paid' }
  ];

  // Price list types
  const priceListTypes = [
    { value: '01', label: '01 - Standard Price List' },
    { value: '02', label: '02 - Contract Price List' },
    { value: '03', label: '03 - Promotional Price List' }
  ];

  // Initialize state arrays based on materialItems length
  useEffect(() => {
    const materials = originalMaterials?.map((v) => ({
      materialCode: v.materialCode,
      quantity: 0,
      pricePerWp: v.pricePerWp,
      totalValue: 0,
      description: v.description
    }));
    setMaterialItems(materials);
  }, [originalMaterials]);

  useEffect(() => {
    console.log('Available payment terms:', accountInfo?.paymentTerms);
  }, [accountInfo?.paymentTerms]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (paymentTermsRef.current && !paymentTermsRef.current.contains(event.target as Node)) {
        setShowPaymentTermsDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Debounced function for payment term search
  const debouncedPaymentTermSearch = useRef(
    debounce(async (searchTerm: string) => {
      setIsLoadingPaymentTerms(true);
      try {
        const response = await getPaymentTerms(searchTerm);
        const terms = response.data?.data?.length ? response.data.data : response.data;
        console.log('Fetched payment response:', response);
        console.log('Fetched payment terms:', terms);
        console.log('Fetched payment response.data:', response.data);

        setPaymentTerms(terms);
        setFilteredPaymentTerms(terms);
      } catch (error) {
        console.error('Failed to fetch payment terms:', error);
        setError('Failed to load payment terms');
      } finally {
        setIsLoadingPaymentTerms(false);
      }
    }, 500)
  ).current;

  // Handle payment term search input change
  /*useEffect(() => {
    if (paymentTermSearch) {
      debouncedPaymentTermSearch(paymentTermSearch);
    } else {
      setPaymentTerms([]);
      setFilteredPaymentTerms([]);
    }
  }, [paymentTermSearch, debouncedPaymentTermSearch]);*/

  useEffect(() => {
  const fetchPaymentTerms = async () => {
    // Local mode — just use entered value directly
    if (isLocalEnv) {
      setPaymentTerms([{ Payment_Terms: paymentTermSearch, Payment_Terms_Explanation: "Local Entry" }]);
      setFilteredPaymentTerms([{ Payment_Terms: paymentTermSearch, Payment_Terms_Explanation: "Local Entry" }]);
      return;
    }

    // Otherwise, call API
    if (paymentTermSearch) {
      await debouncedPaymentTermSearch(paymentTermSearch);
    } else {
      setPaymentTerms([]);
      setFilteredPaymentTerms([]);
    }
  };

  fetchPaymentTerms();
}, [paymentTermSearch, debouncedPaymentTermSearch, isLocalEnv]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
      setRemainingMaterials(originalMaterials);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose, orderId, originalMaterials]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleMaterialChange = (index: number, field: keyof MaterialItem, value: string | number) => {
    const newMaterials = [...materialItems];

    if (field === 'quantity' || field === 'pricePerWp') {
      newMaterials[index] = {
        ...newMaterials[index],
        [field]: value
      };

      const quantity = field === 'quantity' ? Number(value) : newMaterials[index].quantity;
      const pricePerWp = field === 'pricePerWp' ? Number(value) : newMaterials[index].pricePerWp;
      newMaterials[index].totalValue = quantity * pricePerWp * Number(newMaterials[index].materialCode.slice(-4, -1));
    }

    setMaterialItems(newMaterials);
    updateRemainingMaterials(newMaterials);
  };

  const updateRemainingMaterials = (materials: MaterialItem[]) => {
    const newRemaining = originalMaterials?.map(original => {
      const allocatedQty = materials
        .filter(item => item.materialCode === original.materialCode)
        .reduce((sum, item) => sum + item.quantity, 0);

      return {
        ...original,
        quantity: original.quantity - allocatedQty
      };
    });

    setRemainingMaterials(newRemaining);
  };

  const getAvailableQuantity = (materialCode: string): number => {
    const material = remainingMaterials.find(m => m.materialCode === materialCode);
    return material ? material.quantity : 0;
  };

  const handlePaymentTermSelect = (term: PaymentTerm) => {
    setFormData(prev => ({ ...prev, paymentTerm: term.Payment_Terms }));
    setPaymentTermSearch(`${term.Payment_Terms} - ${term.Payment_Terms_Explanation}`);
    setShowPaymentTermsDropdown(false);
  };

  const handleAdditionalDetailsChange = (field: keyof AdditionalDetails, value: string | boolean) => {
    setAdditionalDetails(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
        const finalPaymentTerm = formData.paymentTerm || paymentTermSearch;
        const isLocalEnv = process.env.NODE_ENV === 'development';

let shipToValue = formData.shipTo;
let billToValue = formData.billTo;

// In local mode, ensure only customer number (not fullAddress) is sent
if (isLocalEnv) {
  const localShip = dummyShipToParties.find(p => p.customer);
  const localBill = dummyBillToParties.find(p => p.customer);

  shipToValue = localShip?.customer || formData.shipTo;
  billToValue = localBill?.customer || formData.billTo;
}

const requestData = {
  ...formData,
  shipTo: shipToValue,
  billTo: billToValue,
  paymentTerm: finalPaymentTerm,
  orderDate,
  materials: materialItems,
  additionalDetails,
  accountInfo,
};

    

        console.log('Final payload:', requestData);
      const newSplitOrder = await splitOrder(requestData);

      if (onSuborderCreated && newSplitOrder.data.soNumber) {
        console.log('newSplitOrder.data.soNumber', newSplitOrder.data.soNumber);
        onSuborderCreated(newSplitOrder.data.soNumber, newSplitOrder.data.id);
      }

      if (onSuccess) onSuccess();
      onClose();

      navigate(`/details/${newSplitOrder.data.id}`, {
        state: { splitId: newSplitOrder.data.id },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create sub-order");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg bg-opacity-50 h-[100%]">
      <div
        className="relative bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[100vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        style={{ right: 0 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-2xl font-bold text-gray-800">Split Order</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close"
            disabled={isLoading}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="p-6">
          {/* Customer Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <p className="text-sm font-semibold text-gray-600">Customer Name</p>
              <p className="text-gray-800">{customerName}</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-600">Order Date</p>
              <p className="text-gray-800">{orderDate}</p>
            </div>
          </div>

          {/* Shipping and Billing */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Ship from
              </label>
              <select
                name="shipFrom"
                value={formData.shipFrom}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
                disabled={isLoading}
              >
                <option value="">- Select -</option>
                {PlantCode?.map((plant) => (
                  <option key={plant.Plant} value={plant.Plant}>
                    {plant.Name} ({plant.Plant})
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Ship To
              </label>
              <select
                name="shipTo"
                value={formData.shipTo}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm break-words max-w-full"
                required
                disabled={isLoading}
                style={{
                  wordWrap: 'break-word',
                  overflowWrap: 'break-word'
                }}
              >
                <option value="">- Select -</option>
                {shipToParties.map((party) => (
                  <option
                    key={party.value}
                    value={party.value}
                    className="break-words whitespace-normal text-sm"
                    style={{
                      wordWrap: 'break-word',
                      overflowWrap: 'break-word',
                      maxWidth: '100%'
                    }}
                  >
                    {party.label} — {party.fullAddress}
                  </option>
                ))}
              </select>
              {isLocalEnv && !hasShipToData && (
                <p className="text-xs text-gray-500 mt-1">Using local dummy data</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">

            <div className="relative">
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Bill To
              </label>
              <select
                name="billTo"
                value={formData.billTo}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm break-words max-w-full"
                required
                disabled={isLoading}
                style={{
                  wordWrap: 'break-word',
                  overflowWrap: 'break-word'
                }}
              >
                <option value="">- Select -</option>
                {billToParties.map((party) => (
                  <option
                    key={party.value}
                    value={party.value}
                    className="break-words whitespace-normal text-sm"
                    style={{
                      wordWrap: 'break-word',
                      overflowWrap: 'break-word',
                      maxWidth: '100%'
                    }}
                  >
                    {party.label} — {party.fullAddress}
                  </option>
                ))}
              </select>
              {isLocalEnv && !hasBillToData && (
                <p className="text-xs text-gray-500 mt-1">Using local dummy data</p>
              )}
            </div>

            <div className="relative" ref={paymentTermsRef}>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Payment Term
              </label>
              <input
                type="text"
                placeholder="Search payment terms..."
                value={paymentTermSearch}
                onChange={(e) => {
                  setPaymentTermSearch(e.target.value);
                  setShowPaymentTermsDropdown(true);
                }}
                onFocus={() => setShowPaymentTermsDropdown(true)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />

              {showPaymentTermsDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {isLoadingPaymentTerms ? (
                    <div className="p-2 text-center text-gray-500">Loading...</div>
                  ) : filteredPaymentTerms?.length > 0 ? (
                    filteredPaymentTerms?.map((term, index) => (
                      <div
                        key={index}
                        className="p-2 cursor-pointer hover:bg-gray-100"
                        onClick={() => handlePaymentTermSelect(term)}
                      >
                        <div className="font-medium">{term.Payment_Terms}</div>
                        <div className="text-sm text-gray-600">{term.Payment_Terms_Explanation}</div>
                      </div>
                    ))
                  ) : (
                    <div className="p-2 text-center text-gray-500">Start typing to search payment terms</div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Requested Delivery Date
              </label>
              <input
                type="date"
                value={additionalDetails.requestedDeliveryDate}
                onChange={(e) => handleAdditionalDetailsChange('requestedDeliveryDate', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                disabled={isLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Incoterms Classification
              </label>
              <select
                value={additionalDetails.incotermsClassification}
                onChange={(e) => handleAdditionalDetailsChange('incotermsClassification', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                disabled={isLoading}
              >
                {incotermsOptions?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>




          {/* Additional Details Form */}
          {showAdditionalDetails && (
            <div className="mb-6 border rounded-md p-4 bg-gray-50">
              <h4 className="text-lg font-semibold text-gray-800 mb-4">Additional Order Details</h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/*  <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Requested Delivery Date
                  </label>
                  <input
                    type="date"
                    value={additionalDetails.requestedDeliveryDate}
                    onChange={(e) => handleAdditionalDetailsChange('requestedDeliveryDate', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    disabled={isLoading}
                  />
                </div> */}

                {/* <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Shipping Condition
                  </label>
                  <select
                    value={additionalDetails.shippingCondition}
                    onChange={(e) => handleAdditionalDetailsChange('shippingCondition', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    disabled={isLoading}
                  >
                    {shippingConditions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div> */}
                {/*
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Incoterms Classification
                  </label>
                  <select
                    value={additionalDetails.incotermsClassification}
                    onChange={(e) => handleAdditionalDetailsChange('incotermsClassification', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    disabled={isLoading}
                  >
                    {incotermsOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div> */}

                {/* <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Price List Type
                  </label>
                  <select
                    value={additionalDetails.priceListType}
                    onChange={(e) => handleAdditionalDetailsChange('priceListType', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    disabled={isLoading}
                  >
                    {priceListTypes.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div> */}

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Sales Group
                  </label>
     <select
  value={additionalDetails.salesGroup}
  onChange={(e) => handleAdditionalDetailsChange('salesGroup', e.target.value)}
  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
  disabled={isLoading}
>
  <option value="">- Select -</option>
  {(isLocalEnv && !accountInfo?.salesGroups?.length)
    ? <option value="AA1">AA1</option>
    : accountInfo?.salesGroups?.map((group) => (
        <option key={group.value} value={group.value}>{group.label}</option>
      ))
  }
</select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Sales Office
                  </label>
                 <select
  value={additionalDetails.salesOffice}
  onChange={(e) => handleAdditionalDetailsChange('salesOffice', e.target.value)}
  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
  disabled={isLoading}
>
  <option value="">- Select -</option>
  {(isLocalEnv && !accountInfo?.salesOffices?.length)
    ? <option value="AA2">AA2</option>
    : accountInfo?.salesOffices?.map((office) => (
        <option key={office.value} value={office.value}>{office.label}</option>
      ))
  }
</select>
                </div>

                {/* <div className="md:col-span-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={additionalDetails.completeDeliveryIsDefined}
                      onChange={(e) => handleAdditionalDetailsChange('completeDeliveryIsDefined', e.target.checked)}
                      className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      disabled={isLoading}
                    />
                    <span className="text-sm font-semibold text-gray-700">
                      Complete Delivery Is Defined
                    </span>
                  </label>
                </div> */}
              </div>
            </div>
          )}

          {/* Additional Details Toggle */}
          <div className="mb-6">
            <button
              type="button"
              onClick={() => setShowAdditionalDetails(!showAdditionalDetails)}
              className="flex items-center text-blue-600 hover:text-blue-800 transition-colors"
            >
              <span className="mr-2 font-semibold">
                {showAdditionalDetails ? 'Hide' : 'Show'} Additional Details
              </span>
              <svg
                className={`w-4 h-4 transform transition-transform ${showAdditionalDetails ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>

          {/* Materials Section */}
          <div className="mb-6">
            <h4 className="text-lg font-semibold text-gray-800 mb-4">Materials</h4>
            {materialItems?.map((item, index) => (
              <div key={index} className="grid grid-cols-12 gap-4 mb-4 p-3 border rounded-md">
                <div className="col-span-5">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Material Code
                  </label>
                  <div className="w-full p-2 border border-gray-300 rounded-md bg-gray-50">
                    {item.materialCode}
                    {item.description && (
                      <p className="text-xs text-gray-500 mt-1">{item.description}</p>
                    )}
                  </div>
                </div>

                <div className="col-span-3">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    value={item.quantity || ''}
                    onChange={(e) => handleMaterialChange(index, 'quantity', Number(e.target.value))}
                    placeholder="Enter quantity"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                    min="1"
                    max={getAvailableQuantity(item.materialCode) + item.quantity}
                    disabled={isLoading}
                  />
                  {/* <p className="text-xs text-gray-500 mt-1">
                    Available: {getAvailableQuantity(item.materialCode) + item.quantity} MW
                  </p> */}
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Price/Wp
                  </label>
                  <input
                    type="text"
                    value={
                      item.pricePerWp % 1 === 0
                        ? String(parseInt(item.pricePerWp.toString()))
                        : String(item.pricePerWp)
                    }
                    onChange={(e) => handleMaterialChange(index, 'pricePerWp', e.target.value ? Number(e.target.value) : 0)}
                    placeholder="Enter price"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                    disabled={isLoading}
                  />

                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Total Value
                  </label>
                  <input
                    type="number"
                    value={item.totalValue.toFixed(2)}
                    className="w-full p-2 border border-gray-300 rounded-md bg-gray-100"
                    readOnly
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed"
              disabled={isLoading}
            >
              {isLoading ? 'Creating...' : 'Create Sub Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrderSplitModal;