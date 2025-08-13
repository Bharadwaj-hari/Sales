import React, { useState, useEffect } from 'react';
import { CalendarEvent } from './types';
import { formatToScheduleX } from './CalenderExample';
import Modal from '../Modal/Modal';
import DatePicker from '../DatePicker/DatePicker';

interface AddEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (event: CalendarEvent) => void;
  initialStart?: string;
}

const AddEventModal: React.FC<AddEventModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialStart
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);

  useEffect(() => {
    if (initialStart) {
      const start = new Date(initialStart);
      const end = new Date(start.getTime() + 60 * 60 * 1000);
      setStartDate(start);
      setEndDate(end);
    }
  }, [initialStart]);

  const handleSubmit = () => {
    if (!title || !startDate || !endDate) {
      alert('Title and both start and end date/time are required');
      return;
    }

    if (startDate >= endDate) {
      alert('Start date/time must be before end date/time');
      return;
    }

    const newEvent: CalendarEvent = {
      id: Date.now().toString(),
      title,
      description,
      start: formatToScheduleX(startDate),
      end: formatToScheduleX(endDate),
    };

    onSave(newEvent);
    setTitle('');
    setDescription('');
    setStartDate(null);
    setEndDate(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      title="Add New Event"
      confirmLabel="Add Event"
      onConfirm={handleSubmit}
    >
      <div className="flex flex-col gap-4 mb-4">
        <input
          type="text"
          className="border rounded p-2 w-full"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          placeholder="Description"
          className="border rounded p-2 w-full"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div className="flex gap-4 mb-4">
          {/* Start Date + Time */}
          <div className="flex-1 h-10">
            <label className="text-sm text-gray-600 mb-1 block">Start Date</label>
            <DatePicker
              selectedDate={startDate}
              onChange={(date) => {
                if (date) {
                  const selected = new Date(date as Date);
                  const current = startDate ?? new Date();
                  selected.setHours(current.getHours());
                  selected.setMinutes(current.getMinutes());
                  setStartDate(selected);
                }
              }}
              mode="single"
              placeholder="Pick start date"
            />
            <div className="mt-2 flex gap-2">
              <select
                value={startDate?.getHours() ?? ''}
                onChange={(e) => {
                  if (startDate) {
                    const updated = new Date(startDate);
                    updated.setHours(parseInt(e.target.value));
                    setStartDate(updated);
                  }
                }}
                className="border rounded p-1 w-full"
              >
                <option value="">HH</option>
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i}>
                    {i.toString().padStart(2, '0')}
                  </option>
                ))}
              </select>
              <select
                value={startDate?.getMinutes() ?? ''}
                onChange={(e) => {
                  if (startDate) {
                    const updated = new Date(startDate);
                    updated.setMinutes(parseInt(e.target.value));
                    setStartDate(updated);
                  }
                }}
                className="border rounded p-1 w-full"
              >
                <option value="">MM</option>
                {Array.from({ length: 60 }, (_, i) => (
                  <option key={i} value={i}>
                    {i.toString().padStart(2, '0')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* End Date + Time */}
          <div className="flex-1 h-10">
            <label className="text-sm text-gray-600 mb-1 block">End Date</label>
            <DatePicker
              selectedDate={endDate}
              onChange={(date) => {
                if (date) {
                  const selected = new Date(date as Date);
                  const current = endDate ?? new Date();
                  selected.setHours(current.getHours());
                  selected.setMinutes(current.getMinutes());
                  setEndDate(selected);
                }
              }}
              mode="single"
              placeholder="Pick end date"
            />
            <div className="mt-2 flex gap-2">
              <select
                value={endDate?.getHours() ?? ''}
                onChange={(e) => {
                  if (endDate) {
                    const updated = new Date(endDate);
                    updated.setHours(parseInt(e.target.value));
                    setEndDate(updated);
                  }
                }}
                className="border rounded p-1 w-full"
              >
                <option value="">HH</option>
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={i}>
                    {i.toString().padStart(2, '0')}
                  </option>
                ))}
              </select>
              <select
                value={endDate?.getMinutes() ?? ''}
                onChange={(e) => {
                  if (endDate) {
                    const updated = new Date(endDate);
                    updated.setMinutes(parseInt(e.target.value));
                    setEndDate(updated);
                  }
                }}
                className="border rounded p-1 w-full"
              >
                <option value="">MM</option>
                {Array.from({ length: 60 }, (_, i) => (
                  <option key={i} value={i}>
                    {i.toString().padStart(2, '0')}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default AddEventModal;
