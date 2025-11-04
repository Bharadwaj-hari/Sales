// hooks/useAddressManagement.ts
import { useState, useCallback } from 'react';
import { Address } from '../types/customer';

export const useAddressManagement = (initialAddresses: Address[] = []) => {
  const [addresses, setAddresses] = useState<Address[]>(initialAddresses);

  const addAddress = useCallback((type: 'billing' | 'shipping' | 'general') => {
    const newAddress: Address = {
      id: Date.now().toString(),
      type,
      address: '',
      city: '',
      district: '',
      country: '',
      pinCode: '',
      isPrimary: addresses.length === 0
    };
    setAddresses(prev => [...prev, newAddress]);
  }, [addresses.length]);

  const updateAddress = useCallback((id: string, updatedAddress: Address) => {
    setAddresses(prev => prev.map(addr =>
      addr.id === id ? updatedAddress : addr
    ));
  }, []);

  const removeAddress = useCallback((id: string) => {
    setAddresses(prev => {
      const newAddresses = prev.filter(addr => addr.id !== id);
      if (newAddresses.length > 0 && !newAddresses.some(addr => addr.isPrimary)) {
        newAddresses[0].isPrimary = true;
      }
      return newAddresses;
    });
  }, []);

  const setPrimaryAddress = useCallback((id: string) => {
    setAddresses(prev => prev.map(addr => ({
      ...addr,
      isPrimary: addr.id === id
    })));
  }, []);

  const getAddressesByType = useCallback((type: 'billing' | 'shipping' | 'general') => {
    return addresses.filter(addr => addr.type === type);
  }, [addresses]);

  return {
    addresses,
    addAddress,
    updateAddress,
    removeAddress,
    setPrimaryAddress,
    getAddressesByType
  };
};