// components/OrderSplitModal.tsx
import { useState, useEffect, useRef } from 'react';
import { OrderSplitRequest, OrderSplitSummary } from '../Service/order-split.service';
import { useSalesStore } from '../store/sales.store';
import { getAccountInformation, getPaymentTerms } from '../Service/sales.service';
import { useNavigate } from 'react-router-dom';
import { debounce } from 'lodash';

interface OrderSplitModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: number;
  customerName: string;
  orderDate: string;
  onSuccess?: () => void;
  originalMaterials: Array<{
    materialCode: string;
    quantity: number;
    pricePerWp: number;
    description?: string;
  }>;
}

interface MaterialItem {
  materialCode: string;
  quantity: number;
  pricePerWp: number;
  totalValue: number;
}

interface PaymentTerm {
  Payment_Terms: string;
  Payment_Terms_Explanation: string;
}

const OrderSplitModal: React.FC<OrderSplitModalProps> = ({ 
  isOpen, 
  onClose, 
  orderId, 
  customerName, 
  orderDate,
  onSuccess,
  originalMaterials 
}) => {
  const [formData, setFormData] = useState({
    originalOrderId: orderId,
    shipFrom: '',
    shipTo: '',
    billTo: '',
    paymentTerm: '',
    comments: ''
  });
  const navigate = useNavigate();

  const [materialItems, setMaterialItems] = useState<MaterialItem[]>([
    { materialCode: '', quantity: 0, pricePerWp: 0, totalValue: 0 }
  ]);
  
  const { splitOrder } = useSalesStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remainingMaterials, setRemainingMaterials] = useState(originalMaterials);
  
  // Payment term search state
  const [paymentTermSearch, setPaymentTermSearch] = useState('');
  const [paymentTerms, setPaymentTerms] = useState<PaymentTerm[]>([]);
  const [filteredPaymentTerms, setFilteredPaymentTerms] = useState<PaymentTerm[]>([]);
  const [showPaymentTermsDropdown, setShowPaymentTermsDropdown] = useState(false);
  const [isLoadingPaymentTerms, setIsLoadingPaymentTerms] = useState(false);
  
  // Material search state
  const [materialSearch, setMaterialSearch] = useState<string[]>([]);
  const [showMaterialDropdown, setShowMaterialDropdown] = useState<boolean[]>([]);

  // Refs for dropdowns
  const paymentTermsRef = useRef<HTMLDivElement>(null);
  const materialDropdownRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Initialize state arrays based on materialItems length
  useEffect(() => {
    setMaterialSearch(Array(materialItems.length).fill(''));
    setShowMaterialDropdown(Array(materialItems.length).fill(false));
    materialDropdownRefs.current = materialDropdownRefs.current.slice(0, materialItems.length);
  }, [materialItems.length]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Close payment terms dropdown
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
        // Assuming the API returns an array of payment terms with the correct structure
        const terms = response.data.data || [];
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
  useEffect(() => {
    if (paymentTermSearch) {
      debouncedPaymentTermSearch(paymentTermSearch);
    } else {
      // Clear results when search is empty
      setPaymentTerms([]);
      setFilteredPaymentTerms([]);
    }
  }, [paymentTermSearch, debouncedPaymentTermSearch]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
      // Reset materials when modal opens
      setMaterialItems([{ materialCode: '', quantity: 0, pricePerWp: 0, totalValue: 0 }]);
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

  const handleMaterialSearchChange = (index: number, value: string) => {
    const newSearches = [...materialSearch];
    newSearches[index] = value;
    setMaterialSearch(newSearches);
    
    // Show dropdown if there's text in the search
    const newDropdownStates = [...showMaterialDropdown];
    newDropdownStates[index] = value.length > 0;
    setShowMaterialDropdown(newDropdownStates);
  };

  const handleMaterialSelect = (index: number, materialCode: string) => {
    const selectedMaterial = originalMaterials.find(m => m.materialCode === materialCode);
    if (!selectedMaterial) return;
    
    const newMaterials = [...materialItems];
    newMaterials[index] = {
      ...newMaterials[index],
      materialCode,
      pricePerWp: selectedMaterial.pricePerWp,
      quantity: 0,
      totalValue: 0
    };
    
    setMaterialItems(newMaterials);
    
    // Reset search and hide dropdown
    const newSearches = [...materialSearch];
    newSearches[index] = '';
    setMaterialSearch(newSearches);
    
    const newDropdownStates = [...showMaterialDropdown];
    newDropdownStates[index] = false;
    setShowMaterialDropdown(newDropdownStates);
    
    updateRemainingMaterials(newMaterials);
  };

  const handleMaterialChange = (index: number, field: keyof MaterialItem, value: string | number) => {
    const newMaterials = [...materialItems];
    
    if (field === 'quantity' || field === 'pricePerWp') {
      newMaterials[index] = {
        ...newMaterials[index],
        [field]: value
      };
      
      // Calculate total value if quantity or price changes
      const quantity = field === 'quantity' ? Number(value) : newMaterials[index].quantity;
      const pricePerWp = field === 'pricePerWp' ? Number(value) : newMaterials[index].pricePerWp;
      newMaterials[index].totalValue = quantity * pricePerWp;
    }
    
    setMaterialItems(newMaterials);
    updateRemainingMaterials(newMaterials);
  };

  const updateRemainingMaterials = (materials: MaterialItem[]) => {
    const newRemaining = originalMaterials.map(original => {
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

  const addMaterialItem = () => {
    setMaterialItems([...materialItems, { materialCode: '', quantity: 0, pricePerWp: 0, totalValue: 0 }]);
    setMaterialSearch([...materialSearch, '']);
    setShowMaterialDropdown([...showMaterialDropdown, false]);
  };

  const removeMaterialItem = (index: number) => {
    if (materialItems.length === 1) return; // Don't remove the last item
    
    const newMaterials = materialItems.filter((_, i) => i !== index);
    setMaterialItems(newMaterials);
    
    const newSearches = materialSearch.filter((_, i) => i !== index);
    setMaterialSearch(newSearches);
    
    const newDropdownStates = showMaterialDropdown.filter((_, i) => i !== index);
    setShowMaterialDropdown(newDropdownStates);
    
    updateRemainingMaterials(newMaterials);
  };

  const getAvailableQuantity = (materialCode: string): number => {
    const material = remainingMaterials.find(m => m.materialCode === materialCode);
    return material ? material.quantity : 0;
  };

  const getMaterialDescription = (materialCode: string): string => {
    const material = originalMaterials.find(m => m.materialCode === materialCode);
    return material?.description || '';
  };

  const handlePaymentTermSelect = (term: PaymentTerm) => {
    setFormData(prev => ({ ...prev, paymentTerm: term.Payment_Terms }));
    setPaymentTermSearch(`${term.Payment_Terms} - ${term.Payment_Terms_Explanation}`); // Show the selected term in the input
    setShowPaymentTermsDropdown(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Prepare the request data
      const requestData = {
        ...formData,
        materials: materialItems.filter(
          (item) => item.materialCode && item.quantity > 0
        ),
      };

      const newSplitOrder = await splitOrder(requestData);
      if (onSuccess) onSuccess();
      onClose();

      navigate(`/paymentDetails/${newSplitOrder.data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create sub-order");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black bg-opacity-50">
      <div 
        className="relative bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[100vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        style={{right: 0}}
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
        
        {/* Error Message */}
        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-100 text-red-700 rounded-md">
            {error}
          </div>
        )}
        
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
                <option value="warehouse1">Main Warehouse</option>
                <option value="warehouse2">West Distribution Center</option>
                <option value="warehouse3">East Distribution Center</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Ship to
              </label>
              <select 
                name="shipTo"
                value={formData.shipTo}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
                disabled={isLoading}
              >
                <option value="">- Select -</option>
                <option value="location1">Customer Site</option>
                <option value="location2">Project Site A</option>
                <option value="location3">Project Site B</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Bill To
              </label>
              <select 
                name="billTo"
                value={formData.billTo}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
                disabled={isLoading}
              >
                <option value="">- Select -</option>
                <option value="company">Solar Solutions Inc.</option>
                <option value="individual">Adam Solar (Direct)</option>
              </select>
            </div>
            <div className="relative" ref={paymentTermsRef}>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Payment Term
              </label>
              <input
                type="text"
                value={paymentTermSearch}
                onChange={(e) => setPaymentTermSearch(e.target.value)}
                onFocus={() => setShowPaymentTermsDropdown(true)}
                placeholder="Search payment terms..."
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                disabled={isLoading}
              />
              {isLoadingPaymentTerms && (
                <div className="absolute right-3 top-9">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                </div>
              )}
              {showPaymentTermsDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {filteredPaymentTerms.length > 0 ? (
                    filteredPaymentTerms.map((term, index) => (
                      <div
                        key={index}
                        className="p-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => handlePaymentTermSelect(term)}
                      >
                        {term.Payment_Terms} - {term.Payment_Terms_Explanation}
                      </div>
                    ))
                  ) : (
                    <div className="p-2 text-gray-500">
                      {isLoadingPaymentTerms ? 'Searching...' : 'No payment terms found'}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Materials Section */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-lg font-semibold text-gray-800">Materials</h4>
              <button
                type="button"
                onClick={addMaterialItem}
                className="px-3 py-1 bg-blue-100 text-blue-600 rounded-md hover:bg-blue-200 transition-colors"
                disabled={isLoading}
              >
                + Add Material
              </button>
            </div>

            {materialItems.map((item, index) => (
              <div key={index} className="grid grid-cols-12 gap-4 mb-4 p-3 border rounded-md relative">
                <button
                  type="button"
                  onClick={() => removeMaterialItem(index)}
                  className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
                  disabled={isLoading || materialItems.length === 1}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                
                <div className="col-span-5 relative">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Material Code
                  </label>
                  {item.materialCode ? (
                    <div className="p-2 border border-gray-300 rounded-md bg-gray-50">
                      {item.materialCode} - {getMaterialDescription(item.materialCode)}
                    </div>
                  ) : (
                    <>
                      <input
                        type="text"
                        value={materialSearch[index]}
                        onChange={(e) => handleMaterialSearchChange(index, e.target.value)}
                        placeholder="Search material code..."
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        disabled={isLoading}
                      />
                      {showMaterialDropdown[index] && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                          {originalMaterials
                            .filter(material => 
                              material.materialCode.toLowerCase().includes(materialSearch[index].toLowerCase()) ||
                              (material.description || '').toLowerCase().includes(materialSearch[index].toLowerCase())
                            )
                            .filter(material => getAvailableQuantity(material.materialCode) > 0)
                            .map((material) => (
                              <div
                                key={material.materialCode}
                                className="p-2 hover:bg-gray-100 cursor-pointer"
                                onClick={() => handleMaterialSelect(index, material.materialCode)}
                              >
                                {material.materialCode} - {material.description} 
                                ({getAvailableQuantity(material.materialCode)} available)
                              </div>
                            ))
                          }
                          {originalMaterials.filter(material => 
                            material.materialCode.toLowerCase().includes(materialSearch[index].toLowerCase()) ||
                            (material.description || '').toLowerCase().includes(materialSearch[index].toLowerCase())
                          ).length === 0 && (
                            <div className="p-2 text-gray-500">No materials found</div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
                
                <div className="col-span-3">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    value={item.quantity || ''}
                    onChange={(e) => handleMaterialChange(index, 'quantity', Number(e.target.value))}
                    placeholder="Enter"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                    min="1"
                    max={item.materialCode ? getAvailableQuantity(item.materialCode) + item.quantity : undefined}
                    disabled={isLoading || !item.materialCode}
                  />
                  {item.materialCode && (
                    <p className="text-xs text-gray-500 mt-1">
                      Available: {getAvailableQuantity(item.materialCode) + item.quantity}
                    </p>
                  )}
                </div>
                
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Price/Wp
                  </label>
                  <input
                    type="number"
                    value={item.pricePerWp || ''}
                    onChange={(e) => handleMaterialChange(index, 'pricePerWp', Number(e.target.value))}
                    placeholder="- Enter"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                    min="0"
                    step="0.01"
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

          {/* Remaining Materials Summary */}
          <div className="mb-6 border rounded-md p-4">
            <h4 className="text-lg font-semibold text-gray-800 mb-3">Remaining Materials in Original Order</h4>
            <div className="grid grid-cols-1 gap-2">
              {remainingMaterials.map((material, index) => (
                <div key={index} className="flex justify-between items-center py-2 border-b last:border-b-0">
                  <div>
                    <span className="font-medium">{material.materialCode}</span>
                    {material.description && (
                      <span className="text-gray-600 ml-2">- {material.description}</span>
                    )}
                  </div>
                  <div className="font-semibold">
                    {material.quantity} units
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Comment Section */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Comment
            </label>
            <textarea
              name="comments"
              value={formData.comments || ''}
              onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              rows={3}
              placeholder="Add any additional comments here..."
              disabled={isLoading}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-4">
            <button 
              type="button"
              onClick={onClose}
              className="px-6 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-blue-400 disabled:cursor-not-allowed"
              disabled={isLoading || materialItems.some(item => !item.materialCode || item.quantity <= 0)}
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