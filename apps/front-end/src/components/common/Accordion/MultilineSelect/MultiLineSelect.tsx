import { useState, useRef, useEffect } from "react";

interface Option {
  value: string;
  label: string;
  fullAddress?: string;
}

interface Props {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const MultiLineSelect: React.FC<Props> = ({ options, value, onChange, disabled }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find(o => o.value === value);

  return (
    <div className="relative w-full" ref={containerRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-2 border border-gray-300 rounded-md text-left focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {selectedOption ? (
          <div className="whitespace-normal break-words">{selectedOption.label} {selectedOption.fullAddress}</div>
        ) : (
          "- Select -"
        )}
      </button>

      {isOpen && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
          {options.map((option) => (
            <div
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className="cursor-pointer p-2 hover:bg-gray-100 text-sm whitespace-normal break-words"
            >
              {option.label} {option.fullAddress}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MultiLineSelect;
