import React, { useState, useRef, useEffect } from 'react';
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameDay,
  isToday,
  isWithinInterval,
} from 'date-fns';

interface DateRange {
  startDate: Date | null;
  endDate: Date | null;
}

interface DatePickerProps {
  selectedDate: Date | DateRange | null;
  onChange: (date: Date | DateRange | null) => void;
  placeholder?: string;
  isClearable?: boolean;
  mode?: 'single' | 'range';
}

const CalendarIcon = () => (
  <svg
    className="w-4 h-4 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
    fill="currentColor"
    viewBox="0 0 20 20"
  >
    <path
      fillRule="evenodd"
      d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0
        002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1
        1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0
        000 2h8a1 1 0 100-2H6z"
      clipRule="evenodd"
    />
  </svg>
);

const DatePicker: React.FC<DatePickerProps> = ({
  selectedDate,
  onChange,
  placeholder = 'Select a date',
  isClearable = true,
  mode = 'single',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [range, setRange] = useState<DateRange>({ startDate: null, endDate: null });
  const datePickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (mode === 'range' && selectedDate && typeof selectedDate === 'object' && 'startDate' in selectedDate) {
      setRange({
        startDate: selectedDate.startDate ?? null,
        endDate: selectedDate.endDate ?? null,
      });
    }
  }, [selectedDate, mode]);

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const firstDayOfMonth = startOfMonth(currentMonth).getDay();
  const emptyCellsBefore = Array.from({ length: firstDayOfMonth });

  const handleDayClick = (day: Date) => {
    if (mode === 'single') {
      onChange(day);
      setIsOpen(false);
    } else {
      if (!range.startDate || (range.startDate && range.endDate)) {
        const newRange = { startDate: day, endDate: null };
        setRange(newRange);
        onChange(newRange);
      } else {
        const newRange =
          day < range.startDate
            ? { startDate: day, endDate: range.startDate }
            : { startDate: range.startDate, endDate: day };
        setRange(newRange);
        onChange(newRange);
      }
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(null);
    setRange({ startDate: null, endDate: null });
    setIsOpen(false);
  };

  const renderRangeInputs = () => (
    <div
      className="flex items-center w-full rounded-md shadow-sm cursor-pointer relative h-full"
      onClick={() => setIsOpen(!isOpen)}
    >
      <div className="relative w-full max-w-[112px] h-full">
        <input
          type="text"
          readOnly
          value={range.startDate ? format(range.startDate, 'MMM dd, yyyy') : 'Start date'}
          className="bg-transparent h-full hover:cursor-pointer focus:outline-none text-sm px-2 py-1 border border-gray-200 rounded rounded-tr-none rounded-br-none w-full pr-6"
        />
        {range.startDate && isClearable && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              const newRange = { startDate: null, endDate: range.endDate };
              setRange(newRange);
              onChange(newRange);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-gray-800 border border-black rounded-full w-3 h-3 text-xs text-white flex items-center justify-center"
          >
            ×
          </button>
        )}
        {!range.startDate && <CalendarIcon />}
      </div>
      <div className="relative w-full max-w-[115px] h-full">
        <input
          type="text"
          readOnly
          value={range.endDate ? format(range.endDate, 'MMM dd, yyyy') : 'End date'}
          className="bg-transparent h-full hover:cursor-pointer focus:outline-none text-sm px-3 py-1 border border-gray-200 rounded w-full pr-6"
        />
        {range.endDate && isClearable && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              const newRange = { startDate: range.startDate, endDate: null };
              setRange(newRange);
              onChange(newRange);
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-gray-800 border border-black rounded-full w-3 h-3 text-xs text-white flex items-center justify-center"
          >
            ×
          </button>
        )}
        {!range.endDate && <CalendarIcon />}
      </div>
    </div>

  );

  return (
    <div className="relative inline-block h-full" ref={datePickerRef}>
      <div className="h-full">
        {mode === 'single' ? (
          <div
            className="relative max-w-[135px] h-full bg-white border border-gray-300 rounded-md shadow-sm cursor-pointer px-3"
            onClick={() => setIsOpen(!isOpen)}
          >
            <input
              type="text"
              readOnly
              value={
                selectedDate && typeof selectedDate === 'object' && !('startDate' in selectedDate)
                  ? format(selectedDate, 'MMM dd, yyyy')
                  : 'Choose date'
              }
              placeholder={placeholder}
              className="w-full h-full bg-transparent pr-6 hover:cursor-pointer focus:outline-none text-sm"
            />
            {selectedDate && isClearable && typeof selectedDate === 'object' && !('startDate' in selectedDate) && (
              <button
                onClick={handleClear}
                className="absolute right-2 top-1/2 -translate-y-1/2 border border-black rounded-full w-4 h-4 text-xs text-white bg-gray-700 flex items-center justify-center z-10"
              >
                ×
              </button>
            )}
            {!(selectedDate && typeof selectedDate === 'object' && !('startDate' in selectedDate)) && (
              <CalendarIcon />
            )}
          </div>
        ) : (
          renderRangeInputs()
        )}

        {isOpen && (
          <div className="absolute z-10 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg p-4 w-64">
            <div className="flex justify-between items-center mb-3">
              <button
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-600"
              >
                ‹
              </button>
              <span className="font-semibold text-gray-800">{format(currentMonth, 'MMMM yyyy')}</span>
              <button
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-600"
              >
                ›
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-sm">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
                <div key={day} className="font-medium text-gray-500">
                  {day}
                </div>
              ))}
              {emptyCellsBefore.map((_, i) => (
                <div key={i} className="p-2" />
              ))}
              {daysInMonth.map(day => {
                const isStart = range.startDate && isSameDay(day, range.startDate);
                const isEnd = range.endDate && isSameDay(day, range.endDate);
                const inRange = range.startDate && range.endDate && isWithinInterval(day, { start: range.startDate, end: range.endDate });
                const isSelected =
                  mode === 'single' &&
                  selectedDate &&
                  typeof selectedDate === 'object' &&
                  !('startDate' in selectedDate) &&
                  isSameDay(day, selectedDate);

                return (
                  <div
                    key={day.toISOString()}
                    onClick={() => handleDayClick(day)}
                    className={`p-2 rounded-full cursor-pointer transition-colors duration-100
                      ${isSelected || isStart || isEnd ? 'bg-blue-600 text-white' : ''}
                      ${inRange && !isStart && !isEnd ? 'bg-blue-100 text-blue-700' : ''}
                      ${isToday(day) && !isSelected ? 'border border-blue-400' : 'hover:bg-gray-100 text-gray-700'}`}
                  >
                    {format(day, 'd')}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DatePicker;
