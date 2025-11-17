// components/PriceBreakupPopup.tsx
import React, { useState, useEffect } from 'react';
import { usePriceBreakupStore } from "../store/priceBreakup.store";

interface PriceBreakupData {
  id?: string;
  salesOrderNumber: string;
  customerName: string;
  pricePerWp:string;
  productModule: string;
  moduleInsurance: number;
  interestOnPaymentTerms: number;
  freight: number;
  hedgingCost: number;
  workingCapitalCost: number;
  spares: number;
  contingency: number;
  totalAllocatedCost: number;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

interface PriceBreakupPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: PriceBreakupData) => void;
  salesOrderNumber: string;
  customerName: string;
  productModule: string;
  pricePerWp:string;
  confirmedSellingPrice: number;
  existingData?: PriceBreakupData | null;
}

// Toast Notification Component
const ToastNotification: React.FC<{
  message: string;
  type: 'warning' | 'success' | 'error';
  onClose: () => void;
}> = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000); // Auto close after 5 seconds

    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = {
    warning: 'bg-yellow-50 border-yellow-200',
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200'
  }[type];

  const textColor = {
    warning: 'text-yellow-800',
    success: 'text-green-800',
    error: 'text-red-800'
  }[type];

  const iconColor = {
    warning: 'text-yellow-400',
    success: 'text-green-400',
    error: 'text-red-400'
  }[type];

  const icon = {
    warning: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
      </svg>
    ),
    success: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
      </svg>
    ),
    error: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
      </svg>
    )
  }[type];

  return (
    <div className={`fixed top-4 right-4 z-50 border rounded-lg p-4 shadow-lg ${bgColor} animate-fade-in`}>
      <div className="flex items-start">
        <div className={`flex-shrink-0 ${iconColor}`}>
          {icon}
        </div>
        <div className="ml-3">
          <p className={`text-sm font-medium ${textColor}`}>
            {message}
          </p>
        </div>
        <button
          onClick={onClose}
          className="ml-auto flex-shrink-0 text-gray-400 hover:text-gray-600"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

// Format currency for display
const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

const PriceBreakupPopup: React.FC<PriceBreakupPopupProps> = ({
  isOpen,
  onClose,
  onSave,
  salesOrderNumber,
  customerName,
  productModule,
  pricePerWp,
  confirmedSellingPrice,
  existingData
}) => {
  const [formData, setFormData] = useState<Omit<PriceBreakupData, 'totalAllocatedCost' | 'createdBy'>>({
    salesOrderNumber: '',
    pricePerWp:'',
    customerName: '',
    productModule: '',
    moduleInsurance: 0,
    interestOnPaymentTerms: 0,
    freight: 0,
    hedgingCost: 0,
    workingCapitalCost: 0,
    spares: 0,
    contingency: 0,
  });

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [toast, setToast] = useState<{ message: string; type: 'warning' | 'success' | 'error' } | null>(null);
  const { createBreakup, updateBreakup } = usePriceBreakupStore();

  // Calculate total allocated cost
  const totalAllocatedCost = React.useMemo(() => {
    return (
      formData.moduleInsurance +
      formData.interestOnPaymentTerms +
      formData.freight +
      formData.hedgingCost +
      formData.workingCapitalCost +
      formData.spares +
      formData.contingency
    );
  }, [formData]);

  // Check if total allocated cost exceeds confirmed selling price
  const exceedsConfirmedPrice = totalAllocatedCost > confirmedSellingPrice;

  // Initialize form data when component opens or props change
  useEffect(() => {
    if (isOpen) {
      if (existingData) {
        setFormData({
          salesOrderNumber: existingData.salesOrderNumber,
          pricePerWp:existingData.pricePerWp,
          customerName: existingData.customerName,
          productModule: existingData.productModule,
          moduleInsurance: existingData.moduleInsurance,
          interestOnPaymentTerms: existingData.interestOnPaymentTerms,
          freight: existingData.freight,
          hedgingCost: existingData.hedgingCost,
          workingCapitalCost: existingData.workingCapitalCost,
          spares: existingData.spares,
          contingency: existingData.contingency,
        });
      } else {
        setFormData({
          salesOrderNumber,
          customerName,
          pricePerWp,
          productModule,
          moduleInsurance: 0,
          interestOnPaymentTerms: 0,
          freight: 0,
          hedgingCost: 0,
          workingCapitalCost: 0,
          spares: 0,
          contingency: 0,
        });
      }
      setErrors({});
    }
  }, [isOpen, existingData, salesOrderNumber, customerName, productModule,pricePerWp]);

  const showToast = (message: string, type: 'warning' | 'success' | 'error') => {
    setToast({ message, type });
  };

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    const numericValue = field === 'salesOrderNumber' || field === 'customerName' || field === 'productModule'
      ? value
      : parseFloat(value) || 0;

    setFormData(prev => ({
      ...prev,
      [field]: numericValue
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }

    // Clear the total cost error when any field changes
    if (errors.totalAllocatedCost) {
      setErrors(prev => ({
        ...prev,
        totalAllocatedCost: ''
      }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.salesOrderNumber.trim()) {
      newErrors.salesOrderNumber = 'Sales Order Number is required';
    }
    if (!formData.customerName.trim()) {
      newErrors.customerName = 'Customer Name is required';
    }
    if (!formData.productModule.trim()) {
      newErrors.productModule = 'Product/Module is required';
    }

    // Validate that total allocated cost doesn't exceed confirmed selling price
    if (exceedsConfirmedPrice) {
      newErrors.totalAllocatedCost = `Total allocated cost (₹${totalAllocatedCost.toLocaleString('en-IN')}) exceeds confirmed selling price (₹${confirmedSellingPrice.toLocaleString('en-IN')})`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    // Show warning toast if cost exceeds selling price but still allow saving
    if (exceedsConfirmedPrice) {
      showToast(
        `Warning: Total allocated cost exceeds confirmed selling price by ₹${(totalAllocatedCost - confirmedSellingPrice).toLocaleString('en-IN')}`,
        'warning'
      );
    } else {
      showToast(
        existingData ? 'Price breakup updated successfully!' : 'Price breakup saved successfully!',
        'success'
      );
    }

    const payload = {
      ...formData,
        pricePerWp: String(formData.pricePerWp),
      totalAllocatedCost,
      createdBy: "Current User",
    };

    try {
      if (existingData?.id) {
        await updateBreakup(existingData.id, payload);
      } else {
        await createBreakup(payload);
      }

      // Call the onSave callback
      onSave(payload);

      // Close popup after a short delay to show the toast
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (error) {
      showToast('Failed to save price breakup', 'error');
      console.error('Error saving price breakup:', error);
    }
  };

  const handleReset = () => {
    setFormData({
      salesOrderNumber,
      customerName,
      pricePerWp,
      productModule,
      moduleInsurance: 0,
      interestOnPaymentTerms: 0,
      freight: 0,
      hedgingCost: 0,
      workingCapitalCost: 0,
      spares: 0,
      contingency: 0,
    });
    setErrors({});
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

      {/* Toast Notification */}
      {toast && (
        <ToastNotification
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Side Popup */}
      <div className="fixed inset-0 z-50 flex justify-end">
        <div
          className="bg-white rounded-l-lg p-6 w-full max-w-2xl h-full overflow-y-auto transform transition-transform duration-300 ease-in-out"
          style={{
            boxShadow: "-4px 0 16px rgba(0, 0, 0, 0.1)"
          }}
        >
          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Cost BreakUp
                  </h3>
                  <button
                    onClick={onClose}
                    className="text-white hover:text-gray-200 text-3xl font-light bg-blue-700 hover:bg-blue-800 w-10 h-10 rounded-full flex items-center justify-center transition-colors"
                  >
                    ×
                  </button>
                </div>

<div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    <div>
      <label className="block text-sm font-medium text-blue-700 mb-1">
        Product
      </label>
      <div className="text-lg font-semibold text-blue-900">
        {productModule}
      </div>
    </div>
    
    <div>
      <label className="block text-sm font-medium text-blue-700 mb-1">
        Price per Wp
      </label> {/* Updated label */}
      <div className="text-lg font-semibold text-blue-900">
 ₹{formData.pricePerWp || pricePerWp}
      </div>
     
    </div>
  </div>
  
 
</div>
              </div>

              {/* Cost Breakdown Inputs */}
              <div className="space-y-4">
                <h4 className="text-md font-semibold text-gray-700">
                  Cost Breakdown Details
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Module Insurance (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.moduleInsurance}
                      onChange={(e) => handleInputChange('moduleInsurance', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Interest on Payment Terms (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.interestOnPaymentTerms}
                      onChange={(e) => handleInputChange('interestOnPaymentTerms', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Freight (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.freight}
                      onChange={(e) => handleInputChange('freight', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Hedging Cost (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.hedgingCost}
                      onChange={(e) => handleInputChange('hedgingCost', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Working Capital Cost (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.workingCapitalCost}
                      onChange={(e) => handleInputChange('workingCapitalCost', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Spares (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.spares}
                      onChange={(e) => handleInputChange('spares', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Contingency (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.contingency}
                      onChange={(e) => handleInputChange('contingency', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* Total Cost Summary */}
              <div className={`p-6 rounded-xl border ${
                exceedsConfirmedPrice 
                  ? 'bg-red-50 border-red-200' 
                  : 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200'
              }`}>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Total Allocated Cost (₹)
                </label>
                <div className={`text-3xl font-bold mb-2 ${
                  exceedsConfirmedPrice ? 'text-red-600' : 'text-blue-600'
                }`}>
                  ₹{totalAllocatedCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
               
                {exceedsConfirmedPrice && (
                  <p className="text-sm text-red-600 font-medium mt-2">
                    Exceeds by: ₹{(totalAllocatedCost - confirmedSellingPrice).toLocaleString('en-IN')}
                  </p>
                )}
              </div>

              {/* Validation Error */}
              {errors.totalAllocatedCost && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <svg className="w-5 h-5 text-red-600 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <span className="text-sm font-medium text-red-800">
                        Validation Error
                      </span>
                      <p className="text-sm text-red-700 mt-1">
                        {errors.totalAllocatedCost}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 px-6 py-5 bg-gray-50 flex-shrink-0">
            <div className="flex justify-between items-center">
              <button
                onClick={handleReset}
                className="px-6 py-3 text-base border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
              >
                Reset
              </button>
              
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="px-6 py-3 text-base border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-6 py-3 text-base bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm"
                >
                  {existingData ? 'Update Price Breakup' : 'Save Price Breakup'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PriceBreakupPopup;
export type { PriceBreakupData };