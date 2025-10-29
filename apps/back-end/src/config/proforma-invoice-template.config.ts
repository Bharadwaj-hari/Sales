export const ProformaInvoiceTemplate = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Proforma Invoice</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 20px;
            color: #333;
            background: white;
        }
        .invoice-container {
            width: 210mm;
            min-height: 297mm;
            margin: 0 auto;
            background: white;
            padding: 20px;
            box-sizing: border-box;
        }
        .header-section {
            margin-bottom: 20px;
        }
        .header-grid {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 0;
            align-items: start;
            min-height: 120px;
            position: relative;
            padding-bottom: 20px;
        }
        .header-column {
            padding: 0 15px;
        }
        .vertical-line {
            position: absolute;
            top: 0;
            bottom: 0;
            border-left: 1px solid #9E9E9E;
        }
        .vertical-line-1 { left: 33.33%; transform: translateX(-50%); }
        .vertical-line-2 { left: 66.66%; transform: translateX(-50%); }
        .company-logo {
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100%;
        }
        .company-logo img {
            height: 40px;
            width: 160px;
            object-fit: contain;
        }
        .company-info {
            text-align: center;
        }
        .company-name {
            font-size: 18px;
            font-weight: bold;
            color: #1f2937;
            text-transform: uppercase;
            margin-bottom: 5px;
        }
        .company-address {
            font-size: 12px;
            color: #6b7280;
            line-height: 1.3;
        }
        .contact-info {
            text-align: right;
        }
        .contact-grid {
            display: grid;
            grid-template-columns: 90px 1fr;
            gap: 5px;
            font-size: 11px;
            color: #6b7280;
        }
        .contact-label {
            font-weight: 500;
            text-align: left;
        }
        .contact-value {
            text-align: left;
            word-break: break-all;
        }
        .invoice-title {
            text-align: center;
            margin: 20px 0;
        }
        .invoice-title h2 {
            font-size: 18px;
            font-weight: bold;
            color: #1f2937;
            margin: 0;
        }
        .details-section {
            border-top: 1px solid #9E9E9E;
            border-bottom: 1px solid #9E9E9E;
            margin-bottom: 20px;
        }
        .details-grid {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr 1fr;
            gap: 0;
            position: relative;
            padding: 15px 0;
        }
        .detail-column {
            padding: 0 15px;
        }
        .section-title {
            font-weight: 600;
            color: #374151;
            font-size: 12px;
            margin-bottom: 8px;
        }
        .detail-text {
            font-size: 11px;
            color: #3D404A;
            line-height: 1.4;
        }
        .billing-details {
            font-size: 11px;
        }
        .billing-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 3px;
        }
        .billing-label {
            font-weight: 600;
            color: #374151;
            white-space: nowrap;
        }
        .billing-value {
            color: #6b7280;
            text-align: right;
            margin-left: 10px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11px;
            margin-bottom: 0;
        }
        th, td {
            border: 1px solid #d1d5db;
            padding: 8px;
            text-align: left;
        }
        th {
            background-color: #f3f4f6;
            font-weight: 600;
            color: #374151;
        }
        .text-right {
            text-align: right;
        }
        .totals-section {
            display: grid;
            grid-template-columns: 1fr 1fr;
            border: 1px solid #d1d5db;
            border-top: none;
        }
        .totals-grid {
            display: flex;
            flex-direction: column;
        }
        .total-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 16px;
            border-bottom: 1px solid #d1d5db;
        }
        .total-row:last-child {
            border-bottom: 2px solid #9ca3af;
        }
        .total-label {
            font-weight: 600;
            color: #374151;
        }
        .total-value {
            color: #374151;
        }
        .amount-words {
            padding: 16px;
            font-size: 12px;
        }
        .words-row {
            display: flex;
            align-items: flex-start;
            gap: 8px;
            margin-bottom: 8px;
        }
        .words-label {
            font-weight: 600;
            color: #374151;
            white-space: nowrap;
        }
        .words-value {
            font-weight: 600;
            color: #374151;
        }
        .terms-section {
            margin-top: 40px;
        }
        .terms-title {
            text-align: center;
            margin: 20px 0;
        }
        .terms-title h2 {
            font-size: 18px;
            font-weight: bold;
            color: #1f2937;
            margin: 0;
        }
        .terms-content {
            font-size: 11px;
            color: #6b7280;
        }
        .terms-row {
            display: flex;
            margin-bottom: 8px;
        }
        .terms-label {
            width: 33%;
            font-weight: 600;
            color: #374151;
        }
        .terms-value {
            flex: 1;
        }
        .signature-section {
            text-align: right;
            margin-top: 40px;
        }
        .signature-company {
            font-weight: 600;
            color: #374151;
            margin-bottom: 10px;
        }
        .signature-image {
            height: 48px;
            width: auto;
            margin-bottom: 5px;
        }
        .signature-text {
            color: #6b7280;
            font-style: italic;
            margin-top: 20px;
        }
        hr {
            border: none;
            border-top: 1px solid #d1d5db;
            margin: 10px 0;
        }
    </style>
</head>
<body>
    <div class="invoice-container">
        <!-- Header Section -->
        <div class="header-section">
            <div class="header-grid">
                <div class="header-column">
                    <div class="company-logo">
                        <!-- Company Logo -->
                        <img src="{{images.logo}}" alt="Company Logo">
                    </div>
                </div>
                <div class="header-column">
                    <div class="company-info">
                        <div class="company-name">{{company.name}}</div>
                        <div class="company-address">{{company.address}}</div>
                        <div class="company-address">{{company.city}}, {{company.state}}, {{company.country}}</div>
                    </div>
                </div>
                <div class="header-column">
                    <div class="contact-info">
                        <div class="contact-grid">
                            <span class="contact-label">Fax:</span>
                            <span class="contact-value">{{company.fax}}</span>
                            <span class="contact-label">Phone:</span>
                            <span class="contact-value">{{company.phone}}</span>
                            <span class="contact-label">Email:</span>
                            <span class="contact-value">{{company.email}}</span>
                            <span class="contact-label">Web:</span>
                            <span class="contact-value">{{company.web}}</span>
                            <span class="contact-label">CN No:</span>
                            <span class="contact-value">{{company.cnNo}}</span>
                            <span class="contact-label">GSTN PAN:</span>
                            <span class="contact-value">{{company.gstnPanNo}}</span>
                        </div>
                    </div>
                </div>
                <div class="vertical-line vertical-line-1"></div>
                <div class="vertical-line vertical-line-2"></div>
            </div>
            <hr>
        </div>

        <!-- Invoice Title -->
        <div class="invoice-title">
            <h2>Pro-Forma Invoice</h2>
        </div>

        <!-- Customer and Billing Details -->
        <div class="details-section">
            <div class="details-grid">
                <div class="detail-column">
                    <div class="section-title">Sold to Party:</div>
                    <div class="detail-text">{{soldTo.name}}</div>
                    <div class="detail-text">{{soldTo.address}}</div>
                </div>
                <div class="detail-column">
                    <div class="section-title">Customer's PAN</div>
                    <div class="detail-text">{{soldTo.pan}}</div>
                    <div class="detail-text">{{soldTo.gstn}}</div>
                </div>
                <div class="detail-column">
                    <div class="section-title">Ship to Party:</div>
                    <div class="detail-text">{{shipTo.address}}</div>
                </div>
                <div class="detail-column">
                    <div class="billing-details">
                        <div class="billing-row">
                            <span class="billing-label">Billing No:</span>
                            <span class="billing-value">{{billingDetails.billingNo}}</span>
                        </div>
                        <div class="billing-row">
                            <span class="billing-label">Billing Date:</span>
                            <span class="billing-value">{{billingDetails.billingDate}}</span>
                        </div>
                        <div class="billing-row">
                            <span class="billing-label">Doc. Curr:</span>
                            <span class="billing-value">{{billingDetails.docCurrency}}</span>
                        </div>
                        <div class="billing-row">
                            <span class="billing-label">Cust. PO:</span>
                            <span class="billing-value">{{billingDetails.customerPO}}</span>
                        </div>
                        <div class="billing-row">
                            <span class="billing-label">PO Date:</span>
                            <span class="billing-value">{{billingDetails.poDate}}</span>
                        </div>
                        <div class="billing-row">
                            <span class="billing-label">PO Amended Date:</span>
                            <span class="billing-value">{{billingDetails.poAmendedDate}}</span>
                        </div>
                    </div>
                </div>
                <div class="vertical-line vertical-line-1"></div>
                <div class="vertical-line vertical-line-2"></div>
                <div class="vertical-line vertical-line-3" style="left: 75%; transform: translateX(-50%);"></div>
            </div>
        </div>

        <!-- Items Table -->
        <table>
            <thead>
                <tr>
                    <th>Item Code</th>
                    <th>Material Description</th>
                    <th>HSN Code</th>
                    <th>Price Per Module</th>
                    <th>Quantity</th>
                    <th>Unit</th>
                    <th>Value</th>
                </tr>
            </thead>
            <tbody>
                {{#each items}}
                <tr>
                    <td>{{this.itemCode}}</td>
                    <td>{{this.materialDescription}}</td>
                    <td>{{this.hsnCode}}</td>
                    <td class="text-right">₹{{formatCurrency this.pricePerModule}}</td>
                    <td class="text-right">{{formatCurrency this.quantity}}</td>
                    <td>{{this.unit}}</td>
                    <td class="text-right">₹{{formatCurrency this.value}}</td>
                </tr>
                {{/each}}
            </tbody>
        </table>

        <!-- Totals Section -->
        <div class="totals-section">
            <div></div>
            <div class="totals-grid">
                <div class="total-row">
                    <span class="total-label">Basic Value</span>
                    <span class="total-value">₹{{formatCurrency totals.basicValue}}</span>
                </div>
                <div class="total-row">
                    <span class="total-label">GST {{totals.gstPercent}}%</span>
                    <span class="total-value">₹{{formatCurrency totals.gstAmount}}</span>
                </div>
                <div class="total-row">
                    <span class="total-label">Total</span>
                    <span class="total-value">₹{{formatCurrency totals.total}}</span>
                </div>
                <div class="total-row">
                    <span class="total-label">Round Off</span>
                    <span class="total-value">{{formatCurrency totals.roundOff}}</span>
                </div>
                <div class="total-row">
                    <span class="total-label">Grand Total</span>
                    <span class="total-value">₹{{formatCurrency totals.grandTotal}}</span>
                </div>
                <div class="total-row">
                    <span class="total-label">Advance to be Adjusted</span>
                    <span class="total-value">₹{{formatCurrency totals.advanceAdjusted}}</span>
                </div>
                <div class="total-row">
                    <span class="total-label">Balance + GST Amount</span>
                    <span class="total-value">₹{{formatCurrency totals.balanceAmount}}</span>
                </div>
            </div>
        </div>

        <!-- Amount in Words -->
        <div class="amount-words">
            <div class="words-row">
                <span class="words-label">Grand Total Amount in Words:</span>
                <span class="words-value">{{numberToWords totals.grandTotal}}</span>
            </div>
            <div class="words-row">
                <span class="words-label">Amount in Words (Balance):</span>
                <span class="words-value">{{numberToWords totals.balanceAmount}}</span>
            </div>
        </div>

        <!-- Terms and Conditions -->
        <div class="terms-section">
            <hr>
            <div class="terms-title">
                <h2>Terms And Conditions</h2>
            </div>
            <hr>

            <div class="terms-content">
                <!-- Payment Terms -->
                <div class="terms-row">
                    <div class="terms-label">Terms Of Payment :</div>
                    <div class="terms-value">10% Advance against PI, Balance Before dispatch.</div>
                </div>
                <div class="terms-row">
                    <div class="terms-label">Our Banker</div>
                    <div class="terms-value">
                        State Bank of India Commercial Branch Park Street, Kolkata – 700016, India<br>
                        Account No: 30676522771<br>
                        IFSC CODE: SBIN00670522
                    </div>
                </div>

                <!-- Delivery Schedule -->
                <div style="margin: 15px 0;">
                    <div class="section-title">Delivery Schedule :</div>
                    <div style="display: flex; gap: 15px;">
                        <div>Freight Payment :</div>
                        <div>CIF - Site</div>
                    </div>
                </div>

                <!-- Special Remarks -->
                <div style="margin: 15px 0;">
                    <div class="section-title">Special Remarks :</div>
                </div>

                <!-- Terms List -->
                <div style="line-height: 1.5;">
                    <p>1. Interest @18% will be charged if not paid within due date. In case of cheque bouncing, Rs. 500 will be charged.</p>
                    <p>2. We declare that this invoice shows the actual price of goods described and that all particulars are true and correct.</p>
                    <p>3. Change in Tax & Duties - All additional costs due to statutory variation of taxes and duties and introduction of any new tax or duty shall</p>
                </div>

                <hr>
                <div class="section-title">REMARKS : Reviewed and Accepted</div>
                <hr>

                <!-- Signature Section -->
                <div class="signature-section">
                    <div class="signature-company">For Vikram Solar Limited</div>
                    <div>
                        <img src="{{images.signature}}" alt="Signature" class="signature-image">
                    </div>
                    <div class="signature-text">(Authorized Signature)</div>
                </div>
            </div>
        </div>
    </div>
</body>
</html>
`;