import React, { useState, useMemo, useRef, useEffect } from 'react';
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
}

export const VikiTable: React.FC<TableProps> = ({
  data,
  columns,
  pageSize = 10,
  className = '',
  striped = false,
  hoverEffect = true,
  title = '',
  renderDrawerContent
}) => {
  const [currentPage, setCurrentPage] = useState(0);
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
    const startIndex = currentPage * pageSize;
    return safeData.slice(startIndex, startIndex + pageSize);
  }, [sortedData, currentPage, pageSize]);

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
    setCurrentPage(newPage);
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

  return (
    <div className={`flex flex-col ${className} font-poppins border-2 border-gray-200 pt-4 rounded-2xl`}>
      <div className='flex flex-col'>
        <button
          onClick={() => {
            setFilterValues({});
            setSearchTerm('');
            setSortConfig(null);
            setCurrentPage(0);
          }}
          className="text-xs mr-5 px-6 mb-2 bg-white border-2 hover:bg-coreColorOne hover:text-white border-coreColorOne text-coreColorOne justify-end ml-auto py-2 h-5 flex justify-center items-center  rounded  whitespace-nowrap"
        >
          Reset
        </button>
        <div className="mb-4 flex items-center justify-between pl-4 pr-4 ">
          {title && <div className="text-lg font-semibold text-gray-600 whitespace-nowrap">{title}</div>}
          <div className="flex  gap-1 h-8 w-full max-w-full justify-end ml-auto">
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
                    />
                  )}
                </div>
              );
            })}



            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-4 w-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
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
                className="pl-9 pr-3 py-1.5 border border-gray-300 rounded-md bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
            </div>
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
                  className={`px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider relative ${column.sortable ? 'cursor-pointer hover:bg-gray-100' : ''}`}
                  onClick={() => column.sortable && requestSort(column.key)}
                >
                  <div className="flex items-center justify-between">
                    {column.label}
                    {column.sortable && (
                      <span className="ml-2">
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
                          className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 relative"
                          style={{ width: columnWidths[column.key] || 150 }}
                        >
                          {column.render
                            ? column.render(row[column.key], row, rowIndex, () => toggleDrawer(row.id), isDrawerOpen(row.id))
                            : column.key.includes('cost') || column.key.includes('price')
                              ? formatCurrency(row[column.key])
                              : row[column.key]}
                          {isLastColumn && renderDrawerContent && (
                            <button
                              className={`absolute right-4 top-1/2 transform -translate-y-1/2 bg-gray-400 text-white rounded-md w-5 h-5 flex items-center justify-center hover:bg-background transition-transform duration-300 ${isDrawerOpen(row.id) ? 'rotate-180' : ''
                                }`}
                              onClick={() => toggleDrawer(row.id)}
                            >
                              <KeyboardArrowDownIcon fontSize="small" />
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
                        className={`transition-all duration-500 ease-in-out ${isDrawerOpen(row.id) ? 'opacity-100 ' : 'opacity-0'}`}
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
                <td colSpan={columns.length} className="px-6 py-4 text-center text-sm text-gray-500">
                  No data found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default VikiTable;