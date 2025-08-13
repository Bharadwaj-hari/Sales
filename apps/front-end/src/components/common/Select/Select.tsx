import React, { useState, useRef, useEffect } from 'react';

export interface MultiSelectOption<T> {
  value: T;
  label: string;
  [key: string]: any;
}

interface MultiSelectDropdownProps<T> {
  options: MultiSelectOption<T>[];
  selectedOptions: MultiSelectOption<T>[];
  onChange: (selected: MultiSelectOption<T>[]) => void;
  multiple?: boolean;
  placeholder?: string;
  className?: string;
  optionRenderer?: (option: MultiSelectOption<T>) => React.ReactNode;
  selectedItemRenderer?: (option: MultiSelectOption<T>) => React.ReactNode;
}

const MultiSelectDropdown = <T,>({
  options,
  selectedOptions,
  onChange,
  multiple = true,
  placeholder = 'Select items',
  className = '',
  optionRenderer,
  selectedItemRenderer,
}: MultiSelectDropdownProps<T>) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleToggleOption = (option: MultiSelectOption<T>) => {
    const isSelected = selectedOptions.some(item => item.value === option.value);
    if (multiple) {
      onChange(
        isSelected
          ? selectedOptions.filter(item => item.value !== option.value)
          : [...selectedOptions, option]
      );
    } else {
      onChange(isSelected ? [] : [option]);
      setIsOpen(false);
    }
    inputRef.current?.focus();
  };

  const handleClearSingle = () => {
    onChange([]);
    inputRef.current?.focus();
  };

  const handleRemoveSelected = (optionToRemove: MultiSelectOption<T>) => {
    onChange(selectedOptions.filter(item => item.value !== optionToRemove.value));
    inputRef.current?.focus();
  };

  const isSelected = selectedOptions.length > 0;

  return (
    <div className={`relative w-full h-full ${className}`} ref={dropdownRef}>
      <div
        className="flex items-center h-full min-w-[120px] px-2 bg-white border border-gray-300 rounded-md shadow-sm cursor-pointer focus-within:ring-2 focus-within:ring-blue-500"
        onClick={() => {
          setIsOpen((prev) => !prev);
          inputRef.current?.focus();
        }}
      >
        {multiple ? (
          <div className="flex items-center justify-between w-full">
            <span className={`text-sm truncate ${isSelected ? 'text-gray-800' : 'text-gray-500'}`}>
              {isSelected ? `${selectedOptions.length} selected` : placeholder}
            </span>
            <svg
              className={`w-4 h-4 ml-2 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        ) : (
          <div className="flex items-center w-full justify-between">
            <span
              className={`text-sm truncate ${isSelected ? 'text-gray-800' : 'text-gray-500'
                }`}
            >
              {isSelected
                ? selectedItemRenderer
                  ? selectedItemRenderer(selectedOptions[0])
                  : selectedOptions[0].label
                : placeholder}
            </span>
            {isSelected ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleClearSingle();
                }}
                className="ml-2 text-gray-400 hover:text-gray-600 bg-gray-600  rounded-full focus:outline-none"
                aria-label={`Clear ${selectedOptions[0].label}`}
              >
                <svg className="w-2 text-white m-1 h-2" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            ) : (
              <svg
                className={`w-4 h-4 ml-2 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                  }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            )}
          </div>
        )}
      </div>

      {isOpen && (
        <ul
          className="absolute z-[9999] mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto text-sm"
          role="listbox"
        >
          {options.length === 0 && (
            <li className="px-3 py-2 text-gray-500">No options</li>
          )}
          {options.map((option, index) => {
            const isOptionSelected = selectedOptions.some(item => item.value === option.value);
            return (
              <li
                key={index}
                className={`px-3 z-[9999] py-2 cursor-pointer hover:bg-blue-50 flex items-center ${isOptionSelected ? 'bg-blue-100' : ''
                  }`}
                onClick={() => handleToggleOption(option)}
                role="option"
                aria-selected={isOptionSelected}
              >
                {optionRenderer ? optionRenderer(option) : option.label}
                {isOptionSelected && multiple && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveSelected(option);
                    }}
                    className="ml-auto text-blue-600"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default MultiSelectDropdown;
