import { Customer, CustomerStatus } from "../types/customer";

export const handlePageChange = (newPage: number) => {
    setQuery(prev => ({ ...prev, page: newPage }));
  };

  export const handlePageSizeChange = (newPageSize: number) => {
    setQuery(prev => ({ ...prev, pageSize: newPageSize, page: 0 }));
  };

  export const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(prev => ({ ...prev, search: event.target.value }));
  };

  export const handleStatusFilterChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const status = event.target.value as CustomerStatus | '';
    setQuery(prev => ({ ...prev, status: status || undefined }));
  };

    export const handleRowClick = (row: Customer) => {
    // Navigate to customer detail page or open modal
    console.log('Row clicked:', row);
  };

  export const  getTotalCustomers = () => {
    return Object.values(statusCounts).reduce((sum, count) => sum + count, 0);
  };

  export const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      [CustomerStatus.SENT]: 'Sent',
      [CustomerStatus.PENDING_APPROVAL]: 'Pending Approval',
      [CustomerStatus.APPROVED]: 'Approved',
      [CustomerStatus.DECLINED]: 'Declined',
      [CustomerStatus.PENDING]: 'Pending',
    };
    return labels[status] || status;
  };