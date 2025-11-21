import React, { useEffect, useRef } from "react";

interface ProformaInvoicePopupProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (customerPO: string, poDate: string) => void;
  customerPO: string;
  setCustomerPO: (value: string) => void;
  poDate: string;
  setPoDate: (value: string) => void;
  isFirstVersion: boolean;
  existingPOData: { customerPO: string; poDate: string } | null;
}

const ProformaInvoicePopup: React.FC<ProformaInvoicePopupProps> = ({
  isOpen,
  onClose,
  onGenerate,
  customerPO,
  setCustomerPO,
  poDate,
  setPoDate,
  isFirstVersion,
  existingPOData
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
      const firstInput = popupRef.current.querySelector('input');
      if (firstInput) {
        setTimeout(() => firstInput.focus(), 100);
      }
    }
  }, [isOpen]);

  const handleGenerate = () => {
    onGenerate(customerPO, poDate);
  };

  const handleInputChange = (setter: (value: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setter(e.target.value);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Delete') {
      e.stopPropagation();
    }
  };

  if (!isOpen) return null;

// In ProformaInvoicePopup component, update the rendering logic:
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
          {!existingPOData 
            ? "Please enter Customer Purchase Order details"
            : "You can use existing PO details or enter new ones"}
        </p>

        {/* Show existing PO info if available */}
        {existingPOData && (
          <div className="mb-4 p-4 bg-blue-50 rounded-md">
            <h3 className="font-medium text-blue-800 mb-2">Existing PO Details</h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="font-medium">Customer PO:</span> {existingPOData.customerPO}
              </div>
              <div>
                <span className="font-medium">PO Date:</span> {existingPOData.poDate}
              </div>
              <p className="text-blue-600 text-xs mt-2">
                You can use these details or enter new ones below.
              </p>
            </div>
          </div>
        )}

        {/* Always show inputs - user can choose to use existing or enter new */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Customer PO Number *
          </label>
          <input
            type="text"
            value={customerPO}
            onChange={(e) => setCustomerPO(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter Customer PO Number"
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
            autoFocus
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            PO Date *
          </label>
          <input
            type="date"
            value={poDate}
            onChange={(e) => setPoDate(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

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
            onClick={() => handleGenerate(customerPO, poDate)}
            disabled={!customerPO.trim() || !poDate}
            className={`px-4 py-2 rounded text-white transition-colors ${
              !customerPO.trim() || !poDate
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
            type="button"
          >
            Generate Proforma Invoice
          </button>
        </div>
      </div>
    </div>
  </>
);
};

export default ProformaInvoicePopup;