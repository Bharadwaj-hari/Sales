import React, { useEffect, useState } from 'react';
import { useProformaInvoiceStore } from "../store/performaInvoice.store";
import { useUserStore } from "../store/user.store";
import { useLocation } from 'react-router-dom';
import View from "../assets/View.png";
import Download from '../assets/DownloadI.png';
import { useDocumentStore } from "../store/document.store";
import PDFViewerSidebar from '../components/common/pdfFileView/pdfView';

interface ProformaInvoice {
  id: string;
  piNumber: string;
  versionNumber: string;
  createdDate: string;
  createdBy: string;
}

interface ProformaInvoiceListProps {
  splitOrderId: string;
  onViewClick?: (invoice: ProformaInvoice) => void;
  onDownloadClick?: (invoice: ProformaInvoice) => void;
}

interface UserEmailMap {
  [userId: string]: string;
}

const ProformaInvoiceList: React.FC<ProformaInvoiceListProps> = ({
  onViewClick,
  onDownloadClick
}) => {
  const { invoices, fetchInvoicesBySplitOrder, loading, error } = useProformaInvoiceStore();
  const { users, actions: { getAllUsers } } = useUserStore();
  const location = useLocation();
  const splitOrderId = location.state?.splitOrderId;
  const { signedUrl, fetchSignedUrl } = useDocumentStore();
  console.log('splitOrderId',splitOrderId);

  const [userEmailMap, setUserEmailMap] = useState<UserEmailMap>({});
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [isPdfOpen, setIsPdfOpen] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);


  // Fetch all users on component mount
  useEffect(() => {
    const loadUsers = async () => {
      setLoadingUsers(true);
      try {
        await getAllUsers();
      } catch (error) {
        console.error('Error loading users:', error);
      } finally {
        setLoadingUsers(false);
      }
    };
    loadUsers();
  }, [getAllUsers]);

  // Create user email mapping when users are loaded
  useEffect(() => {
    if (users.length > 0) {
      const emailMap: UserEmailMap = {};
      users.forEach(user => {
        emailMap[user.id] = user.email || 'Unknown User';
      });
      setUserEmailMap(emailMap);
    }
  }, [users]);

  // Fetch invoices when splitOrderId is available
  useEffect(() => {
    const fetchInvoices = async () => {
      console.log('splitOrderId', splitOrderId);
      if (splitOrderId) {
        await fetchInvoicesBySplitOrder(splitOrderId);
      }
    };
    fetchInvoices();
  }, [splitOrderId, fetchInvoicesBySplitOrder]);

  useEffect(() => {
    console.log('Invoices updated:', invoices);
  }, [invoices]);

  useEffect(() => {
    console.log("📄 Signed PDF URL ready:", signedUrl);
  if (signedUrl) {
    console.log("📄 Signed PDF URL ready:", signedUrl);
  }
}, [signedUrl]);


  // Helper function to get user email from userId
  const getUserEmail = (userId: string): string => {
    return userEmailMap[userId] || userId;
  };

  // Helper function to format user display name
  const getUserDisplayName = (userId: string): string => {
    const email = getUserEmail(userId);
    if (email?.includes('@')) {
      return email.split('@')[0];
    }
    return email;
  };



const handleViewClick = async (invoice: any) => {
  if (!invoice) return;

  if (invoice.pdfUrl) {
    setPdfUrl(invoice.pdfUrl);
    setIsPdfOpen(true);
    return;
  }

  if (invoice.pdfPath) {
    const url = await fetchSignedUrl(invoice.pdfPath);
    if (url) {
      setPdfUrl(url);
      setIsPdfOpen(true);
    }
  }
};


const handleDownloadClick = async (invoice: ProformaInvoice) => {
  try {
    // Use the correct endpoint with the invoice ID
    const downloadUrl = `http://localhost:3002/proforma-invoice/${invoice.id}/download`;

    const response = await fetch(downloadUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/pdf",
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error("Invoice not found");
      }
      throw new Error("Failed to download invoice");
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);

    // Create temporary link to trigger download
    const link = document.createElement("a");
    link.href = url;
    
    // Extract filename from response headers or create one
    const contentDisposition = response.headers.get('content-disposition');
    let filename = `Proforma_Invoice_${invoice.id}_v${invoice.version}.pdf`;
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="(.+)"/);
      if (filenameMatch) {
        filename = filenameMatch[1];
      }
    }
    
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (err) {
    console.error("Error downloading invoice:", err);
    // You can add a toast notification here
    alert(`Download failed: ${err.message}`);
  }
};


  if (loading || loadingUsers) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">
            {loading ? 'Loading invoices...' : 'Loading user data...'}
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="text-center text-red-600">
          <p>Error loading invoices: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header outside the card */}
      <div className="mb-4 flex items-center gap-3">
        <button
          onClick={() => window.history.back()}
          className="flex items-center text-gray-600 hover:text-gray-800"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            {/* Custom back-minus combination */}
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>
        <h2 className="text-xl font-semibold text-gray-800">List of Proforma Invoice</h2>
      </div>

    {isPdfOpen && pdfUrl && (
  <PDFViewerSidebar fileUrl={pdfUrl} onClose={() => setIsPdfOpen(false)} />
)}


      {/* Table Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="px-4 py-2 text-left text-xs text-[#202020] text-500">
                  PI Number
                </th>
                <th className="px-4 py-2 text-left text-xs text-[#202020] text-500">
                  Version Number
                </th>
                <th className="px-4 py-2 text-left text-xs text-[#202020] text-500">
                  Created Date
                </th>
                <th className="px-4 py-2 text-left text-xs text-[#202020] text-500">
                  Created By
                </th>
                <th className="px-4 py-2 text-left text-xs text-[#202020] text-500">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {invoices.map((invoice) => (
                <tr
                  key={invoice.id}
                  className="hover:bg-gray-50 transition-colors duration-150"
                >
                  <td className="px-4 py-2 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{invoice.id}</div>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium">
                      V{invoice.version}
                    </span>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {new Date(invoice.createdAt).toLocaleDateString('en-GB')}
                    </div>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{getUserDisplayName(invoice.createdBy)}</div>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-3">
                      {/* View Button */}
                      <button
                        onClick={() => handleViewClick(invoice)}
                        className="text-blue-600 hover:text-blue-900 transition-colors duration-200 p-1 rounded hover:bg-blue-50"
                        title="View Invoice"
                      >
                        <img
                          src={View}
                          alt="View Invoice"
                          className="w-5 h-5"
                        />
                      </button>

                      {/* Download Button */}
                      <button
                        onClick={() => handleDownloadClick(invoice)}
                        className="text-green-600 hover:text-green-900 transition-colors duration-200 p-1 rounded hover:bg-green-50"
                        title="Download Invoice"
                      >
                        <img
                          src={Download}
                          alt="Download Invoice"
                          className="w-5 h-5"
                        />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        {invoices.length === 0 && (
          <div className="px-6 py-8 text-center">
            <p className="text-sm text-gray-500">No invoices found for this order</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProformaInvoiceList;