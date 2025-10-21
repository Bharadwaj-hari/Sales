import React, { useRef, useState, useEffect } from 'react';

interface Column {
  id: string;
  label: string;
  align?: 'left' | 'center' | 'right';
  width?: string;
  format?: (value: any, row: any) => string | React.ReactNode;
}

interface OrderServerTableProps {
  columns: Column[];
  data: any[];
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  emptyMessage?: string;
  className?: string;
  onRowClick?: (row: any) => void;
  renderRow?: (row: any, rowIndex: number) => React.ReactNode; // New prop for custom row rendering
}

// Tooltip component - Now outside the table flow
const Tooltip: React.FC<{ 
  content: string | React.ReactNode; 
  show: boolean; 
  position: { x: number; y: number };
  targetRect: DOMRect | null;
}> = ({ content, show, position, targetRect }) => {
  if (!show || !targetRect) return null;

  return (
    <div
      className="fixed z-50 px-3 py-2 text-sm text-white bg-gray-900 rounded-md shadow-lg max-w-xs pointer-events-none"
      style={{
        left: targetRect.left + window.scrollX,
        top: targetRect.bottom + window.scrollY + 5,
        minWidth: targetRect.width,
      }}
    >
      {content}
    </div>
  );
};

// Cell component with truncation and tooltip
const TableCell: React.FC<{
  value: any;
  column: Column;
  row: any;
  onRowClick?: (row: any) => void;
  formatValue: (value: any, row: any, column: Column) => string | React.ReactNode;
  onCellHover: (content: string | React.ReactNode, rect: DOMRect, column: Column) => void;
  onCellLeave: () => void;
}> = ({ value, column, row, onRowClick, formatValue, onCellHover, onCellLeave }) => {
  const cellRef = useRef<HTMLTableCellElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const checkOverflow = () => {
      if (cellRef.current) {
        const element = cellRef.current;
        const isTextOverflowing = element.scrollWidth > element.clientWidth;
        setIsOverflowing(isTextOverflowing);
      }
    };

    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    
    return () => window.removeEventListener('resize', checkOverflow);
  }, [value]);

  const handleMouseEnter = (e: React.MouseEvent) => {
    if (isOverflowing && cellRef.current) {
      const rect = cellRef.current.getBoundingClientRect();
      onCellHover(formatValue(value, row, column), rect, column);
    }
  };

  const handleMouseLeave = () => {
    if (isOverflowing) {
      onCellLeave();
    }
  };

  const formattedValue = formatValue(value, row, column);

  return (
    <td
      ref={cellRef}
      className={`px-3 py-4 text-sm text-gray-900 ${getAlignmentClass(column.align)} ${
        column.id === 'progress' ? 'overflow-visible whitespace-normal' : 'whitespace-nowrap overflow-hidden text-ellipsis'
      }`}
      onClick={() => onRowClick?.(row)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ 
        maxWidth: column.width || '200px',
        width: column.width || 'auto'
      }}
    >
      {formattedValue}
    </td>
  );
};

// Helper function for alignment
const getAlignmentClass = (align?: string) => {
  switch (align) {
    case 'center':
      return 'text-center';
    case 'right':
      return 'text-right';
    default:
      return 'text-left';
  }
};

export const OrderServerTable: React.FC<OrderServerTableProps> = ({
  columns,
  data,
  total,
  page,
  pageSize,
  loading,
  onPageChange,
  onPageSizeChange,
  emptyMessage = 'No data available',
  className = '',
  onRowClick,
  renderRow // Destructure the new prop
}) => {
  const totalPages = Math.ceil(total / pageSize);
  const [tooltip, setTooltip] = useState<{
    content: string | React.ReactNode;
    show: boolean;
    targetRect: DOMRect | null;
  }>({
    content: '',
    show: false,
    targetRect: null,
  });

  const handleCellHover = (content: string | React.ReactNode, rect: DOMRect, column: Column) => {
    setTooltip({
      content,
      show: true,
      targetRect: rect,
    });
  };

  const handleCellLeave = () => {
    setTooltip(prev => ({ ...prev, show: false }));
  };

  // Close tooltip when data changes or loading state changes
  useEffect(() => {
    setTooltip(prev => ({ ...prev, show: false }));
  }, [data, loading]);

  const handlePrevious = () => {
    if (page > 1) onPageChange(page - 1);
  };

  const handleNext = () => {
    if (page < totalPages) onPageChange(page + 1);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      onPageChange(newPage);
    }
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onPageSizeChange(Number(e.target.value));
  };

  const formatValue = (value: any, row: any, column: Column) => {
    if (column.format) {
      return column.format(value, row);
    }
    return value;
  };

  // Generate page numbers to show
  const generatePageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      
      let startPage = Math.max(2, page - 1);
      let endPage = Math.min(totalPages - 1, page + 1);
      
      if (page <= 3) {
        endPage = 4;
      }
      
      if (page >= totalPages - 2) {
        startPage = totalPages - 3;
      }
      
      if (startPage > 2) {
        pages.push('ellipsis-left');
      }
      
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
      
      if (endPage < totalPages - 1) {
        pages.push('ellipsis-right');
      }
      
      pages.push(totalPages);
    }
    
    return pages;
  };

  console.log("Pagination debug => total:", total, "pageSize:", pageSize, "totalPages:", totalPages, "current page:", page);

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`}>
      {/* Global Tooltip */}
      <Tooltip 
        content={tooltip.content} 
        show={tooltip.show} 
        position={{ x: 0, y: 0 }}
        targetRect={tooltip.targetRect}
      />
      
      {/* Table */}
      <div className="overflow-x-auto">
      <table className="w-full table-auto text-sm [&_td]:py-2 [&_th]:py-2">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              {columns.map((column) => (
                <th
                  key={column.id}
                  className={`px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider ${getAlignmentClass(
                    column.align
                  )}`}
                  style={{ 
                    width: column.width || 'auto',
                    maxWidth: column.width || '200px'
                  }}
                >
                  <div className="overflow-hidden text-ellipsis whitespace-nowrap">
                    {column.label}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              Array.from({ length: pageSize }).map((_, index) => (
                <tr key={index} className="animate-pulse">
                  {columns.map((column) => (
                    <td
                      key={column.id}
                      className={`px-3 py-4 whitespace-nowrap ${getAlignmentClass(
                        column.align
                      )}`}
                      style={{ width: column.width }}
                    >
                      <div className="h-4 bg-gray-200 rounded"></div>
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-3 py-8 text-center text-gray-500 text-sm"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              // Use custom row renderer if provided, otherwise use default rendering
              renderRow 
                ? data.map((row, rowIndex) => renderRow(row, rowIndex))
                : data.map((row, rowIndex) => (
                    <tr
                      key={rowIndex}
                      className="hover:bg-gray-50 transition-colors duration-150"
                      onClick={() => onRowClick?.(row)}
                    >
                      {columns.map((column) => (
                        <TableCell
                          key={column.id}
                          value={row[column.id]}
                          column={column}
                          row={row}
                          onRowClick={onRowClick}
                          formatValue={formatValue}
                          onCellHover={handleCellHover}
                          onCellLeave={handleCellLeave}
                        />
                      ))}
                    </tr>
                  ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
        <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0">
          <div className="text-sm text-gray-700">
            Showing <span className="font-medium">{(page - 1) * pageSize + 1}</span> to{' '}
            <span className="font-medium">{(page - 1) * pageSize + data.length}</span> of{' '}
            <span className="font-medium">{total}</span> items
          </div>

          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <label htmlFor="pageSize" className="text-sm text-gray-700">
                Items per page:
              </label>
              <select
                id="pageSize"
                value={pageSize}
                onChange={handlePageSizeChange}
                disabled={loading}
                className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={30}>30</option>
                <option value={40}>40</option>
                <option value={50}>50</option>
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handlePrevious}
                disabled={page === 1 || loading}
                className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
              
              <div className="flex space-x-1">
                {generatePageNumbers().map((pageNum, index) => {
                  if (pageNum === 'ellipsis-left' || pageNum === 'ellipsis-right') {
                    return (
                      <span key={index} className="px-2 py-1 text-sm text-gray-500">
                        ...
                      </span>
                    );
                  }
                  
                  return (
                    <button
                      key={index}
                      onClick={() => handlePageChange(pageNum as number)}
                      disabled={loading}
                      className={`w-8 h-8 flex items-center justify-center text-sm border rounded-md ${
                        page === pageNum
                          ? 'bg-blue-500 text-white border-blue-500'
                          : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                      } disabled:opacity-50 disabled:cursor-not-allowed transition-colors`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>
              
              <button
                onClick={handleNext}
                disabled={page === totalPages || loading}
                className="px-3 py-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};