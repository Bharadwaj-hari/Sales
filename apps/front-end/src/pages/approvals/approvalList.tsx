// src/pages/ApprovalsTable.tsx
import React, { useState, useEffect } from 'react';
import VikiTable, { TableColumn } from "../../components/common/Table/custom_table_approval_listing";
import { useNavigate } from 'react-router-dom';
import { useApprovalStore } from '../../store/approval.store';

const ApprovalsTable: React.FC = () => {
  const { approvals, loading, fetchApprovals } = useApprovalStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [refreshTable, setRefreshTable] = useState(0);
  const [activeFilter, setActiveFilter] = useState<'all' | 'payment' | 'lineItemEdit' | 'priceChange'>('all');
  const navigate = useNavigate();

  useEffect(() => {
    fetchApprovals(); // ✅ fetch via store
  }, [fetchApprovals]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved': return 'bg-[#E3F3E6] text-[#060505]';
      case 'Declined': return 'bg-[#F7EFE7] text-[#080305]';
      case 'Pending': return 'bg-[#D4E4FE] text-[#1D4AB8]';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

 /* const handleRowClick = (row: any) => {
    navigate(`/approvals/${row.id}`);
  };*/

  // In ApprovalsTable.tsx
const handleRowClick = (row: any) => {
  // Determine the route based on requestType
  let typeRoute = 'payment'; // default
  
  if (row.requestType?.toLowerCase().includes('line item') || 
      row.requestType?.toLowerCase().includes('edit')) {
    typeRoute = 'line-item';
  } else if (row.requestType?.toLowerCase().includes('price') || 
            row.requestType?.toLowerCase().includes('change')) {
    typeRoute = 'price-change';
  }
  
  navigate(`/approvals/${typeRoute}/${row.id}`);
};

  const columns: TableColumn[] = [
    { key: 'id', label: 'Requested Id', sortable: true, initialWidth: 120 },
    { key: 'orderId', label: 'Order ID', sortable: true, initialWidth: 100 },
    { key: 'orderAmount', label: 'Order Amount', sortable: true, initialWidth: 130 },
    { key: 'customer', label: 'Customer', sortable: true, initialWidth: 150 },
    { key: 'requestType', label: 'Request Type', sortable: true, initialWidth: 140 },
    { key: 'requestedBy', label: 'Requested By', sortable: true, initialWidth: 150 },
    { key: 'requestedDate', label: 'Requested Date', sortable: true, type: 'date', initialWidth: 130 },
  //  { key: 'approver', label: 'Approver', sortable: true, initialWidth: 150 },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      initialWidth: 120,
      render: (value) => (
        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(value)}`}>
          {value}
        </span>
      ),
    },
  ];

  // Filter data based on search term and active filter
const filteredData = approvals
  .map(item => ({
    ...item,
    requestedBy: item.requestedBy ? item.requestedBy.split('@')[0] : 'Unknown',
  }))
  .filter(item => {
    // First apply search filter
    const matchesSearch = columns.some(col =>
      String(item[col.key as keyof typeof item]).toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    if (!matchesSearch) return false;
    
    // Then apply type filter
    if (activeFilter === 'all') return true;
    
    // Assuming the requestType field contains the type information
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

  const handleSearch = () => setRefreshTable(prev => prev + 1);
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const getButtonClass = (filterType: typeof activeFilter) => {
    return `px-3 py-1.5 text-sm rounded-md font-medium transition-colors ${
      activeFilter === filterType 
        ? 'bg-[#1177FF] text-white shadow-md' 
        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
    }`;
  };

  if (loading) {
    return <div className="p-6 text-gray-600">Loading approvals...</div>;
  }

  return (
    <div className="p-6 bg-[#E3E3E3] rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Approvals</h2>
        
        <div className="flex items-center space-x-4">
          {/* Filter buttons - now placed next to search */}
          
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

      <VikiTable
        key={refreshTable}
        data={filteredData}
        columns={columns}
        title=""
        pageSize={10}
        striped={true}
        hoverEffect={true}
        actionButton={null}
        onRowClick={handleRowClick}
      />
    </div>
  );
};

export default ApprovalsTable;