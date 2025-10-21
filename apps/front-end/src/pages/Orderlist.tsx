import React, { useEffect, useState } from 'react';
import { OrderServerTable } from '../components/common/Table/OrderServerTable';
import { useSalesStore } from 'store/sales.store';
import { useNavigate } from 'react-router-dom';
import MainOrderStatusBar from '../pages/MainOrderStatusBar';
import SubOrdersDashboard from './SubOrderList';

const SalesTable: React.FC = () => {
  const {
    data,
    loading,
    filters,
    statusOptions,
    fetchSalesData,
    fetchStatusOptions,
    updateFilters,
  } = useSalesStore();

  const [showFilters, setShowFilters] = useState(false);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [dropdownOpen, setDropdownOpen] = useState(false);


  const toggleRowExpansion = (orderNo: string) => {
    const newExpandedRows = new Set(expandedRows);
    if (newExpandedRows.has(orderNo)) {
      newExpandedRows.delete(orderNo);
    } else {
      newExpandedRows.add(orderNo);
    }
    setExpandedRows(newExpandedRows);
  };

  useEffect(() => {
    fetchSalesData();
    fetchStatusOptions();
  }, []);

  useEffect(() => {
    console.log("Filters changed:", filters);
  }, [filters]);

  useEffect(() => {
    if (data?.items?.length) {
      data.items.forEach((row, i) => {
        console.log(`Row ${i} orderNo=${row.orderNo}`, row.splitOrders);
      });
    }
  }, [data]);

  useEffect(() => {
    if (data) {
      console.log('Fetched sales data:', data);
      console.log('Total items:', data.total);
      console.log('Current page items:', data.items.length);
      console.log('Items:', data.items);
    }
  }, [data]);


  const paginatedData = React.useMemo(() => {
  const filtered = (data?.items || []).filter((item) => {
    const searchTerm = (filters.search || '').toLowerCase();
    return (
      item.orderNo?.toLowerCase().includes(searchTerm) ||
      item.productName?.toLowerCase().includes(searchTerm) ||
      item.customer?.toLowerCase().includes(searchTerm)
    );
  });

  const startIndex = ((filters.page || 1) - 1) * (filters.limit || 10);
  const endIndex = startIndex + (filters.limit || 10);
  return filtered.slice(startIndex, endIndex);
}, [data, filters.page, filters.limit, filters.search]);



  const columns = [
    {
      id: 'actions',
      label: '',
      width: '60px',
      format: (_, row) => {
        const hasSuborders = row.splitOrders && row.splitOrders.length > 0;
        const isExpanded = expandedRows.has(row.orderNo);
        
        return (
          <div className="flex justify-center">
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleRowExpansion(row.orderNo);
              }}
              className={`inline-flex items-center justify-center w-8 h-8 rounded-full hover:bg-gray-100 transition-colors ${
                hasSuborders ? 'text-gray-600' : 'text-gray-300 cursor-not-allowed'
              }`}
              disabled={!hasSuborders}
              title={hasSuborders ? `Show ${row.splitOrders.length} suborders` : 'No suborders'}
            >
              <svg
                className={`w-4 h-4 transition-transform duration-200 ${
                  isExpanded ? 'rotate-90' : ''
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        );
      },
    },
    {
      id: 'orderNo',
      label: 'Opportunity ID',
      width: '120px',
    },
    {
      id: 'productName',
      label: 'MaterialCode',
      width: '110px',
    },
    {
      id: 'quantity',
      label: 'Quantity(MW)',
      align: 'right' as const,
      width: '110px',
      format: (value: string) => {
        if (!value) return "";
        const parts = value?.split("|");
        return parts[parts.length - 1].trim();
      }
    },
    {
      id: 'customer',
      label: 'Customer',
      width: '100px',
    },
    {  
      id: 'orderDate',
      label: 'Sales Person',
      width: '120px',
    },
    {
      id: 'expectedDeliveryDate',
      label: 'CRDD',
      width: '100px',
      format: (value: string) => new Date(value)?.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      }),
    },
    {
      id: 'progress',
      label: 'Status',
      width: '138px',
      format: (_, row) => <MainOrderStatusBar key={row.orderNo} subOrders={row.splitOrders || []} />,
    },
    {
      id: 'totalOrderValue',
      label: 'Total Value',
      align: 'right' as const,
      width: '120px',
      format: (value: number) => (
        <span className="font-mono">Rs {value?.toLocaleString()}</span>
      ),
    }
  ];

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateFilters({ search: e.target.value });
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateFilters({ status: e.target.value });
  };

  const handleDateChange = (field: 'startDate' | 'endDate', value: string) => {
    updateFilters({ [field]: value });
  };

  const handlePageChange = (newPage: number) => {
    updateFilters({ page: newPage });
    fetchSalesData({ limit: filters.limit, page: newPage });
  };

  const handlePageSizeChange = (newPageSize: number) => {
    updateFilters({ limit: newPageSize, page: 1 });
    fetchSalesData({ limit: newPageSize, page: 1 });
  };

  const navigate = useNavigate();
  const onRowClick = (row) => {
    navigate(`/suborder/${row.orderNo}`);
  };

  const handleFilterClick = () => {
    setShowFilters(!showFilters);
  };

  // Custom row renderer to handle expanded content
  const renderRow = (row: any, rowIndex: number) => {
    const isExpanded = expandedRows.has(row.orderNo);
    
    return (
      <React.Fragment key={rowIndex}>
        {/* Main Row */}
        <tr
          className="hover:bg-gray-50 transition-colors duration-150 cursor-pointer"
          onClick={() => onRowClick(row)}
        >
          {columns.map((column) => (
            <td
              key={column.id}
              className={`px-3 py-4 text-sm text-gray-900 ${
                column.align === 'right' ? 'text-right' : 
                column.align === 'center' ? 'text-center' : 'text-left'
              } ${
                column.id === 'progress' ? 'overflow-visible whitespace-normal' : 'whitespace-nowrap overflow-hidden text-ellipsis'
              }`}
              style={{ 
                maxWidth: column.width || '200px',
                width: column.width || 'auto'
              }}
            >
              {column.format ? column.format(row[column.id], row) : row[column.id]}
            </td>
          ))}
        </tr>
        
        {/* Expanded Content Row */}
        {isExpanded && (
          <tr className="bg-gray-50 border-b border-gray-200">
            <td colSpan={columns.length} className="px-4 py-1">
              <div className=" p-4">
            
                <SubOrdersDashboard 
                  subOrders={row.splitOrders || []} 
                  masterStatus={row.status}
                  approvals={row.approvals || []}
                />
              </div>
            </td>
          </tr>
        )}
      </React.Fragment>
    );
  };

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-2 flex items-center justify-between p-2">
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>

          <div className="flex items-center gap-2">
            <input
              id="search"
              type="text"
              placeholder="Search orders, products, customers..."
              value={filters.search}
              onChange={handleSearch}
              className="border bg-[#FFFFFF] border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <button
              type="button"
              onClick={handleFilterClick}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-[#0080F7] hover:bg-[#0081F9] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 cursor-pointer"
            >
              Filters
            </button>
          </div>
        </div>

        {/* Filter Toggle */}
       

        {/* Filters */}
        {showFilters && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Status */}
   <div className="relative">
  <label
    htmlFor="status"
    className="block text-sm font-medium text-gray-700 mb-1"
  >
    Status
  </label>
  
  <div
    className="relative w-full cursor-pointer"
    onClick={() => setDropdownOpen((prev) => !prev)}
  >
    {/* Selected Value */}
    <div className="w-full border border-gray-300 rounded-md px-3 py-2 flex justify-between items-center focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
      <span>{filters.status || "All Status"}</span>
      {/* Arrow */}
      <svg
        className={`w-4 h-4 text-gray-500 transform transition-transform duration-300 ${
          dropdownOpen ? "rotate-180" : "rotate-0"
        }`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    </div>

    {/* Dropdown List */}
    {dropdownOpen && (
      <ul className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
        <li
          className="px-3 py-2 hover:bg-blue-100 cursor-pointer"
          onClick={() => {
            updateFilters({ status: "" });
            setDropdownOpen(false);
          }}
        >
          All Status
        </li>
        {statusOptions.map((status) => (
          <li
            key={status}
            className="px-3 py-2 hover:bg-blue-100 cursor-pointer"
            onClick={() => {
              updateFilters({ status });
              setDropdownOpen(false);
            }}
          >
            {status}
          </li>
        ))}
      </ul>
    )}
  </div>
</div>



              {/* Start Date */}
              <div>
                <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-1">
                  From Date
                </label>
                <input
                  id="startDate"
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => handleDateChange('startDate', e.target.value)}
                  className="w-full cursor-pointer border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* End Date */}
              <div>
                <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-1">
                  To Date
                </label>
                <input
                  id="endDate"
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => handleDateChange('endDate', e.target.value)}
                  className="w-full cursor-pointer border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Table */}
        <OrderServerTable
          columns={columns}
          data={paginatedData}
          total={data?.total || 0}
          page={filters.page || 1}
          pageSize={filters.limit || 10}
          loading={loading}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          emptyMessage="No sales data found. Try adjusting your filters."
          className="mb-6"
          onRowClick={onRowClick}
          renderRow={renderRow} // Pass the custom row renderer
        />
      </div>
    </div>
  );
}

export default SalesTable;