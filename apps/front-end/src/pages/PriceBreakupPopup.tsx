// components/PriceBreakupPopup.tsx
import React, { useState, useEffect } from 'react';

interface PriceBreakupData {
  id?: string;
  salesOrderNumber: string;
  customerName: string;
  productModule: string;
  confirmedSellingPrice: number;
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
  confirmedSellingPrice: number;
  existingData?: PriceBreakupData | null;
}

const PriceBreakupPopup: React.FC<PriceBreakupPopupProps> = ({
  isOpen,
  onClose,
  onSave,
  salesOrderNumber,
  customerName,
  productModule,
  confirmedSellingPrice,
  existingData
}) => {
  const [formData, setFormData] = useState<Omit<PriceBreakupData, 'totalAllocatedCost' | 'createdBy'>>({
    salesOrderNumber: '',
    customerName: '',
    productModule: '',
    confirmedSellingPrice: 0,
    moduleInsurance: 0,
    interestOnPaymentTerms: 0,
    freight: 0,
    hedgingCost: 0,
    workingCapitalCost: 0,
    spares: 0,
    contingency: 0,
  });

  const [errors, setErrors] = useState<{ [key: string]: string }>({});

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
          customerName: existingData.customerName,
          productModule: existingData.productModule,
          confirmedSellingPrice: existingData.confirmedSellingPrice,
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
          productModule,
          confirmedSellingPrice,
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
  }, [isOpen, existingData, salesOrderNumber, customerName, productModule, confirmedSellingPrice]);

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
      newErrors.totalAllocatedCost = `Total allocated cost (₹${totalAllocatedCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}) cannot exceed the confirmed selling price (₹${confirmedSellingPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validateForm()) {
      return;
    }

    const saveData: PriceBreakupData = {
      ...formData,
      totalAllocatedCost,
      createdBy: 'Current User', // This should come from your auth context
      createdAt: existingData?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...(existingData?.id && { id: existingData.id })
    };

    onSave(saveData);
    onClose();
  };

  const handleReset = () => {
    setFormData({
      salesOrderNumber,
      customerName,
      productModule,
      confirmedSellingPrice,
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
      {/* Overlay Background - Matching ProformaInvoice popup style */}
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
                    Cost Breakdown
                  </h3>
                  <button
                    onClick={onClose}
                    className="text-white hover:text-gray-200 text-3xl font-light bg-blue-700 hover:bg-blue-800 w-10 h-10 rounded-full flex items-center justify-center transition-colors"
                  >
                    ×
                  </button>
                </div>

                {/* Display-only information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">
                      Sales Order Number
                    </label>
                    <div className="text-sm text-gray-900 font-medium">{salesOrderNumber}</div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">
                      Customer Name
                    </label>
                    <div className="text-sm text-gray-900 font-medium">{customerName}</div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">
                      Product / Module
                    </label>
                    <div className="text-sm text-gray-900 font-medium">{productModule}</div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">
                      Confirmed Selling Price
                    </label>
                    <div className="text-sm text-gray-900 font-medium">
                      ₹{confirmedSellingPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Cost Breakdown Inputs */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
                  Cost Components
                </h3>
                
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
                <p className="text-sm text-gray-600 mb-2">
                  Sum of all cost components
                </p>
                {exceedsConfirmedPrice && (
                  <p className="text-sm text-red-600 font-medium">
                    ⚠️ Exceeds confirmed selling price by ₹{(totalAllocatedCost - confirmedSellingPrice).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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

              {existingData && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <svg className="w-5 h-5 text-yellow-600 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <div>
                      <span className="text-sm font-medium text-yellow-800">
                        Editing existing price breakup
                      </span>
                      <p className="text-sm text-yellow-700 mt-1">
                        Last updated: {existingData.updatedAt ? new Date(existingData.updatedAt).toLocaleString() : 'N/A'}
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
                  disabled={exceedsConfirmedPrice}
                  className={`px-6 py-3 text-base rounded-lg transition-colors font-medium shadow-sm ${
                    exceedsConfirmedPrice
                      ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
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