import React, { useState, useRef, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useAuthStore } from '../store/auth.store';
import { mdccService, MDCCDocument } from '../Service/mdcc.service';

interface FolderConfig {
  name: string;
  key: string;
  required: boolean;
  description: string;
}

const FOLDERS: FolderConfig[] = [
  { name: 'Commercial Invoice', key: 'Commercial_Invoice', required: true, description: 'Commercial invoice document' },
  { name: 'Packing List', key: 'Packing_List', required: true, description: 'Packing list document' },
  { name: 'Bill of Lading', key: 'Bill_of_Lading', required: true, description: 'Bill of lading document' },
  { name: 'Certificate of Origin', key: 'Certificate_of_Origin', required: false, description: 'Certificate of origin' },
  { name: 'Insurance Certificate', key: 'Insurance_Certificate', required: false, description: 'Insurance certificate' },
  { name: 'Quality Certificate', key: 'Quality_Certificate', required: false, description: 'Quality certificate' },
  { name: 'Manufacturing Certificate', key: 'Manufacturing_Certificate', required: false, description: 'Manufacturing certificate' },
  { name: 'Shipping Instructions', key: 'Shipping_Instructions', required: false, description: 'Shipping instructions' },
  { name: 'Export Documents', key: 'Export_Documents', required: false, description: 'Export-related documents' },
  { name: 'Import Documents', key: 'Import_Documents', required: false, description: 'Import-related documents' },
  { name: 'Other Documents', key: 'Other_Documents', required: false, description: 'Any other relevant documents' },
];

interface MDCCUploadProps {
  onClose: () => void;
  splitOrderId: string;
}

export const MDCCUpload: React.FC<MDCCUploadProps> = ({ onClose, splitOrderId }) => {
  const user = useAuthStore((state) => state.user);
  const [currentRequestId, setCurrentRequestId] = useState<string>('');
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [uploadedDocuments, setUploadedDocuments] = useState<Record<string, MDCCDocument[]>>({});
  const [isSending, setIsSending] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Initialize MDCC request automatically when component mounts
  useEffect(() => {
    initializeRequest();
  }, []);

  // Initialize MDCC request
  const initializeRequest = async () => {
    if (!user?.id) {
      toast.error('User not found');
      return;
    }

    try {
      setIsCreating(true);
      
      // Check if request already exists
      const existingRequest = await mdccService.getExistingRequest(splitOrderId, user.id);
      if (existingRequest.exists && existingRequest.request) {
        setCurrentRequestId(existingRequest.request.id);
        setCustomerEmail(existingRequest.request.customerEmail);
        setIsInitialized(true);
        toast.info('Existing MDCC request found');
        return;
      }

      // Create new request
      const request = await mdccService.createRequest(user.id, splitOrderId);
      setCurrentRequestId(request.id);
      setCustomerEmail(request.customerEmail);
      setIsInitialized(true);
      toast.success('MDCC request initialized');
    } catch (error) {
      console.error('Error creating MDCC request:', error);
      toast.error('Failed to initialize MDCC request');
    } finally {
      setIsCreating(false);
    }
  };

  // Handle file upload
  const handleFileUpload = async (folderKey: string, files: FileList | null) => {
    if (!files || files.length === 0 || !currentRequestId || !user?.id) return;

    try {
      const uploadPromises = Array.from(files).map(file => 
        mdccService.uploadDocument(currentRequestId, folderKey, file, user.id)
      );

      const results = await Promise.all(uploadPromises);
      
      setUploadedDocuments(prev => ({
        ...prev,
        [folderKey]: [...(prev[folderKey] || []), ...results]
      }));

      toast.success(`Uploaded ${results.length} file(s) to ${FOLDERS.find(f => f.key === folderKey)?.name}`);
      
      // Clear file input
      if (fileInputRefs.current[folderKey]) {
        fileInputRefs.current[folderKey]!.value = '';
      }
    } catch (error) {
      console.error('Error uploading files:', error);
      toast.error('Failed to upload files');
    }
  };

  // Send documents to customer
  const handleSendToCustomer = async () => {
    if (!currentRequestId || !user?.id) return;

    // Check if required folders have documents
    const requiredFolders = FOLDERS.filter(f => f.required);
    const missingRequired = requiredFolders.some(folder => 
      !uploadedDocuments[folder.key] || uploadedDocuments[folder.key].length === 0
    );

    if (missingRequired) {
      const missingFolders = requiredFolders
        .filter(folder => !uploadedDocuments[folder.key] || uploadedDocuments[folder.key].length === 0)
        .map(folder => folder.name)
        .join(', ');
      
      toast.error(`Please upload documents for required folders: ${missingFolders}`);
      return;
    }

    try {
      setIsSending(true);
      const { shareLink } = await mdccService.sendToCustomer(currentRequestId, user.id);
      
      toast.success(
        <div>
          Documents sent successfully! 
          <br />
          <a href={shareLink} target="_blank" rel="noopener noreferrer" className="underline text-white">
            View Share Link
          </a>
        </div>
      );
      
      onClose();
    } catch (error) {
      console.error('Error sending documents:', error);
      toast.error('Failed to send documents');
    } finally {
      setIsSending(false);
    }
  };

  // Delete document
  const handleDeleteDocument = async (folderKey: string, documentId: string) => {
    if (!user?.id) return;

    try {
      await mdccService.deleteDocument(documentId, user.id);
      setUploadedDocuments(prev => ({
        ...prev,
        [folderKey]: prev[folderKey]?.filter(doc => doc?.id !== documentId) || []
      }));
      toast.success('Document deleted successfully');
    } catch (error) {
      console.error('Error deleting document:', error);
      toast.error('Failed to delete document');
    }
  };

  const getTotalUploadedFiles = () => {
    return Object.values(uploadedDocuments).reduce((total, docs) => total + docs.length, 0);
  };

  const getUploadedFilesCount = (folderKey: string) => {
    return uploadedDocuments[folderKey]?.length || 0;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-blue-600 text-white p-4 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-semibold">Upload MDCC Documents</h2>
            <p className="text-blue-100 text-sm">
              Customer: {customerEmail || 'Loading...'} | 
              {currentRequestId && ` Request ID: ${currentRequestId}`}
              {isCreating && ' | Initializing...'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 text-2xl bg-blue-700 hover:bg-blue-800 w-8 h-8 rounded-full flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[70vh]">
          {!isInitialized ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <h3 className="text-lg font-medium mb-2">Initializing MDCC Document Request</h3>
              <p className="text-gray-600">
                Creating secure folder in OneDrive...
              </p>
            </div>
          ) : (
            <>
              {/* Summary Bar */}
              <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-semibold text-blue-800">Document Upload Summary</h3>
                    <p className="text-blue-600 text-sm">
                      Total Files Uploaded: <span className="font-bold">{getTotalUploadedFiles()}</span> | 
                      Required Folders: <span className="font-bold">{FOLDERS.filter(f => f.required).length}</span> | 
                      Optional Folders: <span className="font-bold">{FOLDERS.filter(f => !f.required).length}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-blue-600">
                      <strong>Request ID:</strong> {currentRequestId}
                    </p>
                  </div>
                </div>
              </div>

              {/* Folders Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {FOLDERS.map((folder) => (
                  <div key={folder.key} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-gray-900">
                            {folder.name}
                          </h4>
                          {folder.required && (
                            <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded">Required</span>
                          )}
                          {!folder.required && (
                            <span className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded">Optional</span>
                          )}
                          {getUploadedFilesCount(folder.key) > 0 && (
                            <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded">
                              {getUploadedFilesCount(folder.key)} file(s)
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600">{folder.description}</p>
                      </div>
                      
                      <div className="flex flex-col gap-2 ml-4">
                        <input
                          type="file"
                          ref={el => fileInputRefs.current[folder.key] = el}
                          onChange={(e) => handleFileUpload(folder.key, e.target.files)}
                          multiple
                          accept=".pdf,.jpg,.jpeg,.png,.xlsx,.xls,.doc,.docx"
                          className="hidden"
                          id={`file-${folder.key}`}
                        />
                        <label
                          htmlFor={`file-${folder.key}`}
                          className="bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700 cursor-pointer text-center whitespace-nowrap"
                        >
                          Upload Files
                        </label>
                      </div>
                    </div>

                    {/* Uploaded files list */}
                    {uploadedDocuments[folder.key] && uploadedDocuments[folder.key].length > 0 && (
                      <div className="mt-3 space-y-2 border-t pt-3">
                        <p className="text-xs font-medium text-gray-700 mb-2">Uploaded Files:</p>
                        {uploadedDocuments[folder.key].map((doc) => (
                          <div key={doc?.id} className="flex justify-between items-center p-2 bg-gray-50 rounded text-sm">
                            <div className="flex items-center space-x-2 flex-1">
                              <span className="font-medium truncate">{doc?.fileName}</span>
                              <span className="text-xs text-gray-500 whitespace-nowrap">
                                ({(doc?.fileSize / 1024 / 1024).toFixed(2)} MB)
                              </span>
                            </div>
                            <div className="flex space-x-2">
                              <a
                                href={doc?.shareLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 text-xs bg-blue-50 px-2 py-1 rounded"
                              >
                                Preview
                              </a>
                              <button
                                onClick={() => handleDeleteDocument(folder.key, doc?.id)}
                                className="text-red-600 hover:text-red-800 text-xs bg-red-50 px-2 py-1 rounded"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {(!uploadedDocuments[folder.key] || uploadedDocuments[folder.key].length === 0) && (
                      <div className="mt-2 text-center py-2 border border-dashed border-gray-300 rounded">
                        <p className="text-sm text-gray-500 italic">No files uploaded yet</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Action buttons */}
              <div className="flex justify-between items-center mt-8 pt-6 border-t">
                <div className="text-sm text-gray-600">
                  <p>
                    <strong>Note:</strong> Required folders must have at least one document before sending.
                  </p>
                </div>
                <div className="flex space-x-4">
                  <button
                    onClick={onClose}
                    className="px-6 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSendToCustomer}
                    disabled={isSending}
                    className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700 disabled:bg-gray-400 font-medium flex items-center gap-2"
                  >
                    {isSending ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Sending...
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                        Send to Customer
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};