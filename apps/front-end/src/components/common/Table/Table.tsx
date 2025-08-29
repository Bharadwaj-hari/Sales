import React, { useState, useMemo, useRef, useEffect, ReactNode } from 'react';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import "../../../index.css";
import DatePicker from '../DatePicker/DatePicker';
import MultiSelectDropdown from '../Select/Select';

type TableColumnType = 'string' | 'number' | 'date' | string;

export interface TableColumn {
  initialWidth?: number;
  render?: (value: any, row: any, rowIndex: number, toggleDrawer: () => void, isOpen: boolean) => React.ReactNode;
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
  filterable?: boolean;
  type?: TableColumnType;
  dateFilterType?: 'single' | 'range';
  selectMultiple?: boolean;
}

export interface TableProps {
  data: Record<string, any>[];
  columns: TableColumn[];
  pageSize?: number;
  className?: string;
  striped?: boolean;
  hoverEffect?: boolean;
  stripeColor?: string;
  hoverColor?: string;
  title: string;
  renderDrawerContent?: (row: Record<string, any>, toggleDrawer: () => void, isOpen: boolean) => React.ReactNode;
  actionButton?: ReactNode; // New prop for action button
  pageSizeOptions?: number[]; // New prop for page size options
}

export const VikiTable: React.FC<TableProps> = ({
  data,
  columns,
  pageSize = 10,
  className = '',
  striped = false,
  hoverEffect = true,
  title = '',
  renderDrawerContent,
  actionButton, // New prop
  pageSizeOptions = [5, 10, 25, 50, 100] // Default page size options
}) => {
  const [currentPage, setCurrentPage] = useState(0);
  const [currentPageSize, setCurrentPageSize] = useState(pageSize);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: 'ascending' | 'descending';
  } | null>(null);
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const [isResizing, setIsResizing] = useState<string | null>(null);
  const [activeDrawerId, setActiveDrawerId] = useState<string | null>(null);
  const [filterValues, setFilterValues] = useState<Record<string, string | { start: string; end: string }>>({});

  const tableRef = useRef<HTMLTableElement>(null);

  useEffect(() => {
    const initialWidths: Record<string, number> = {};
    columns.forEach(col => {
      initialWidths[col.key] = col.initialWidth || 150;
    });
    setColumnWidths(initialWidths);
  }, [columns]);

  useEffect(() => {
    // Reset to first page when page size changes
    setCurrentPage(0);
  }, [currentPageSize]);

  const uniqueFilterOptions = useMemo(() => {
    const options: Record<string, string[]> = {};
    const safeData = Array.isArray(data) ? data : [];

    columns.forEach(col => {
      if (col.filterable) {
        options[col.key] = Array.from(
          new Set(safeData.map(row => row[col.key]))
        ).filter(Boolean);
      }
    });

    return options;
  }, [columns, data]);

  const filteredData = useMemo(() => {
    let filtered = data;

    Object.entries(filterValues).forEach(([key, value]) => {
      const baseKey = key.replace(/_start|_end/, '');
      const column = columns.find(col => col.key === baseKey);

      if (!column || !value) return;

      if (column.type === 'date' && column.dateFilterType === 'range') {
        const start = filterValues[`${baseKey}_start`] as string;
        const end = filterValues[`${baseKey}_end`] as string;

        filtered = filtered.filter(row => {
          const rowDate = new Date(row[baseKey]).toISOString().slice(0, 10); // YYYY-MM-DD
          return (!start || rowDate >= start) && (!end || rowDate <= end);
        });
      } else if (column.type === 'date') {
        if (typeof value !== 'string') return;
        const selectedDate = new Date(value).toDateString();
        filtered = filtered.filter(row => {
          const rowDate = new Date(row[baseKey]).toDateString();
          return rowDate === selectedDate;
        });
      } else {
        if (typeof value !== 'string') return;
        filtered = filtered.filter(row => String(row[key]) === value);
      }
    });

    if (searchTerm) {
      filtered = filtered.filter(item =>
        columns.some(col =>
          String(item[col.key]).toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    }

    return filtered;
  }, [data, searchTerm, columns, filterValues]);
  
  const sortedData = useMemo(() => {
    if (!sortConfig) return filteredData;
    return [...filteredData].sort((a, b) => {
      if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'ascending' ? -1 : 1;
      if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'ascending' ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortConfig]);

  const paginatedData = useMemo(() => {
    const safeData = Array.isArray(sortedData) ? sortedData : [];
    const startIndex = currentPage * currentPageSize;
    return safeData.slice(startIndex, startIndex + currentPageSize);
  }, [sortedData, currentPage, currentPageSize]);

  // Calculate total pages for pagination
  const totalPages = useMemo(() => {
    return Math.ceil(sortedData.length / currentPageSize);
  }, [sortedData, currentPageSize]);

  const requestSort = (key: string) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'decimal',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  const handleChangePage = (newPage: number) => {
    if (newPage >= 0 && newPage < totalPages) {
      setCurrentPage(newPage);
    }
  };

  const startResizing = (columnKey: string) => {
    setIsResizing(columnKey);
  };

  const handleResize = (e: MouseEvent) => {
    if (!isResizing || !tableRef.current) return;
    const tableRect = tableRef.current.getBoundingClientRect();
    const newWidth = e.clientX - tableRect.left;
    setColumnWidths(prev => ({
      ...prev,
      [isResizing]: Math.max(50, newWidth)
    }));
  };

  const stopResizing = () => setIsResizing(null);

  useEffect(() => {
    if (isResizing) {
      window.addEventListener('mousemove', handleResize);
      window.addEventListener('mouseup', stopResizing);
      return () => {
        window.removeEventListener('mousemove', handleResize);
        window.removeEventListener('mouseup', stopResizing);
      };
    }
  }, [isResizing]);

  const toggleDrawer = (id: string) => {
    setActiveDrawerId(prev => (prev === id ? null : id));
  };

  const isDrawerOpen = (id: string) => activeDrawerId === id;

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      // Show all pages if total pages is less than or equal to maxVisiblePages
      for (let i = 0; i < totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always include first page
      pages.push(0);
      
      // Calculate start and end of visible page range
      let startPage = Math.max(1, currentPage - 1);
      let endPage = Math.min(totalPages - 2, currentPage + 1);
      
      // Adjust if we're near the beginning
      if (currentPage <= 2) {
        endPage = 3;
      }
      
      // Adjust if we're near the end
      if (currentPage >= totalPages - 3) {
        startPage = totalPages - 4;
      }
      
      // Add ellipsis after first page if needed
      if (startPage > 1) {
        pages.push(-1); // -1 represents ellipsis
      }
      
      // Add middle pages
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
      
      // Add ellipsis before last page if needed
      if (endPage < totalPages - 2) {
        pages.push(-2); // -2 represents ellipsis
      }
      
      // Always include last page
      pages.push(totalPages - 1);
    }
    
    return pages;
  };

  return (
    <div className={`flex flex-col ${className} font-poppins border-2 border-gray-200 pt-4 rounded-2xl`}>
      <div className='flex flex-col'>
        <div className="mb-3 flex items-center justify-between pl-4 pr-4">
          {title && <div className="text-lg font-semibold text-gray-600 whitespace-nowrap">{title}</div>}
          <div className="flex gap-1 h-7 w-full max-w-full justify-end ml-auto items-center">
            {columns.filter(col => col.filterable).map(col => {
              const isDate = col.type === 'date';
              const isRange = col.dateFilterType === 'range';

              const getStringValue = (key: string) => {
                const val = filterValues[key];
                return typeof val === 'string' ? val : '';
              };

              const clearFilter = () => {
                setFilterValues(prev => {
                  const updated = { ...prev };
                  if (isRange) {
                    delete updated[`${col.key}_start`];
                    delete updated[`${col.key}_end`];
                  } else {
                    delete updated[col.key];
                  }
                  return updated;
                });
                setCurrentPage(0);
              };

              const selectedDate = useMemo(() => {
                if (isRange) {
                  return {
                    startDate: filterValues[`${col.key}_start`] ? new Date(filterValues[`${col.key}_start`] as string) : null,
                    endDate: filterValues[`${col.key}_end`] ? new Date(filterValues[`${col.key}_end`] as string) : null
                  };
                } else {
                  return filterValues[col.key] ? new Date(filterValues[col.key] as string) : null;
                }
              }, [filterValues, col.key]);

              const formatDateToYMD = (date: Date) => {
                const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
                return offsetDate.toISOString().slice(0, 10);
              };

              const handleDateChange = (value: any) => {
                if (isRange) {
                  const { startDate, endDate } = value || {};
                  setFilterValues(prev => ({
                    ...prev,
                    [`${col.key}_start`]: startDate ? formatDateToYMD(startDate) : '',
                    [`${col.key}_end`]: endDate ? formatDateToYMD(endDate) : ''
                  }));
                } else {
                  setFilterValues(prev => ({
                    ...prev,
                    [col.key]: value ? formatDateToYMD(value) : ''
                  }));
                }
                setCurrentPage(0);
              };

              const selectedOptions = (uniqueFilterOptions[col.key] || [])
                .filter(opt => getStringValue(col.key) === opt)
                .map(val => ({ value: val, label: val }));

              return (
                <div key={col.key} className="relative inline-block mr-2">
                  {isDate ? (
                    <DatePicker
                      selectedDate={selectedDate}
                      onChange={handleDateChange}
                      mode={isRange ? 'range' : 'single'}
                      isClearable
                      placeholder={col.label}
                      size="small"
                    />
                  ) : (
                    <MultiSelectDropdown
                      options={(uniqueFilterOptions[col.key] || []).map(val => ({ value: val, label: val }))}
                      selectedOptions={selectedOptions}
                      onChange={(selected) => {
                        setFilterValues(prev => ({
                          ...prev,
                          [col.key]: selected.length > 0 ? selected[0].value : ''
                        }));
                        setCurrentPage(0);
                      }}
                      multiple={!!col.selectMultiple}
                      placeholder={col.label}
                      size="small"
                    />
                  )}
                </div>
              );
            })}

            <div className="relative mr-2">
              <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                <svg className="h-3 w-3 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(0);
                }}
                className="pl-7 pr-2 py-1 border border-gray-300 rounded-md bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs h-7"
              />
            </div>
            
            {/* Add action button next to search */}
            {actionButton && (
              <div className="ml-2">
                {actionButton}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto shadow-md rounded-lg">
        <table className="min-w-full border-0" ref={tableRef}>
          <thead className="bg-gray-50">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  style={{ width: columnWidths[column.key] || 150 }}
                  className={`px-4 py-2 text-center text-xs font-medium text-gray-500  tracking-wider relative ${column.sortable ? 'cursor-pointer hover:bg-gray-100' : ''}`}
                  onClick={() => column.sortable && requestSort(column.key)}
                >
                  <div className="flex items-center justify-between">
                    {column.label}
                    {column.sortable && (
                      <span className="ml-1 text-xs">
                        {sortConfig?.key === column.key ? (
                          sortConfig.direction === 'ascending' ? '▲' : '▼'
                        ) : '⇅'}
                      </span>
                    )}
                  </div>
                  <div
                    className="absolute right-0 top-0 h-full w-1 bg-gray-200 cursor-col-resize hover:bg-blue-500"
                    onMouseDown={() => startResizing(column.key)}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginatedData?.length > 0 ? (
              paginatedData.map((row, rowIndex) => (
                <React.Fragment key={row.id}>
                  <tr
                    className={`${striped && rowIndex % 2 === 0 ? 'bg-gray-50' : ''} ${hoverEffect ? 'hover:bg-gray-100' : ''}`}
                  >
                    {columns.map((column, colIndex) => {
                      const isLastColumn = colIndex === columns.length - 1;
                      return (
                        <td
                          key={`${rowIndex}-${column.key}`}
                          className="px-4 py-2 whitespace-nowrap text-sm text-gray-900 relative"
                          style={{ width: columnWidths[column.key] || 150 }}
                        >
                          {column.render
                            ? column.render(row[column.key], row, rowIndex, () => toggleDrawer(row.id), isDrawerOpen(row.id))
                            : column.key.includes('cost') || column.key.includes('price')
                              ? formatCurrency(row[column.key])
                              : row[column.key]}
                          {isLastColumn && renderDrawerContent && (
                            <button
                              className={`absolute right-2 top-1/2 transform -translate-y-1/2 bg-gray-400 text-white rounded-md w-4 h-4 flex items-center justify-center hover:bg-background transition-transform duration-300 ${isDrawerOpen(row.id) ? 'rotate-180' : ''
                                }`}
                              onClick={() => toggleDrawer(row.id)}
                            >
                              <KeyboardArrowDownIcon fontSize="inherit" style={{ fontSize: '16px' }} />
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  {renderDrawerContent && (
                    <tr style={{ height: isDrawerOpen(row.id) ? 'auto' : '0', overflow: 'hidden' }}>
                      <td
                        colSpan={columns.length}
                        className={`transition-all duration-500 ease-in-out ${isDrawerOpen(row.id) ? 'opacity-100' : 'opacity-0'}`}
                        style={{ paddingTop: isDrawerOpen(row.id) ? '' : '', paddingBottom: isDrawerOpen(row.id) ? '' : '0' }}
                      >
                        <div className={`transition-all duration-500 ease-in-out ${isDrawerOpen(row.id) ? 'max-h-[500px]' : 'max-h-0 overflow-hidden'}`}>
                          {renderDrawerContent(row, () => toggleDrawer(row.id), isDrawerOpen(row.id))}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-4 py-3 text-center text-sm text-gray-500">
                  No data found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {sortedData.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 bg-white border-t border-gray-200 sm:px-6 rounded-b-lg">
          <div className="flex items-center mb-4 sm:mb-0">
            <span className="text-sm text-gray-700 mr-2">Rows per page:</span>
            <select
              value={currentPageSize}
              onChange={(e) => setCurrentPageSize(Number(e.target.value))}
              className="border border-gray-300 rounded-md px-2 py-1 text-sm bg-white"
            >
              {pageSizeOptions.map(option => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          
          <div className="flex items-center">
            <span className="text-sm text-gray-700 mr-4">
              Showing {currentPage * currentPageSize + 1} to {Math.min((currentPage + 1) * currentPageSize, sortedData.length)} of {sortedData.length} results
            </span>
            
            <div className="flex justify-between flex-1 sm:hidden">
              <button
                onClick={() => handleChangePage(currentPage - 1)}
                disabled={currentPage === 0}
                className="relative inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => handleChangePage(currentPage + 1)}
                disabled={currentPage === totalPages - 1}
                className="relative inline-flex items-center px-4 py-2 ml-3 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
            
            <div className="hidden sm:block">
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                <button
                  onClick={() => handleChangePage(currentPage - 1)}
                  disabled={currentPage === 0}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="sr-only">Previous</span>
                  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
                
                {/* Page numbers */}
                {getPageNumbers().map((pageNumber, index) => (
                  pageNumber >= 0 ? (
                    <button
                      key={index}
                      onClick={() => handleChangePage(pageNumber)}
                      className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                        currentPage === pageNumber
                          ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                          : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {pageNumber + 1}
                    </button>
                  ) : (
                    <span
                      key={index}
                      className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700"
                    >
                      ...
                    </span>
                  )
                ))}
                
                <button
                  onClick={() => handleChangePage(currentPage + 1)}
                  disabled={currentPage === totalPages - 1}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="sr-only">Next</span>
                  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VikiTable;