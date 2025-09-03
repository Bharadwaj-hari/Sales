// components/OrderSplitModal.tsx
import { useState, useEffect } from 'react';
import { OrderSplitRequest, OrderSplitSummary } from '../Service/order-split.service';
import { useSalesStore } from '../store/sales.store';
import { useNavigate } from "react-router-dom";


interface OrderSplitModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: number;
  customerName: string;
  orderDate: string;
  onSuccess?: () => void;
}

const OrderSplitModal: React.FC<OrderSplitModalProps> = ({ 
  isOpen, 
  onClose, 
  orderId, 
  customerName, 
  orderDate,
  onSuccess 
}) => {
  const [formData, setFormData] = useState({
    originalOrderId: orderId,
    shipFrom: '',
    shipTo: '',
    billTo: '',
    paymentTerm: '',
    materialCode: '88986689',
    quantity: 0,
    pricePerWp: 0,
    totalValue:10,
    comments: ''
  });

  const {splitOrder}=useSalesStore()
    const navigate = useNavigate(); 
  
  const [summary, setSummary] = useState< any| null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
      // Fetch order summary when modal opens
      fetchOrderSummary();
    }
    
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose, orderId]);

  const fetchOrderSummary = async () => {
    try {
      const summaryData = [];
      setSummary(summaryData);
    } catch (err) {
      setError('Failed to load order summary');
      console.error(err);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'quantity' || name === 'pricePerWp' ? parseFloat(value) || 0 : value
    }));
  };

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setIsLoading(true);
  setError(null);

  try {
    // 🚧 temporary disable actual API call until backend works
    // const newSubOrder = await splitOrder(formData);

    if (onSuccess) onSuccess();
    onClose();

    // ✅ use dummy id until backend provides one
    navigate(`/paymentDetails/123`);
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to create sub-order');
    console.error(err);
  } finally {
    setIsLoading(false);
  }
};

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end  bg-opacity-50">
      <div 
        className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[100vh] overflow-y-auto"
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

          {/* Material and Pricing */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Material Code
              </label>
              <input
                type="text"
                name="materialCode"
                value={formData.materialCode}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md bg-gray-100"
                readOnly
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Quantity
              </label>
              <input
                type="number"
                name="quantity"
                value={formData.quantity || ''}
                onChange={handleChange}
                placeholder="Enter"
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
                min="1"
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="mb-6 w-1/2">
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Price Per Wp
            </label>
            <input
              type="number"
              name="pricePerWp"
              value={formData.pricePerWp || ''}
              onChange={handleChange}
              placeholder="- Enter"
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              required
              min="0"
              step="0.01"
              disabled={isLoading}
            />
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

          {/* Order Summary */}
          {/* {summary && (
            <div className="border-t border-b border-gray-200 py-4 mb-6">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-sm font-semibold text-gray-700">
                    <th className="pb-2">Total order value</th>
                    <th className="pb-2">MW</th>
                    <th className="pb-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-2"></td>
                    <td className="py-2">{summary.totalOrderMW}</td>
                    <td className="py-2">¥{summary.totalOrderValue.toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td className="py-2">Current order value</td>
                    <td className="py-2">{summary.currentOrderMW}</td>
                    <td className="py-2">¥{summary.currentOrderValue.toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td className="py-2">Pending order value</td>
                    <td className="py-2">{summary.pendingOrderMW}</td>
                    <td className="py-2">¥{summary.pendingOrderValue.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )} */}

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