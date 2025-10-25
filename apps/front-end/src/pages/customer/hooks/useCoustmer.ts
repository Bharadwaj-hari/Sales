// hooks/useCustomers.ts
import { useState, useCallback } from 'react';
import { Customer, CustomerQuery, CustomerStatus, StatusCounts } from '../types/customer';
import { customerService } from '../service/customer.service';

interface UseCustomersReturn {
  customers: Customer[];
  loading: boolean;
  error: string;
  total: number;
  statusCounts: Record<CustomerStatus, number>;
  fetchCustomers: (query: CustomerQuery) => Promise<void>;
  fetchStatusCounts: () => Promise<void>;
  createCustomer: (data: any) => Promise<Customer>;
  updateCustomer: (id: string, data: any) => Promise<Customer>;
  deleteCustomer: (id: string) => Promise<void>;
}

export const useCustomers = (): UseCustomersReturn => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [total, setTotal] = useState(0);
  
  const [statusCounts, setStatusCounts] = useState<Record<CustomerStatus, number>>({
    [CustomerStatus.SENT]: 0,
    [CustomerStatus.PENDING_APPROVAL]: 0,
    [CustomerStatus.APPROVED]: 0,
    [CustomerStatus.DECLINED]: 0,
    [CustomerStatus.PENDING]: 0,
  });

  const fetchCustomers = useCallback(async (query: CustomerQuery) => {
    setLoading(true);
    setError('');
    
    try {
      const result = await customerService.getCustomers(query);
      setCustomers(result.data);
      setTotal(result.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStatusCounts = useCallback(async () => {
    try {
      const counts = await customerService.getStatusCounts();
      setStatusCounts(counts.customerStatus);
    } catch (err) {
      console.error('Failed to fetch status counts:', err);
    }
  }, []);

  const createCustomer = useCallback(async (data: any): Promise<Customer> => {
    setLoading(true);
    setError('');
    
    try {
      const customer = await customerService.createCustomer(data);
      await fetchStatusCounts(); // Refresh counts
      return customer;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create customer';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [fetchStatusCounts]);

  const updateCustomer = useCallback(async (id: string, data: any): Promise<Customer> => {
    setLoading(true);
    setError('');
    
    try {
      const customer = await customerService.updateCustomer(id, data);
      await fetchStatusCounts(); // Refresh counts
      return customer;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update customer';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [fetchStatusCounts]);

  const deleteCustomer = useCallback(async (id: string): Promise<void> => {
    setLoading(true);
    setError('');
    
    try {
      await customerService.deleteCustomer(id);
      await fetchStatusCounts(); // Refresh counts
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete customer';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [fetchStatusCounts]);

  return {
    customers,
    loading,
    error,
    total,
    statusCounts,
    fetchCustomers,
    fetchStatusCounts,
    createCustomer,
    updateCustomer,
    deleteCustomer,
  };
};