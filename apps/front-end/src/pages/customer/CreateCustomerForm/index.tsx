import React, { useState, useRef, useEffect } from "react";
import { useCustomerStore } from "../../../store/customer.store";
import { customerService } from "../service/customer.service";
import { fileUploadService } from "../service/file-upload.service";
import { useLocation } from "react-router-dom";
import { FileText, Banknote as Bank, Truck, Building, Edit3 } from "lucide-react";

import SectionHeader from "./Shared/SectionHeader";
import { getStatusBadge } from "../helper/components";
import SalesDataSection from "./Sections/SalesDataSection";
import SoldToPartySection from "./Sections/SoldToPartySection";
import ContactSection from "./Sections/ContactSection";
import AddressSection from "./Sections/AddressSection";
import BankDetailsSection from "./Sections/BankDetailsSection";
import LocalInformationSection from "./Sections/LocalInformationSection";
import { useUserInfo } from "store/auth.store";
// import SoldToPartySection from "./Sections/SoldToPartySection";
// import ContactSection from "./Sections/ContactSection";
// import SalesDataSection from "./Sections/SalesDataSection";
// import BankDetailsSection from "./Sections/BankDetailsSection";
// import AddressSection from "./Sections/AddressSection";
// import { getStatusBadge } from "./helper/components";

const CreateCustomerForm: React.FC = () => {
    const {
        customerName,
        email,
        contactNo,
        status,
        metadata,
        setField,
        setMetadata,
        reset,
    } = useCustomerStore();

    const location = useLocation();
    const rowData = location.state || null;

   useEffect(() => {
       if (rowData) {
         console.log('Initializing form with rowData:', rowData);
         setField('customerName', rowData.customerName || '');
         setField('email', rowData.email || '');
         setField('contactNo', rowData.contactNo || '');
   
         if (rowData.metadata) {
           console.log('Setting metadata:', rowData.metadata);
           Object.entries(rowData.metadata).forEach(([key, value]) => {
             if (key !== 'addresses') {
               setMetadata(key, value || (key === 'gstno' ? [] : key === 'taxCategories' ? [] : ''));
             }
           });
   
           if (rowData.metadata.addresses) {
             console.log('Setting addresses:', rowData.metadata.addresses);
             setMetadata("addresses", rowData.metadata.addresses);
             const newFileFields: Record<string, string[]> = {};
             rowData.metadata.addresses.forEach(addr => {
               newFileFields[addr.id] = [`${addr.type}_intransitCertificate_${addr.id}`];
             });
             
           }
         }
   
         setIsEditing(rowData.status !== 'approved');
       }
   
       return () => {
         console.log('Cleaning up form state');
         reset();
         
       };
     }, [rowData, setField, setMetadata, reset]);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const user=useUserInfo()
    const isEditable = true
    // !rowData || rowData.status === "draft" || rowData.status === "rejected" || isEditing;

    const handleSubmit = async (e: React.FormEvent, isDraft = false) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const payload = {
                customerName:metadata.customerName,
                email:metadata.email,
                contactNo:metadata.contactNo,
                status: isDraft ? "draft" : "pending",
                metadata: { ...metadata,requestedBy:user.email },
            };
            if (rowData) {
                await customerService.createCustomer({ id: rowData.id, ...payload });
            } else {
                await customerService.createCustomer(payload);
            }
            alert(isDraft ? "Saved as draft" : "Submitted successfully!");
            setIsEditing(false);
        } catch (err) {
            console.error("Error saving customer:", err);
            alert("Error saving customer");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            // onSubmit={(e) => handleSubmit(e)}
            className="max-w-7xl mx-auto bg-white p-8 rounded-2xl shadow-lg space-y-8"
        >
            <div className="flex justify-between items-center border-b pb-6">
                <div>
                    <h1 className="text-3xl font-bold text-headingText">
                        {rowData ? "Customer Details" : "Create New Customer"}
                    </h1>
                    <p className="text-gray-600 mt-1">
                        {rowData ? `Customer ID: ${rowData.customerId}` : "Fill customer details below"}
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    {rowData && getStatusBadge(rowData.status)}
                    {rowData?.status === "approved" && !isEditing && (
                        <button
                            type="button"
                            onClick={() => setIsEditing(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            <Edit3 className="w-4 h-4" /> Edit
                        </button>
                    )}
                </div>
            </div>
            <SalesDataSection isEditable={isEditable} setMetadata={setMetadata} metadata={metadata} />
            <SoldToPartySection isEditable={isEditable} setMetadata={setMetadata} metadata={metadata} />
            <ContactSection isEditable={isEditable} setMetadata={setMetadata} metadata={metadata} />


            <AddressSection isEditable={isEditable} setMetadata={setMetadata} metadata={metadata} />
            <BankDetailsSection isEditable={isEditable} setMetadata={setMetadata} metadata={metadata} />
             <LocalInformationSection isEditable={isEditable} setMetadata={setMetadata} metadata={metadata} />
            <div className="flex justify-end gap-4">
                <button type="button" className="px-6 py-2 bg-gray-200 rounded-lg">
                    Cancel
                </button>
                {isEditable && (
                    <>
                        <button
                            type="button"
                            onClick={(e) => handleSubmit(e, true)}
                            disabled={isSubmitting}
                            className="px-6 py-2 bg-blue-200 text-blue-700 rounded-lg"
                        >
                            Save as Draft
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                             onClick={(e) => handleSubmit(e, false)}
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                            {isSubmitting ? "Submitting..." : "Submit for Approval"}
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default CreateCustomerForm;
