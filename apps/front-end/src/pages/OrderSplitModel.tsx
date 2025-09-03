// components/OrderSplitModal.tsx
import { useState, useEffect } from 'react';
import { OrderSplitRequest, OrderSplitSummary } from '../Service/order-split.service';
import { useSalesStore } from '../store/sales.store';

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

  const [materialItems, setMaterialItems] = useState<MaterialItem[]>([
    { materialCode: '', quantity: 0, pricePerWp: 0, totalValue: 0 }
  ]);
  
  const { splitOrder } = useSalesStore();
  const [summary, setSummary] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remainingMaterials, setRemainingMaterials] = useState(originalMaterials);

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

  const handleMaterialChange = (index: number, field: keyof MaterialItem, value: string | number) => {
    const newMaterials = [...materialItems];
    
    if (field === 'materialCode') {
      // When material is selected, set the price from the original materials
      const selectedMaterial = originalMaterials.find(m => m.materialCode === value);
      newMaterials[index] = {
        ...newMaterials[index],
        materialCode: value as string,
        pricePerWp: selectedMaterial?.pricePerWp || 0,
        quantity: 0, // Reset quantity when material changes
        totalValue: 0 // Reset total value
      };
    } else {
      newMaterials[index] = {
        ...newMaterials[index],
        [field]: value
      };
      
      // Calculate total value if quantity or price changes
      if (field === 'quantity' || field === 'pricePerWp') {
        const quantity = field === 'quantity' ? Number(value) : newMaterials[index].quantity;
        const pricePerWp = field === 'pricePerWp' ? Number(value) : newMaterials[index].pricePerWp;
        newMaterials[index].totalValue = quantity * pricePerWp;
      }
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
  };

  const removeMaterialItem = (index: number) => {
    if (materialItems.length === 1) return; // Don't remove the last item
    
    const newMaterials = materialItems.filter((_, i) => i !== index);
    setMaterialItems(newMaterials);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      // Prepare the request data
      const requestData = {
        ...formData,
        materials: materialItems.filter(item => item.materialCode && item.quantity > 0)
      };
      
      await splitOrder(requestData);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create sub-order');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-opacity-50">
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
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Payment Term
              </label>
              <select 
                name="paymentTerm"
                value={formData.paymentTerm}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
                disabled={isLoading}
              >
                <option value="">- Select -</option>
                <option value="net30">Net 30</option>
                <option value="net60">Net 60</option>
                <option value="cod">COD</option>
              </select>
            </div>
          </div>

          {/* Materials Section */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h4 className="text-lg font-semibold text-gray-800">Materials</h4>
              <button
                type="button"
                onClick={addMaterialItem}
                className="px-3 py-1 bg-blue-100 text-blue-600 rounded-md hover:bg-blue-200 transition-colors text-sm"
                disabled={isLoading}
              >
                + Add Material
              </button>
            </div>

            {materialItems.map((item, index) => (
              <div key={index} className="grid grid-cols-12 gap-4 mb-4 p-3 border rounded-md relative">
                {materialItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMaterialItem(index)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
                    disabled={isLoading}
                  >
                    ×
                  </button>
                )}
                
                <div className="col-span-5">
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Material Code
                  </label>
                  <select
                    value={item.materialCode}
                    onChange={(e) => handleMaterialChange(index, 'materialCode', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    required
                    disabled={isLoading}
                  >
                    <option value="">- Select Material -</option>
                    {originalMaterials.map((material) => (
                      <option 
                        key={material.materialCode} 
                        value={material.materialCode}
                        disabled={getAvailableQuantity(material.materialCode) <= 0}
                      >
                        {material.materialCode} - {material.description} 
                        ({getAvailableQuantity(material.materialCode)} available)
                      </option>
                    ))}
                  </select>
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