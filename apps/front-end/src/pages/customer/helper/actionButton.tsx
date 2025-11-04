// components/ActionButtons.tsx
import React from 'react';

interface ActionButtonsProps {
  rowData: any;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent, isDraft?: boolean) => void;
  onCancel: () => void;
  onEdit?: () => void;
  showEditButton?: boolean;
}

export const ActionButtons: React.FC<ActionButtonsProps> = React.memo(({
  rowData,
  isSubmitting,
  onSubmit,
  onCancel,
  onEdit,
  showEditButton = false
}) => {
  const handleDraftClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onSubmit(e, true);
  };

  const handleSubmitClick = (e: React.MouseEvent) => {
    e.preventDefault();
    onSubmit(e, false);
  };

  if (showEditButton && onEdit) {
    return (
      <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
        <button
          type="button"
          onClick={onEdit}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          Edit Customer
        </button>
      </div>
    );
  }

  return (
    <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
      <button
        type="button"
        onClick={onCancel}
        className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
      >
        {rowData ? 'Reset Changes' : 'Cancel'}
      </button>
      
      <button
        type="button"
        onClick={handleDraftClick}
        disabled={isSubmitting}
        className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium focus:ring-2 focus:ring-gray-500 focus:outline-none"
      >
        {isSubmitting ? 'Saving...' : 'Save as Draft'}
      </button>
      
      <button
        type="button"
        onClick={handleSubmitClick}
        disabled={isSubmitting}
        className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
      >
        {isSubmitting 
          ? 'Sending...' 
          : rowData 
            ? 'Update Customer' 
            : 'Send for Approval'
        }
      </button>
    </div>
  );
});