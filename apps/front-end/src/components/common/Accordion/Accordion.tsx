import React, { useState } from 'react';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

interface AccordionItem {
  title: string;
  content: React.ReactNode;
}

interface AccordionProps {
  items: AccordionItem[];
  multipleOpen?: boolean;
  defaultOpenIndexes?: number[];
  className?: string;
}

const Accordion: React.FC<AccordionProps> = ({
  items,
  multipleOpen = false,
  defaultOpenIndexes = [],
  className = ''
}) => {
  const [openIndexes, setOpenIndexes] = useState<number[]>(defaultOpenIndexes);

  const toggleItem = (index: number) => {
    setOpenIndexes(prev => {
      if (multipleOpen) {
        return prev.includes(index)
          ? prev.filter(i => i !== index)
          : [...prev, index];
      } else {
        return prev.includes(index) ? [] : [index];
      }
    });
  };

  return (
    <div className={`w-full ${className} rounded-md border border-gray-100 shadow`}>
      {items.map((item, index) => {
        const isOpen = openIndexes.includes(index);
        return (
          <div
            key={index}
            className={`${index !== items.length - 1 ? 'border-b border-gray-300' : ''}  border-gray-200 transition-all duration-300`}
          >
            <button
              onClick={() => toggleItem(index)}
              className={`w-full ${isOpen ? 'bg-blue-100' : ''} flex items-center justify-between px-4 rounded-md py-3 text-left text-gray-800 hover:bg-blue-100 focus:outline-none`}
            >
              <span className={`font-medium ${isOpen ? 'text-blue-800' : ''} text-sm`}>{item.title}</span>
              <ExpandMoreIcon  fontSize='small'
                className={`w-3 h-3 transform bg-gray-300 text-white rounded-full transition-transform duration-300 ${isOpen ? 'rotate-180' : ''
                  }`}
              />
            </button>
            <div
              className={`overflow-hidden transition-all duration-300 px-4 ${isOpen ? 'max-h-[500px] py-2' : 'max-h-0 py-0'
                }`}
            >
              <div className="text-gray-600 text-sm">{item.content}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default Accordion;
