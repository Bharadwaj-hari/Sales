// pages/CustomersPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { Search, Plus } from 'lucide-react';
import { useDebounce } from './hooks/debounce.hook';

import { Customer, CustomerStatus, CustomerQuery, ApiResponse } from './types/customer';
import { ServerTable } from '../../components/common/Table/ServerTable';
import { handlePageChange, handlePageSizeChange, handleSearchChange, handleStatusFilterChange } from './helper/helper';
import { useCustomers } from './hooks/useCoustmer';
import { useNavigate } from 'react-router-dom';

const CustomersPage: React.FC = () => {


  const [query, setQuery] = useState<CustomerQuery>({
    page: 0,
    pageSize: 10,
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'DESC',
  });

  const {
    customers,
    loading,
    error,
    total,
    statusCounts,
    fetchCustomers,
    fetchStatusCounts,
  } = useCustomers();


  const debouncedSearch = useDebounce(query.search, 500);

  const columns = [
    {
      id: 'customerId',
      label: 'Customer ID',
      align: 'left' as const,
      width: '120px',
      sortable: true,
    },
    {
      id: 'customerName',
      label: 'Customer Name',
      align: 'left' as const,
      sortable: true,
    },
    {
      id: 'email',
      label: 'Email',
      align: 'left' as const,
      sortable: true,
    },
    {
      id: 'contactNo',
      label: 'Contact No',
      align: 'left' as const,
      width: '150px',
    },
    {
      id: 'status',
      label: 'Status',
      align: 'center' as const,
      width: '150px',
      sortable: true,
    },
  ];
  const navigate = useNavigate()


  const handleRowClick = (row: Customer) => {
    // Navigate to customer detail page or open modal
    navigate(`/Customers/create`, { state: row });
  };
  const handleAddCustomer = () => {
    navigate('/Customers/create')
  }
  // Fetch customers when query changes
  useEffect(() => {
    fetchCustomers(query);
  }, [fetchCustomers, query]);

  // Fetch status counts on mount
  useEffect(() => {
    fetchStatusCounts();
  }, [fetchStatusCounts]);



  return (
    <div className=" bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-2 w-9/10 sm:px-6 lg:px-8 bg-white ">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6 p-4">Customer</h1>

          {/* Status Summary */}


          {/* Filters and Actions */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6 items-start sm:items-center">
            <div className="relative flex-1 min-w-[300px]">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w[120px] text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search customers..."
                value={query.search}
                onChange={handleSearchChange}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <select
              value={query.status || ''}
              onChange={handleStatusFilterChange}
              className="block w-full sm:w-48 px-3 py-2 border border-gray-300 rounded-md leading-5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Status</option>
              <option value={CustomerStatus.SENT}>Sent</option>
              <option value={CustomerStatus.PENDING_APPROVAL}>Pending Approval</option>
              <option value={CustomerStatus.APPROVED}>Approved</option>
              <option value={CustomerStatus.DECLINED}>Declined</option>
              <option value={CustomerStatus.PENDING}>Pending</option>
            </select>

            <button
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ml-auto"
              onClick={handleAddCustomer}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Customer
            </button>
          </div>
        </div>

        {/* Server Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <ServerTable
            columns={columns}
            data={customers}
            total={total}
            page={query.page}
            pageSize={query.pageSize}
            loading={loading}
            // error={error}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            onRowClick={handleRowClick}
            emptyMessage="No customers found"
          />
        </div>

        {/* Showing X of Y items */}
        <div className="mt-4 flex justify-between items-center">
          <p className="text-sm text-gray-600">
            Showing {customers.length} of {total} customers
          </p>
        </div>
      </div>
    </div>
  );
};

export default CustomersPage;