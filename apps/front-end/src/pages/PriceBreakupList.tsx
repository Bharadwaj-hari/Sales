// components/PriceBreakupTable.tsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { usePriceBreakupStore } from "../store/priceBreakup.store";
import PriceBreakupPopup, { PriceBreakupData } from "./PriceBreakupPopup";
import * as ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

interface PriceBreakupTableProps {}

interface Filters {
  soNumber: string;
  customer: string;
  product: string;
  dateFrom: string;
  dateTo: string;
}

const ITEMS_PER_PAGE = 10;

/* ────────────────────── Tooltip ────────────────────── */
const Tooltip: React.FC<{
  content: string;
  children: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
}> = ({ content, children, position = 'top' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const positionClasses = {
    top: 'bottom-full left-1/2 transform -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 transform -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 transform -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 transform -translate-y-1/2 ml-2'
  };
  return (
    <div className="relative inline-block">
      <div
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        className="w-full"
      >
        {children}
      </div>
      {isVisible && (
        <div
          className={`absolute z-50 ${positionClasses[position]} px-3 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg shadow-sm whitespace-nowrap`}
        >
          {content}
          <div
            className={`absolute w-2 h-2 bg-gray-900 transform rotate-45 ${
              position === 'top' ? 'top-full left-1/2 -translate-x-1/2 -mt-1' :
              position === 'bottom' ? 'bottom-full left-1/2 -translate-x-1/2 -mb-1' :
              position === 'left' ? 'left-full top-1/2 -translate-y-1/2 -ml-1' :
              'right-full top-1/2 -translate-y-1/2 -mr-1'
            }`}
          />
        </div>
      )}
    </div>
  );
};

/* ────────────────────── TruncatedText ────────────────────── */
const TruncatedText: React.FC<{
  text: string | number;
  maxLength?: number;
  className?: string;
}> = ({ text, maxLength = 20, className = "" }) => {
  const stringText = String(text);
  const isTruncated = stringText.length > maxLength;
  const displayText = isTruncated ? `${stringText.substring(0, maxLength)}...` : stringText;

  if (isTruncated) {
    return (
      <Tooltip content={stringText}>
        <span className={`cursor-help ${className}`}>{displayText}</span>
      </Tooltip>
    );
  }
  return <span className={className}>{displayText}</span>;
};

/* ────────────────────── Helpers ────────────────────── */
const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (dateString?: string): string => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

/* ────────────────────── Excel Export ────────────────────── */
const exportToExcel = async (data: any[], fileName: string) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Price Breakups');

  // Define columns
  worksheet.columns = [
    { header: 'SO Number', key: 'salesOrderNumber', width: 15 },
    { header: 'Customer', key: 'customerName', width: 20 },
    { header: 'Product', key: 'productModule', width: 18 },
    { header: 'Insurance (₹)', key: 'moduleInsurance', width: 14 },
    { header: 'Interest (₹)', key: 'interestOnPaymentTerms', width: 14 },
    { header: 'Freight (₹)', key: 'freight', width: 14 },
    { header: 'Hedging Cost (₹)', key: 'hedgingCost', width: 14 },
    { header: 'Working Capital (₹)', key: 'workingCapitalCost', width: 16 },
    { header: 'Spares (₹)', key: 'spares', width: 14 },
    { header: 'Contingency (₹)', key: 'contingency', width: 14 },
    { header: 'Total Allocated Cost (₹)', key: 'totalAllocatedCost', width: 20 },
    { header: 'Created On', key: 'createdAt', width: 15 },
  ];

  // Add rows
  data.forEach(item => {
    worksheet.addRow({
      salesOrderNumber: item.salesOrderNumber,
      customerName: item.customerName,
      productModule: item.productModule,
      moduleInsurance: item.moduleInsurance,
      interestOnPaymentTerms: item.interestOnPaymentTerms,
      freight: item.freight,
      hedgingCost: item.hedgingCost,
      workingCapitalCost: item.workingCapitalCost,
      spares: item.spares,
      contingency: item.contingency,
      totalAllocatedCost: item.totalAllocatedCost,
      createdAt: item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-IN') : 'N/A',
    });
  });

  // Style header
  worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1E40AF' }
  };
  worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

  // Format currency columns
  const currencyColumns = ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];
  currencyColumns.forEach(col => {
    worksheet.getColumn(col).numFmt = '₹#,##0';
  });

  // Format total cost
  worksheet.getColumn('K').numFmt = '₹#,##0';

  // Generate buffer and download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/octet-stream' });
  saveAs(blob, `${fileName}.xlsx`);
};

/* ────────────────────── Main Component ────────────────────── */
const PriceBreakupTable: React.FC<PriceBreakupTableProps> = () => {
  const { list, loading, error, fetchAll, updateBreakup } = usePriceBreakupStore();

  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilter, setShowFilter] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    soNumber: '',
    customer: '',
    product: '',
    dateFrom: '',
    dateTo: ''
  });

  // Edit state
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [selectedBreakup, setSelectedBreakup] = useState<PriceBreakupData | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Reset page on search / filter change
  useEffect(() => { setCurrentPage(1); }, [searchTerm, filters]);

  /* ────── Filtering ────── */
  const filteredData = useMemo(() => {
    if (!list) return [];
    return list.filter(item => {
      const matchesSearch = Object.values(item).some(v =>
        String(v).toLowerCase().includes(searchTerm.toLowerCase())
      );
      const matchesSoNumber = !filters.soNumber ||
        item.salesOrderNumber?.toLowerCase().includes(filters.soNumber.toLowerCase());
      const matchesCustomer = !filters.customer ||
        item.customerName?.toLowerCase().includes(filters.customer.toLowerCase());
      const matchesProduct = !filters.product ||
        item.productModule?.toLowerCase().includes(filters.product.toLowerCase());
      const matchesDateFrom = !filters.dateFrom ||
        new Date(item.createdAt) >= new Date(filters.dateFrom);
      const matchesDateTo = !filters.dateTo ||
        new Date(item.createdAt) <= new Date(filters.dateTo);

      return matchesSearch && matchesSoNumber && matchesCustomer && matchesProduct && matchesDateFrom && matchesDateTo;
    });
  }, [list, searchTerm, filters]);

  /* ────── Pagination ────── */
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    return filteredData.slice(start, end);
  }, [filteredData, currentPage]);

  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);

  const clearFilters = () => {
    setFilters({ soNumber: '', customer: '', product: '', dateFrom: '', dateTo: '' });
  };

  /* ────── Edit Handler ────── */
  const handleEdit = (breakup: any) => {
    setSelectedBreakup(breakup);
    setIsPopupOpen(true);
  };

  const handleSave = useCallback(async (updatedData: PriceBreakupData) => {
    if (!selectedBreakup?.id) return;

    try {
      await updateBreakup(selectedBreakup.id, updatedData);
      await fetchAll();
      setIsPopupOpen(false);
      setSelectedBreakup(null);
    } catch (err) {
      console.error("Failed to update:", err);
    }
  }, [selectedBreakup, updateBreakup, fetchAll]);

  const handleClosePopup = () => {
    setIsPopupOpen(false);
    setSelectedBreakup(null);
  };

  /* ────── Export Handler ────── */
  const handleExport = async () => {
    if (filteredData.length === 0) return;

    setExporting(true);
    try {
      const fileName = `Price_Breakups_${new Date().toISOString().slice(0, 10)}`;
      await exportToExcel(filteredData, fileName);
    } catch (err) {
      console.error("Export failed:", err);
      alert("Failed to export data. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  /* ────── UI ────── */
  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Loading price breakups...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center">
          <svg className="w-5 h-5 text-red-600 mr-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <div>
            <h3 className="text-sm font-medium text-red-800">Error loading price breakups</h3>
            <p className="text-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>
        <button
          onClick={fetchAll}
          className="mt-3 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* ────── Header ────── */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex flex-col gap-4">
          {/* Title + Search + Filter + Export */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h2 className="text-lg font-semibold text-gray-900">Price Breakup Records</h2>

            <div className="flex gap-2 w-full sm:w-auto">
              {/* Search */}
              <div className="relative flex-1 sm:flex-initial sm:w-64">
                <input
                  type="text"
                  placeholder="Search price breakups..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>

              {/* Filter Toggle */}
              <button
                onClick={() => setShowFilter(prev => !prev)}
                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V20a1 1 0 01-1.555.832L9 17.666V15.5a1 1 0 00-.293-.707L2.293 8.293A1 1 0 012 7.586V4z" />
                </svg>
                Filter
                {(filters.soNumber || filters.customer || filters.product || filters.dateFrom || filters.dateTo) && (
                  <span className="ml-1 bg-blue-700 text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {(filters.soNumber ? 1 : 0) + (filters.customer ? 1 : 0) + (filters.product ? 1 : 0) + (filters.dateFrom ? 1 : 0) + (filters.dateTo ? 1 : 0)}
                  </span>
                )}
              </button>

              {/* Export Button */}
              <button
                onClick={handleExport}
                disabled={exporting || filteredData.length === 0}
                className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {exporting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Exporting...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Export ({filteredData.length})
                  </>
                )}
              </button>
            </div>
          </div>

          {/* ────── Inline Filter Panel ────── */}
          {showFilter && (
            <div className="animate-in slide-in-from-top-2 duration-200 bg-gray-50 rounded-lg p-4 border border-gray-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">SO Number</label>
                  <input
                    type="text"
                    value={filters.soNumber}
                    onChange={e => setFilters(p => ({ ...p, soNumber: e.target.value }))}
                    placeholder="e.g. SO12345"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Customer</label>
                  <input
                    type="text"
                    value={filters.customer}
                    onChange={e => setFilters(p => ({ ...p, customer: e.target.value }))}
                    placeholder="e.g. ABC Corp"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Product</label>
                  <input
                    type="text"
                    value={filters.product}
                    onChange={e => setFilters(p => ({ ...p, product: e.target.value }))}
                    placeholder="e.g. 540W Module"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
                  <input
                    type="date"
                    value={filters.dateFrom}
                    onChange={e => setFilters(p => ({ ...p, dateFrom: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
                  <input
                    type="date"
                    value={filters.dateTo}
                    onChange={e => setFilters(p => ({ ...p, dateTo: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <button
                    onClick={clearFilters}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                  >
                    Clear All
                  </button>
                  <button
                    onClick={() => setShowFilter(false)}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ────── Table ────── */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SO Number</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Insurance</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Interest</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Freight</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hedging Cost</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Working Capital</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Spares</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contingency</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Confirmed Selling Price</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={13} className="px-4 py-8 text-center text-gray-500">
                  {searchTerm || Object.values(filters).some(v => v)
                    ? 'No price breakups found matching your criteria.'
                    : 'No price breakups available.'}
                </td>
              </tr>
            ) : (
              paginatedData.map(breakup => (
                <tr key={breakup.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <TruncatedText text={breakup.salesOrderNumber} maxLength={12} className="text-sm font-medium text-gray-900" />
                  </td>
                  <td className="px-4 py-3">
                    <TruncatedText text={breakup.customerName} maxLength={15} className="text-sm text-gray-900" />
                  </td>
                  <td className="px-4 py-3">
                    <TruncatedText text={breakup.productModule} maxLength={15} className="text-sm text-gray-900" />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    <TruncatedText text={formatCurrency(breakup.moduleInsurance)} maxLength={10} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    <TruncatedText text={formatCurrency(breakup.interestOnPaymentTerms)} maxLength={10} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    <TruncatedText text={formatCurrency(breakup.freight)} maxLength={10} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    <TruncatedText text={formatCurrency(breakup.hedgingCost)} maxLength={10} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    <TruncatedText text={formatCurrency(breakup.workingCapitalCost)} maxLength={10} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    <TruncatedText text={formatCurrency(breakup.spares)} maxLength={10} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    <TruncatedText text={formatCurrency(breakup.contingency)} maxLength={10} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`text-sm font-semibold ${breakup.totalAllocatedCost > 0 ? 'text-green-600' : 'text-gray-900'}`}>
                      {formatCurrency(breakup.totalAllocatedCost)}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(breakup.createdAt)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <button
                      onClick={() => handleEdit(breakup)}
                      className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ────── Pagination ────── */}
      {totalPages > 1 && (
        <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-gray-700">
            Showing <span className="font-medium">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> to{' '}
            <span className="font-medium">{Math.min(currentPage * ITEMS_PER_PAGE, filteredData.length)}</span> of{' '}
            <span className="font-medium">{filteredData.length}</span> results
          </p>
          <div className="flex gap-1">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-sm border border-gray-300 rounded-md bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>

            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) pageNum = i + 1;
              else if (currentPage <= 3) pageNum = i + 1;
              else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
              else pageNum = currentPage - 2 + i;

              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`px-3 py-1 text-sm border rounded-md ${
                    currentPage === pageNum
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {pageNum}
                </button>
              );
            }).filter(btn => btn.key !== null)}

            {totalPages > 5 && currentPage < totalPages - 2 && (
              <>
                <span className="px-2 py-1 text-sm text-gray-500">...</span>
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-md bg-white text-gray-700 hover:bg-gray-50"
                >
                  {totalPages}
                </button>
              </>
            )}

            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 text-sm border border-gray-300 rounded-md bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* ────── Edit Popup ────── */}
      {selectedBreakup && (
        <PriceBreakupPopup
          isOpen={isPopupOpen}
          onClose={handleClosePopup}
          onSave={handleSave}
          salesOrderNumber={selectedBreakup.salesOrderNumber}
          customerName={selectedBreakup.customerName}
          productModule={selectedBreakup.productModule}
          confirmedSellingPrice={selectedBreakup.totalAllocatedCost}
          existingData={selectedBreakup}
        />
      )}
    </div>
  );
};

export default PriceBreakupTable;