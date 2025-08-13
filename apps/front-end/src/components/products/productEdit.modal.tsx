import { AddProductData } from "../../pages/interface/configuration.interface";
import { useEffect, useState } from "react";
import { validateForm, ValidationRules } from "../../util/validation.helper";
import { useProductData, useProductStoreActions } from "../../store/configuration/product.store";
import { useRawMaterialData, useRawMaterialStoreActions } from "../../store/configuration/rawMaterial.store";
import { toast } from "react-toastify";

interface Material {
    id: string;
    name: string;
    description: string;
    rawMaterialInput?: string;
}

interface EditProductModalProps {
    onClose: () => void;
    productId: string;
}

const EditProductModal: React.FC<EditProductModalProps> = ({ onClose, productId }) => {
    const { updateProduct, getProducts } = useProductStoreActions();
    const products = useProductData();
    const { getRawMaterials } = useRawMaterialStoreActions();
    const rawMaterials = useRawMaterialData();

    const [productData, setProductData] = useState<any>();
    const [form, setForm] = useState<AddProductData>({ productName: "", rawMaterials: [] });
    const [materials, setMaterials] = useState<Material[]>([]);
    const [selectedMaterialIds, setSelectedMaterialIds] = useState<string[]>([]);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 5;

    const rules: ValidationRules<typeof form> = {
        productName: { label: "Product Name", required: true },
    };

    useEffect(() => {
        const selectedProduct = products?.find((p) => p.id === productId);
        if (selectedProduct) {
            setProductData(selectedProduct);
            setForm({
                productName: selectedProduct.productName,
                rawMaterials: selectedProduct.rawMaterials,
            });
        }
        getRawMaterials();
    }, [products, productId, getRawMaterials]);

    useEffect(() => {
        if (rawMaterials && productData) {
            const formatted = rawMaterials.map((rm: any) => {
                const matched = productData.rawMaterials.find((p) => p.rawMaterial.id === rm.id);
                return {
                    id: rm.id,
                    name: rm.materialName,
                    description: rm.materialDescription,
                    rawMaterialInput: matched ? String(matched.quantity) : "",
                };
            });
            setMaterials(formatted);
            const preSelected = productData.rawMaterials.map((m) => m.rawMaterial.id);
            setSelectedMaterialIds(preSelected);
        }
    }, [rawMaterials, productData]);
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => ({ ...prev, [name]: undefined }));
    };

    const toggleMaterial = (id: string) => {
        setSelectedMaterialIds((prev) =>
            prev.includes(id) ? prev.filter((mid) => mid !== id) : [...prev, id]
        );
    };

    const handleRawMaterialChange = (id: string, value: string) => {
        setMaterials((prev) =>
            prev.map((m) => (m.id === id ? { ...m, rawMaterialInput: value } : m))
        );
    };

    const handleSubmit = async () => {
        const validationErrors = validateForm(form, rules, () => {
            const materialErrors: Record<string, string> = {};
            selectedMaterialIds.forEach((id) => {
                const material = materials.find((m) => m.id === id);
                if (!material) return;
                if (!material.rawMaterialInput || Number(material.rawMaterialInput) <= 0) {
                    materialErrors[`material_${id}`] = `${material.name} quantity must be > 0`;
                } else if (isNaN(Number(material.rawMaterialInput))) {
                    materialErrors[`material_${id}`] = `${material.name} quantity must be a number`;
                }
            });
            return materialErrors;
        });

        setErrors(validationErrors);
        if (Object.keys(validationErrors).length !== 0) return;

        const selectedMaterials = materials
            .filter((m) => selectedMaterialIds.includes(m.id))
            .map((m) => ({
                materialId: m.id,
                quantity: Number(m.rawMaterialInput),
            }));

        const payload: AddProductData = {
            productName: form.productName,
            rawMaterials: selectedMaterials,
        };

        const response = await updateProduct({ ...payload, id: productId });
        if (response.status) {
            toast.success(response.message);
            getProducts();
            onClose();
        } else {
            toast.error(response.message || "Failed to update product.");
        }
    };

    const paginatedMaterials = materials.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
    const totalPages = Math.ceil(materials.length / itemsPerPage);

    return (
        <div className="fixed inset-0 bg-opacity-30 backdrop-blur-sm z-50 flex justify-end transform transition-all duration-600 translate-x-0">
            <div className="w-[500px] h-full bg-white shadow-lg flex flex-col rounded-lg">
                <div className="px-5 py-4 border-b rounded-lg bg-gradient-to-r from-gray-200 to-gray-100 border-gray-300 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-gray-800">Edit Product</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 text-2xl cursor-pointer">
                        &times;
                    </button>
                </div>

                <div className="p-5 flex-1 overflow-y-auto font-poppins space-y-4">
                    <div>
                        <label className="block mb-1 font-medium">Product Name</label>
                        <input
                            className={`w-full border ${errors?.productName ? "border-red-500" : "border-gray-300"} rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400`}
                            type="text"
                            name="productName"
                            value={form.productName || ""}
                            onChange={handleChange}
                        />
                        {errors.productName && (
                            <span className="text-red-500 text-xs mt-1 block">{errors.productName}</span>
                        )}
                    </div>

                    <div>
                        <label className="block mb-1 font-medium">Materials</label>
                        <div className="overflow-x-auto border rounded border-gray-200">
                            <table className="w-full text-sm table-auto border border-gray-200">
                                <thead className="bg-gray-100 text-left">
                                    <tr>
                                        <th className="p-2">Select</th>
                                        <th className="p-2">Material Name</th>
                                        <th className="p-2">Description</th>
                                        <th className="p-2">Quantity</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedMaterials.map((material) => (
                                        <tr key={material.id} className="border-t border-gray-200">
                                            <td className="p-2 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedMaterialIds.includes(material.id)}
                                                    onChange={() => toggleMaterial(material.id)}
                                                />
                                            </td>
                                            <td className="p-2">{material.name}</td>
                                            <td className="p-2">{material.description}</td>
                                            <td className="p-2">
                                                <input
                                                    type="text"
                                                    placeholder="Qty"
                                                    className={`border rounded px-2 py-1 text-xs w-18 ${errors[`material_${material.id}`] ? "border-red-500" : "border-gray-300"}`}
                                                    value={material.rawMaterialInput}
                                                    onChange={(e) => handleRawMaterialChange(material.id, e.target.value)}
                                                />
                                                {errors[`material_${material.id}`] && (
                                                    <span className="text-red-500 text-[10px] mt-1 block">
                                                        {errors[`material_${material.id}`]}
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex justify-end items-center space-x-1 mt-2">
                            <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} className="px-2 py-0 border rounded disabled:opacity-50" disabled={currentPage === 1}>‹</button>
                            {[...Array(totalPages)].map((_, i) => (
                                <button key={i} onClick={() => setCurrentPage(i + 1)} className={`px-2 py-0 rounded text-sm border ${currentPage === i + 1 ? "bg-mainBackground text-white" : "bg-white"}`}>
                                    {i + 1}
                                </button>
                            ))}
                            <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} className="px-2 py-0 border rounded disabled:opacity-50" disabled={currentPage === totalPages}>›</button>
                        </div>
                    </div>
                </div>

                <div className="px-5 py-3 flex justify-end gap-2">
                    <button className="px-2 py-0 bg-white border-2 border-cyan-700 text-sm font-medium rounded hover:bg-gray-200 cursor-pointer" onClick={onClose}>Cancel</button>
                    <button onClick={handleSubmit} className="px-4 py-2 text-white text-sm font-medium rounded bg-[#1C61AD] cursor-pointer">Update</button>
                </div>
            </div>
        </div>
    );
};

export default EditProductModal;
