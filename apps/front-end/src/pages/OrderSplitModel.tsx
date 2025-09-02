import { useState, useEffect } from 'react';

const OrderSplitModal = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    shipFrom: '',
    shipTo: '',
    billTo: '',
    paymentTerm: '',
    materialCode: '88986689',
    quantity: '',
    pricePerWp: ''
  });

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.keyCode === 27) onClose();
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Handle form submission here
    console.log('Form submitted:', formData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50  h-full flex items-center justify-end   bg-opacity-50 ">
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
              <p className="text-gray-800">Adam solar</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-600">Order Date</p>
              <p className="text-gray-800">18/08/2025</p>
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
                value={formData.quantity}
                onChange={handleChange}
                placeholder="Enter"
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                required
                min="1"
              />
            </div>
          </div>

          <div className="mb-6 w-half">
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Price Per Wp
            </label>
            <input
              type="number"
              name="pricePerWp"
              value={formData.pricePerWp}
              onChange={handleChange}
              placeholder="- Enter"
              className="w-[50%] p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
              required
              min="0"
              step="0.01"
            />
          </div>

          {/* Order Summary */}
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
                  <td className="py-2">50</td>
                  <td className="py-2">¥30,00,000</td>
                </tr>
                <tr>
                  <td className="py-2">Current order value</td>
                  <td className="py-2">15</td>
                  <td className="py-2">¥10,00,000</td>
                </tr>
                <tr>
                  <td className="py-2">Pending order value</td>
                  <td className="py-2">35</td>
                  <td className="py-2">¥20,00,000</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-4">
            <button 
              type="button"
              onClick={onClose}
              className="px-6 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Create Sub Order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Example usage component
export default OrderSplitModal;