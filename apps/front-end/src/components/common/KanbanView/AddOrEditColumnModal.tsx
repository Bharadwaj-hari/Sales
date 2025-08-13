import React, { useEffect, useState } from 'react';
import Modal from '../Modal/Modal';
import { Column } from './types';
import { CreateKanbanColumnData } from 'store/store.interface';


interface AddOrEditColumnModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data:CreateKanbanColumnData) => void;
  columnToEdit?: Column | null;
}

const AddOrEditColumnModal: React.FC<AddOrEditColumnModalProps> = ({
  isOpen,
  onClose,
  onSave,
  columnToEdit,
}) => {

  const [title, setTitle] = useState('');
  const [wipLimit, setWipLimit] = useState<number | ''>('');
  const isEdit = Boolean(columnToEdit);

  useEffect(() => {
    if (columnToEdit) {
      setTitle(columnToEdit.title);
      setWipLimit(columnToEdit.wipLimit ?? '');
    } else {
      setTitle('');
      setWipLimit('');
    }
  }, [columnToEdit, isOpen]);

  const handleConfirm = () => {
    // if (!title.trim()) return alert('Title is required');
    onSave({ title: title.trim(), maxTasks: wipLimit ? Number(wipLimit) : undefined });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      onConfirm={handleConfirm}
      title={isEdit ? 'Edit Column' : 'Add Column'}
      subTitle={isEdit ? 'Update your column details' : 'Provide details for the new column'}
      confirmLabel={isEdit ? 'Update' : 'Add'}
    >
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Column Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter column name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            WIP Limit (optional)
          </label>
          <input
            type="number"
            min="0"
            value={wipLimit}
            onChange={(e) => setWipLimit(e.target.value === '' ? '' : Number(e.target.value))}
            className="w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Max cards allowed in column"
          />
        </div>
      </div>
    </Modal>
  );
};

export default AddOrEditColumnModal;
