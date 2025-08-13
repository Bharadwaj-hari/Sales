import { useEffect, useState } from "react";
import AddProductModal from "./products.modal";
import { useProductData, useProductStoreActions } from "../../store/configuration/product.store";
import EditProductModal from "./productEdit.modal";
import { VikiTable } from "../common/Table";



const Products = () => {
    const [openModal, setOpenModal] = useState(false);
    const { getProducts } = useProductStoreActions()
    const [editModal,setEditModal] = useState(false)
    const [selectedProduct,setSelectedProduct] = useState<any>(null)
    const products = useProductData()

    const productColumns = [
        { key: 'id', label: 'ID', sortable: true },
        { key: 'productName', label: 'Product Name', sortable: true },
        {
            key: 'createdAt', label: 'Created Date', sortable: true, render: (date: string) => {
                return (
                    <div>
                        {new Date(date).toLocaleDateString('en-IN', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                        })}
                    </div>
                )
            }
        },
        {
            key: 'id', label: "Action", render: (data) => {
                console.log(data)
                return (
                    <div onClick={()=>{
                        setEditModal(true)
                        setSelectedProduct(data)
                        }} className="text-sm underline text-blue-400 text-center cursor-pointer">
                        view
                    </div>
                )
            }
        }
    ]

    useEffect(() => {
        getProducts()
    }, [])

    return (
        <div>
            <div className="flex justify-end mb-4 ">
                <button onClick={() => setOpenModal(true)}
                    className="bg-background text-primary font-semibold border-2 border-cyan-700 hover:bg-[#1C61AD] hover:text-white hover:bg-layoutBg px-3 py-1 rounded-md transition-all duration-200 cursor-pointer"
                >
                    + Add Product
                </button>
            </div>
            <VikiTable title="Products" columns={productColumns} data={products} pageSize={10} />
            {openModal && <AddProductModal onClose={() => setOpenModal(false)} />}
                {editModal  && <EditProductModal onClose={()=>setEditModal(false)} productId={selectedProduct}/>}
        </div>
    );
};

export default Products;

