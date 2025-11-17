// src/pages/ApprovalsTable.tsx
import React, { useState, useEffect } from 'react';
import { ServerTable } from "../../components/common/Table/ServerTable"; // Adjust import path
import { useNavigate } from 'react-router-dom';
import { useApprovalStore } from '../../store/approval.store';


const ApprovalsTable: React.FC = () => {
  const { 
    approvals, 
    loading, 
    totalCount,
    currentPage,
    pageSize,
    fetchApprovals,
    setPage,
    setPageSize
  } = useApprovalStore();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'payment' | 'lineItemEdit' | 'priceChange'>('all');
  const navigate = useNavigate();

  useEffect(() => {
    fetchApprovals(currentPage, pageSize);
  }, [fetchApprovals, currentPage, pageSize]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved': return 'bg-[#E3F3E6] text-[#060505]';
      case 'Declined': return 'bg-[#F7EFE7] text-[#080305]';
      case 'Pending': return 'bg-[#D4E4FE] text-[#1D4AB8]';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

const handleRowClick = (row: any) => {
  let typeRoute = 'payment';

  if (row.requestType?.toLowerCase().includes('delivery_edit')) {
    typeRoute = 'delivery-change';

  } else if (row.requestType?.toLowerCase().includes('line item update')) {
    typeRoute = 'line-item-update';   // 👈 check this first

  } else if (row.requestType?.toLowerCase().includes('line item') || 
             row.requestType?.toLowerCase().includes('edit')) {
    typeRoute = 'line-item';

  } else if (row.requestType?.toLowerCase().includes('price') || 
             row.requestType?.toLowerCase().includes('change')) {
    typeRoute = 'price-change';

  }
   else if (row.requestType?.toLowerCase().includes('exception')) {
    typeRoute = 'exception';
  } 
 else if (row.requestType?.toLowerCase().includes('main order') || 
         row.requestType?.toLowerCase().includes('mainorder')) {
  typeRoute = 'main-order';
}

else if(row.requestType?.toLowerCase().includes('customer')) {

  typeRoute = 'customer';
}


  const path = `/approvals/${typeRoute}/${row.id}`;
  

   console.log("Redirecting approval:", {
    requestType: row.requestType,
    typeRoute,
    path
  });


  navigate(`/approvals/${typeRoute}/${row.id}`);
};

  const columns = [
   /* {
      id: 'id',
      label: 'Requested Id',
      width: '10%',
    },*/
    {
      id: 'orderId',
      label: 'SO Number',
      width: '10%',
    },
    {
      id: 'customer',
      label: 'Customer',
      value: (row: any) => row.customer,
      width: '20%',
    },
   /* {
      id: 'orderAmount',
      label: 'Amount',
      width: '15%',
      align: 'right' as const,
    },*/
    {
      id: 'requestType',
      label: 'Type',
      width: '10%',
      
    },
    {
      id: 'requestedBy',
      label: 'Requested By',
      width: '15%',
      format: (value: any) => value ? value.split('@')[0] : value.details?.customerName || '',
    },
    {
      id: 'requestedDate',
      label: 'Date',
      width: '10%',
    },
    {
      id: 'status',
      label: 'Status',
      width: '10%',
      format: (value: any) => (
        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(value)}`}>
          {value}
        </span>
      ),
    },
  ];

  // Filter data based on search term and active filter
  const filteredData = approvals
    .filter(item => {
      // First apply search filter
      const matchesSearch = columns.some(col =>
        String(item[col.id as keyof typeof item]).toLowerCase().includes(searchTerm.toLowerCase())
      );
      
      if (!matchesSearch) return false;
      
      // Then apply type filter
      if (activeFilter === 'all') return true;
      
      const requestType = String(item.requestType || '').toLowerCase();
      
      switch (activeFilter) {
        case 'payment':
          return requestType.includes('payment');
        case 'lineItemEdit':
          return requestType.includes('line item') || requestType.includes('edit');
        case 'priceChange':
          return requestType.includes('price') || requestType.includes('change');
       
               
        default:
          return true;
      }
    });

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      // Refresh data when Enter is pressed in search
      fetchApprovals(1, pageSize);
      setPage(1);
    }
  };

  const getButtonClass = (filterType: typeof activeFilter) => {
    return `px-3 py-1.5 text-sm rounded-md font-medium transition-colors ${
      activeFilter === filterType 
        ? 'bg-[#1177FF] text-white shadow-md' 
        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
    }`;
  };

  if (loading && approvals.length === 0) {
    return <div className="p-6 text-gray-600">Loading approvals...</div>;
  }

  return (
    <div className="p-6 ">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Approvals</h2>
        
        <div className="flex items-center space-x-4">
          {/* Filter buttons */}
          <div className="flex space-x-2">
            <button
              onClick={() => setActiveFilter('all')}
              className={getButtonClass('all')}
            >
              All
            </button>
            <button
              onClick={() => setActiveFilter('payment')}
              className={getButtonClass('payment')}
            >
              Payment
            </button>
            <button
              onClick={() => setActiveFilter('lineItemEdit')}
              className={getButtonClass('lineItemEdit')}
            >
              Line Item
            </button>
            <button
              onClick={() => setActiveFilter('priceChange')}
              className={getButtonClass('priceChange')}
            >
              Price Change
            </button>
          </div>
          
          <div className="relative">
            <input
              type="text"
              placeholder="Search approvals..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={handleKeyPress}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-md bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd"/>
              </svg>
            </div>
          </div>
        </div>
      </div>

      <ServerTable
        columns={columns}
        data={filteredData}
        total={totalCount}
        page={currentPage}
        pageSize={pageSize}
        loading={loading}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        emptyMessage="No approval requests found"
        onRowClick={handleRowClick}
      />
    </div>
  );
};

export default ApprovalsTable;