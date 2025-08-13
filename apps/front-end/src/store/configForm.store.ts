import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface RawMaterial {
  id: string;
  name: string;
  documents: {
    [documentId: string]: {
      required: boolean;
      documentName: string;
    };
  };
}

interface FormState {
  productName: string;
  rawMaterials: RawMaterial[];
  setProductName: (name: string) => void;
  setRawMaterials: (materials: RawMaterial[]) => void;
  updateMaterial: (id: string, updated: Partial<RawMaterial>) => void;
  resetForm: () => void;
}

export const useFormStore = create<FormState>()(
  
    (set, get) => ({
      productName: '',
      rawMaterials: [],
      setProductName: (name) => set({ productName: name }),
      setRawMaterials: (materials) => set({ rawMaterials: materials }),
      updateMaterial: (id, updated) => {
        const updatedMaterials = get().rawMaterials.map(m =>
          m.id === id ? { ...m, ...updated } : m
        );
        set({ rawMaterials: updatedMaterials });
      },
      resetForm: () => set({ productName: '', rawMaterials: [] }),
    })
  
);
