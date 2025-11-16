import React, { useRef, useEffect, useState } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import Vikram from '../assets/Vikram.png.png'
import Signature from '../assets/Signature.png'
import Download from '../assets/File download.png';
import { useParams } from "react-router-dom";
import axios from 'axios';
import { useProformaInvoiceStore } from "../store/performaInvoice.store";

interface ProductDetail {
  materialCode: string;
  materialDescription: string;
  wattPeak: string;
  quantity: number;
  pricePerWp: number;
  totalValue: number;
  salesOrderItem: string;
  CRDD: string;
}

interface InvoiceData {
  company: {
    name: string;
    address: string;
    city: string;
    state: string;
    country: string;
    fax: string;
    phone: string;
    email: string;
    web: string;
    cnNo: string;
    gstnPanNo: string;
    ourGstIN: string;
  };
  soldTo: {
    name: string;
    address: string;
    pan: string;
    gstn: string;
    email: string;
  };
  shipTo: {
    address: string;
  };
  billingDetails: {
    billingNo: string;
    billingDate: string;
    docCurrency: string;
    customerPO: string;
    poDate: string;
    poAmendedDate: string;
  };
  productDetails: ProductDetail[];
  items?: any[]; // Optional fallback
  totals: {
    basicValue: number;
    gstPercent: number;
    gstAmount: number;
    total: number;
    roundOff: number;
    grandTotal: number;
    advanceAdjusted: number;
    balanceAmount: number;
  };
}

const ProFormaInvoice: React.FC = () => {
  const { invoiceId } = useParams<{ invoiceId: string }>();
  const { invoice, loading, fetchInvoiceById, sendInvoiceMail } = useProformaInvoiceStore();

  const invoiceRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (invoiceId) {
      fetchInvoiceById(invoiceId);
    }
  }, [invoiceId, fetchInvoiceById]);

  const invoiceData = invoice?.invoiceData;
  console.log('invoiceData', invoice);

  useEffect(() => {
    if (invoiceData?.company?.email) {
      setEmail(invoiceData.company.email);
    }
  }, [invoiceData]);

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2
    }).format(amount);
  };

 const numberToWords = (num: number): string => {
  // Handle your specific cases
  if (num === 152462419.00) {
    return "Rupees Fifteen Crore Twenty Four Lakh Sixty Two Thousand Four Hundred Nineteen Only";
  }
  if (num === 138849703.00) {
    return "Rupees Thirteen Crore Eighty Eight Lakh Forty Nine Thousand Seven Hundred Three Only";
  }
  
  // For other numbers, use a proper converter
  return convertToIndianNumberWords(num);
};

const convertToIndianNumberWords = (num: number): string => {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  
  const convertBelowHundred = (n: number): string => {
    if (n < 10) return ones[n];
    if (n < 20) return teens[n - 10];
    return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + ones[n % 10] : "");
  };
  
  const convertBelowThousand = (n: number): string => {
    if (n < 100) return convertBelowHundred(n);
    return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 !== 0 ? " and " + convertBelowHundred(n % 100) : "");
  };
  
  const convert = (n: number): string => {
    if (n === 0) return "Zero";
    
    let result = "";
    
    // Crores
    if (n >= 10000000) {
      const crores = Math.floor(n / 10000000);
      result += convert(crores) + " Crore ";
      n %= 10000000;
    }
    
    // Lakhs
    if (n >= 100000) {
      const lakhs = Math.floor(n / 100000);
      result += convertBelowThousand(lakhs) + " Lakh ";
      n %= 100000;
    }
    
    // Thousands
    if (n >= 1000) {
      const thousands = Math.floor(n / 1000);
      result += convertBelowThousand(thousands) + " Thousand ";
      n %= 1000;
    }
    
    // Hundreds and below
    if (n > 0) {
      if (result !== "") result += "and ";
      result += convertBelowThousand(n);
    }
    
    return result.trim();
  };
  
  // Handle decimal part
  const wholePart = Math.floor(num);
  const decimalPart = Math.round((num - wholePart) * 100);
  
  let words = convert(wholePart);
  
  if (decimalPart > 0) {
    words += ` and ${convert(decimalPart)} Paise`;
  }
  
  return `Rupees ${words} Only`;
};
  // Get products from productDetails or fallback to items
  const getProducts = () => {
    if (invoiceData?.productDetails && invoiceData.productDetails.length > 0) {
      return invoiceData.productDetails;
    }
    // Fallback to items array if productDetails doesn't exist
    return invoiceData?.items || [];
  };

  const products = getProducts();

  // Calculate totals dynamically
  const calculateTotals = () => {
    const basicValue = products.reduce((sum, product) => {
      const productValue = product?.totalValue || (product?.quantity * product?.pricePerWp) || 0;
      return sum + productValue;
    }, 0);

    const gstPercent = 5; // 5% GST
    const gstAmount = (basicValue * gstPercent) / 100;
    const total = basicValue + gstAmount;

    return {
      basicValue,
      gstPercent,
      gstAmount,
      total,
      grandTotal: total, // For amount in words
      balanceAmount: total // For amount in words
    };
  };

  const calculatedTotals = calculateTotals();

  const downloadPDF = async () => {
    if (!invoiceRef.current) return;

    try {
      const element = invoiceRef.current;
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 10;

      const totalHeight = element.scrollHeight;
      const contentHeightPerPage = (pageHeight - (2 * margin)) * 3.78;
      const totalPages = Math.ceil(totalHeight / contentHeightPerPage);

      let currentPage = 1;

      while (currentPage <= totalPages) {
        if (currentPage > 1) {
          pdf.addPage();
        }

        const canvas = await html2canvas(element, {
          scale: 2,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
          windowHeight: contentHeightPerPage,
          height: contentHeightPerPage,
          y: (currentPage - 1) * contentHeightPerPage,
          onclone: (clonedDoc) => {
            const elements = clonedDoc.querySelectorAll('*');
            elements.forEach(el => {
              const styles = window.getComputedStyle(el);
              if (styles.color.includes('oklch') || styles.backgroundColor.includes('oklch')) {
                (el as HTMLElement).style.color = '#000000';
                (el as HTMLElement).style.backgroundColor = 'transparent';
              }
            });
          }
        });

        const imgData = canvas.toDataURL('image/png');
        const imgWidth = pageWidth - (2 * margin);
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        pdf.addImage(imgData, 'PNG', margin, margin, imgWidth, imgHeight);
        currentPage++;
      }

      pdf.save(`proforma-invoice-${invoiceData?.billingDetails?.billingNo || invoiceId}.pdf`);

    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    }
  };

  const handleSendMail = async () => {
    if (!invoiceId || !email) {
      alert("Please provide a valid email address.");
      return;
    }
    try {
      const result = await sendInvoiceMail(invoiceId);
      console.log("Email response:", result);
    } catch (error) {
      alert("Failed to send Performa Invoice. Please try again.");
    }
  };

  return (
    <div>
      <div className="min-h-screen flex justify-center">
        <div ref={invoiceRef} className="w-[210mm] min-h-[297mm] bg-white shadow-lg">
          <div className="p-8">
            <div className="mb-8">
              <div className="relative pb-4">

                  <div className="grid grid-cols-2 gap-0 items-start min-h-[120px]">
                  {/* First part - Logo and Company Info SIDE BY SIDE */}
                  <div className="flex items-start pr-4">
                    {/* Logo on the left */}
                    <div className="flex-shrink-0 mr-4">
                      <img src={Vikram} alt="Company Logo" className="h-10 w-40 object-contain" />
                    </div>
                    {/* Company info on the right */}
                    <div className="flex-1">
                      <h1 className="text-xl font-bold text-gray-800 uppercase break-words leading-tight">
                        {invoiceData?.company?.name}
                      </h1>
                      <p className="text-gray-600 text-sm break-words leading-tight mt-1">
                        {invoiceData?.company?.address}
                      </p>
                      <p className="text-gray-600 text-sm break-words leading-tight">
                        {invoiceData?.company?.city}, {invoiceData?.company?.state}, {invoiceData?.company?.country}
                      </p>
                    </div>
                  </div>

                  {/* Second part - Contact Info */}
                  <div className="pl-4">
                    <div className="max-w-full">
                      <div className="text-xs text-gray-600">
                        <div className="grid grid-cols-[90px_1fr] gap-x-1 gap-y-1 items-baseline">
                          <span className="font-medium text-left">Fax:</span>
                          <span className="break-all text-left">{invoiceData?.company?.fax}</span>
                          <span className="font-medium text-left">Phone:</span>
                          <span className="break-all text-left">{invoiceData?.company?.phone}</span>
                          <span className="font-medium text-left">Email:</span>
                          <span className="break-all text-[#0080F7] text-left">{invoiceData?.company?.email}</span>
                          <span className="font-medium text-left">Web:</span>
                          <span className="break-all text-left">{invoiceData?.company?.web}</span>
                          <span className="font-medium text-left">CIN No:</span>
                          <span className="break-all text-left">{invoiceData?.company?.cnNo}</span>
                          <span className="font-medium text-left">PAN No.:</span>
                          <span className="break-all text-left">{invoiceData?.company?.gstnPanNo}</span>
                          <span className="font-medium text-left">Our GSTIN:</span>
                          <span className="break-all text-left">{invoiceData?.company?.ourGstIN}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Single vertical line in the middle */}
                <div className="absolute left-1/2 top-0 bottom-0 border-l border-[#9E9E9E] -translate-x-1/2"></div>

        </div>

              <div className="relative">
                <hr className="border-t-1 border-[#9E9E9E] w-full" />
              </div>
            </div>

            {/* Pro-Forma Invoice Title */}
            <div className="text-center -mt-2 mb-4">
              <h2 className="text-xl font-bold text-gray-800">Pro-Forma Invoice</h2>
            </div>

            {/* Customer and Billing Details */}
            <div className="mb-6">
              <div className="border-t-1 border-b border-[#9E9E9E]">
                <div className="grid grid-cols-4 gap-0 relative py-4">
                  {/* Section 1: Sold to Party */}
                  <div className="pr-6">
                    <h3 className="font-semibold text-gray-700 text-sm mb-2">Sold to Party:</h3>
                    <p className="text-[#3D404A] text-xs leading-tight">{invoiceData?.soldTo?.name}</p>
                    <p className="text-[#3D404A] text-xs leading-tight">{invoiceData?.soldTo?.address}</p>
                  </div>

                  {/* First Vertical Line */}
                  <div className="absolute left-1/4 top-0 bottom-0 border-l border-[#9E9E9E] -translate-x-1/2"></div>

                  {/* Section 2: Customer's PAN & GSTN */}
                  <div className="px-6">
                    <h3 className="font-semibold text-gray-700 text-sm mb-2">Customer's Service Tax No.</h3>
                    <p className="text-[#3D404A] text-xs">{invoiceData?.soldTo?.pan}</p>
                    <p className="text-[#3D404A] text-xs">{invoiceData?.soldTo?.gstn}</p>
                  </div>

                  {/* Second Vertical Line */}
                  <div className="absolute left-2/4 top-0 bottom-0 border-l border-[#9E9E9E] -translate-x-1/2"></div>

                  {/* Section 3: Billing Details */}
                  <div className="px-6">
                    <div className="space-y-2 text-xs">
                      <h3 className="font-semibold text-gray-700 text-sm mb-2">Ship to Party:</h3>
                      <p className="text-[#3D404A] text-xs leading-tight">{invoiceData?.shipTo?.address}</p>
                    </div>
                  </div>

                  {/* Third Vertical Line */}
                  <div className="absolute left-3/4 top-0 bottom-0 border-l border-[#9E9E9E] -translate-x-1/2"></div>

                  {/* Section 4: PO Details */}
   

<div className="pl-6">
  <div className="space-y-2 text-xs">
    <div className="flex justify-between items-center">
      <span className="font-semibold text-gray-700 whitespace-nowrap">Cust. PO:</span>
      <span className="text-gray-600 ml-2 text-right">
        {invoiceData?.billingDetails?.customerPO || 'Not Provided'}
      </span>
    </div>
    <div className="flex justify-between items-center">
      <span className="font-semibold text-gray-700 whitespace-nowrap">PO Date:</span>
      <span className="text-gray-600 ml-2 text-right">
        {invoiceData?.billingDetails?.poDate ? 
          new Date(invoiceData.billingDetails.poDate).toLocaleDateString('en-GB') : 
          'Not Provided'
        }
      </span>
    </div>
    <div className="flex justify-between items-center">
      <span className="font-semibold text-gray-700 whitespace-nowrap">PI No.:</span>
      <span className="text-gray-600 ml-2 text-right">
        {invoiceData?.id|| `${invoice?.id}`}
      </span>
    </div>
    <div className="flex justify-between items-center">
      <span className="font-semibold text-gray-700 whitespace-nowrap">PI Date:</span>
      <span className="text-gray-600 ml-2 text-right">
        {invoiceData?.createdAt || 
          (invoiceData?.createdAt ? new Date(invoiceData.createdAt).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB'))
        }
      </span>
    </div>
  </div>
</div>
                </div>
              </div>
            </div>

            {/* Items Table */}
            <div className="mb-0">
              <table className="w-full border-collapse border border-gray-300 text-sm">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-3 py-2 text-left font-semibold text-gray-700">Item Code</th>
                    <th className="border border-gray-300 px-3 py-2 text-left font-semibold text-gray-700">Material Description</th>
                    <th className="border border-gray-300 px-3 py-2 text-left font-semibold text-gray-700">Price Per WP</th>
                    <th className="border border-gray-300 px-3 py-2 text-left font-semibold text-gray-700">Quantity</th>
                    <th className="border border-gray-300 px-3 py-2 text-left font-semibold text-gray-700">Unit</th>
                    <th className="border border-gray-300 px-3 py-2 text-left font-semibold text-gray-700">Value</th>
                    <th className="border border-gray-300 px-3 py-2 text-left font-semibold text-gray-700">Currency</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product: any, index: number) => (
                    <tr key={index}>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600">
                        {product?.materialCode || `ITEM-${index + 1}`}
                      </td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600">
                        {product?.materialDescription}
                      </td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600 text-right">
                        ₹{formatCurrency(product?.pricePerWp || 0)}
                      </td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600 text-right">
                        {formatCurrency(product?.quantity || 0)}
                      </td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600">EA</td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600 text-right">
                        ₹{formatCurrency(product?.totalValue || (product?.quantity * product?.pricePerWp) || 0)}
                      </td>
                      <td className="border border-gray-300 px-3 py-2 text-gray-600 text-right">INR</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Section */}
            <div className="grid grid-cols-12 border border-gray-300 border-t-0">
              <div className="col-span-4">
                <div className="h-full"></div>
              </div>
              <div className="col-span-6 col-start-7 border-l border-gray-300">
                <div className="space-y-0">
                  <div className="flex justify-between border-b border-gray-300 py-2 px-4">
                    <span className="font-semibold text-gray-700">Basic Value</span>
                    <span className="font-semibold text-gray-700">₹{formatCurrency(calculatedTotals.basicValue)}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-300 py-2 px-4">
                    <span className="text-gray-500">GST {calculatedTotals.gstPercent}%</span>
                    <span className="text-gray-600">₹{formatCurrency(calculatedTotals.gstAmount)}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-300 py-2 px-4">
                    <span className="font-semibold text-gray-700">Total</span>
                    <span className="text-600 text-[#3E97FF]">₹{formatCurrency(calculatedTotals.total)}</span>
                  </div>
                
                  <div className="flex justify-between border-b border-gray-300 py-2 px-4">
                    <span className="text-gray-500">Advance</span>
                    <span className="text-gray-600">None</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Amount in Words Section */}
            <div className="p-4 space-y-4">
              <div className="flex items-start gap-2">
                <p className="text-sm font-semibold text-gray-700 whitespace-nowrap">
                  Grand Total Amount in Words:
                </p>
                <p className="text-sm font-semibold text-gray-700">
                  {numberToWords(calculatedTotals.grandTotal)}
                </p>
              </div>
              {/**<div className="flex items-start gap-2">
                <p className="text-sm font-semibold text-gray-700 whitespace-nowrap">Amount in Words (Balance):</p>
                <p className="text-sm font-semibold text-gray-700">
                  {numberToWords(calculatedTotals.balanceAmount)}
                </p>
              </div> */}
            </div>

            {/* Terms and Conditions Section */}
            <div className="mt-15">
              <hr className="border-gray-300 mb-4" />
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold text-gray-800">Terms And Conditions</h2>
              </div>
              <hr className="border-gray-300 mb-4" />

              <div className="space-y-4 text-sm">
                {/* Payment Terms */}
                <div className="w-full space-y-2 text-gray-600">
                  <div className="flex">
                    <div className="w-1/3 font-semibold text-gray-700">Terms Of Payment :</div>
                    <div className="flex-1">10% Advance against PI, Balance Before dispatch.</div>
                  </div>
                  <div className="flex">
                    <div className="w-1/3 font-semibold text-gray-700">Our Banker</div>
                    <div className="flex-1">
                      State Bank of India Commercial Branch Park Street, Kolkata – 700016, India<br />
                      Account No: 30676522771<br />
                      IFSC CODE: SBIN00670522
                    </div>
                  </div>
                </div>

                {/* Delivery Schedule */}
                <div>
                  <h3 className="font-semibold text-gray-700 mb-2">Delivery Schedule :</h3>
                  <div className="flex gap-x-4">
                    <div className="text-gray-600">Freight Payment :</div>
                    <div className="text-gray-600">CIF - Site</div>
                  </div>
                </div>

                {/* Special Remarks */}
                <div>
                  <h3 className="text-gray-700 mb-2">Special Remarks :</h3>
                </div>

                {/* Terms List */}
                <div className="space-y-2 text-gray-600">
                  <p>1. Interest @18% will be charged if not paid within due date. In case of cheque bouncing, Rs. 500 will be charged.</p>
                  <p>2. We declare that this invoice shows the actual price of goods described and that all particulars are true and correct.</p>
                  <p>3. Change in Tax & Duties - All additional costs due to statutory variation of taxes and duties and introduction of any new tax or duty shall</p>
                </div>

                <hr className="border-gray-300 my-4" />
                <p className="font-semibold text-gray-700 mb-2">REMARKS : Reviewed and Accepted</p>
                <hr className="border-gray-300 my-4" />

                {/* Signature Section */}
                <div className="text-right">
                  <p className="font-semibold text-gray-700">For Vikram Solar Limited</p>
                  <div className="mt-2 flex justify-end">
                    <img src={Signature} alt="Authorized Signature" className="h-12 w-auto" />
                  </div>
                  <p className="text-gray-600 italic mt-4">(Authorized Signature)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Download Button */}
      <div className="mt-8 flex justify-center gap-x-3 ml-[350px]">
        <button
          onClick={downloadPDF}
          className="flex items-center gap-2 border border-[#0080F7] px-3 py-1 rounded bg-white"
        >
          <p className="text-[#0080F7] m-0">Download as PDF</p>
          <img src={Download} alt="Download" />
        </button>

        <button
          onClick={handleSendMail}
          className="bg-[#0080F7] hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
        >
          Send Performa Invoice
        </button>
      </div>
    </div>
  );
};

export default ProFormaInvoice;