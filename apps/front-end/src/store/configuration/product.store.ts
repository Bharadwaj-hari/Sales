import { AddProductData, UpdateProductData } from "../../pages/interface/configuration.interface";
import { createNewProduct, getProducts, updateProduct } from "../../Service/configuration.service";
import { handleRequest } from "../../util/store.helper";
import { create } from "zustand";

interface ProductStore {
    products: any,
    actions: {
        getProducts: () => Promise<any>,
        createProduct: (data: AddProductData) => Promise<any>,
        updateProduct:(data:UpdateProductData)=>Promise<any>
    };
}



const useProductStore = create<ProductStore>((set) => ({

    products: null,

    actions: {

        createProduct: async (data) => {
            return await handleRequest(set, async () => {
                const response = await createNewProduct(data)
                set({ products: response })
                return response
            }, '')
        },
        getProducts: async () => {
            return await handleRequest(set, async () => {
                const response = await getProducts()
                set({ products: response.data })
                return response
            }, '')
        },
        updateProduct:async (data)=>{
            return await handleRequest(set,async ()=>{
              const response = await updateProduct(data)
              return response 
            },'')
            
        }
    }
}));

export const useProductStoreActions = () => useProductStore((state) => state.actions);
export const useProductData = () => useProductStore((state) => state.products);
