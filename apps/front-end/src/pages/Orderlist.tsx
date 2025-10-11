import React, { useEffect, useState } from 'react';
import { OrderServerTable } from '../components/common/Table/OrderServerTable';
import { useSalesStore } from 'store/sales.store';
import { useNavigate } from 'react-router-dom';
import  MainOrderStatusBar from '../pages/MainOrderStatusBar'


 const SalesTable: React.FC=()=> {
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

  

 const columns = [
    {
      id: 'orderNo',
      label: 'Opportunity ID',
      width: '120px', // Reduced width
    },
    {
      id: 'productName',
      label: 'MaterialCode',
      width: '110px', // Reduced width
    },
    {
      id: 'quantity',
      label: 'Quantity(MW)',
      align: 'right' as const,
      width: '110px', // Reduced width
      format: (value: string) => {
        if (!value) return "";
        const parts = value?.split("|");
        return parts[parts.length - 1].trim();
      }
    },
    {
      id: 'customer',
      label: 'Customer',
      width: '100px', // Reduced width
    },
    {  
      id: 'orderDate',
      label: 'Sales Person',
      width: '120px', // Reduced width
    },
    {
      id: 'expectedDeliveryDate',
      label: 'CRDD',
      width: '100px', // Reduced width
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
      width: '120px', // Reduced width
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

  /*const handlePageSizeChange = (newPageSize: number) => {
    updateFilters({ limit: newPageSize });
  };*/

  const handlePageSizeChange = (newPageSize: number) => {
  updateFilters({ limit: newPageSize, page: 1 }); // Reset to first page
  fetchSalesData({ limit: newPageSize, page: 1 }); // Refetch with new limit
};


  const navigate=useNavigate();
  const onRowClick=(row)=>{
    navigate(`/suborder/${row.orderNo}`);
  }

  const handleFilterClick = () => {
    setShowFilters(!showFilters);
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
      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-[#0080F7] hover:bg-[#0081F9] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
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
              {/* Search */}

              {/* Status */}
              <div>
                <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  id="status"
                  value={filters.status}
                  onChange={handleStatusChange}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Status</option>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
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
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Table */}
        <OrderServerTable
          columns={columns}
          data={data?.items || []}
          total={data?.total || 0}
          page={filters.page || 1}
          pageSize={filters.limit || 10}
          loading={loading}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          emptyMessage="No sales data found. Try adjusting your filters."
          className="mb-6"
          onRowClick={onRowClick}
        />

        {/* Error Display */}
        {/* {!loading && data?.items.length === 0 && filters.search && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
            <p className="text-yellow-800">
              No results found for "<span className="font-medium">{filters.search}</span>". Try a different search term.
            </p>
          </div>
        )} */}
      </div>
    </div>
  );
}

export default SalesTable;