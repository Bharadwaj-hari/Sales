import { create } from 'zustand';

interface Address {
  type: 'Billing' | 'Shipping';
  address: string;
  city: string;
  district: string;
  country: string;
  pinCode: string;
  gstCertificate?: string;
}

interface CustomerState {
  customerName: string;
  email: string;
  contactNo: string;
  status?: string;
  metadata: {
    soldToParty: any;
    shipToParties: any[];
    addresses: Address[];
    localInfo?: Record<string, string>;
    bankDetails?: Record<string, string>;
  };
  setField: (field: string, value: any) => void;
  addAddress: (type: 'Billing' | 'Shipping') => void;
  updateAddress: (index: number, field: string, value: any) => void;
  removeAddress: (index: number) => void;
  setMetadata: (key: string, value: any) => void;
  reset: () => void;
}

export const useCustomerStore = create<CustomerState>((set) => ({
  customerName: '',
  email: '',
  contactNo: '',
  status: 'Active',
  metadata: {
    addresses: [],
    localInfo: {},
    bankDetails: {},
  },
  setField: (field, value) => set((state) => ({ ...state, [field]: value })),

  addAddress: (type) =>
    set((state) => ({
      metadata: {
        ...state.metadata,
        addresses: [
          ...state.metadata.addresses,
          {
            type,
            address: '',
            city: '',
            district: '',
            country: '',
            pinCode: '',
            gstCertificate: '',
          },
        ],
      },
    })),

  updateAddress: (index, field, value) =>
    set((state) => {
      const updated = [...state.metadata.addresses];
      updated[index] = { ...updated[index], [field]: value };
      return { metadata: { ...state.metadata, addresses: updated } };
    }),

  removeAddress: (index) =>
    set((state) => {
      const updated = state.metadata.addresses.filter((_, i) => i !== index);
      return { metadata: { ...state.metadata, addresses: updated } };
    }),

  setMetadata: (key, value) =>
    set((state) => ({ metadata: { ...state.metadata, [key]: value } })),

  reset: () =>
    set({
      customerName: '',
      email: '',
      contactNo: '',
      status: 'Active',
      metadata: { addresses: [], localInfo: {}, bankDetails: {} },
    }),
}));
