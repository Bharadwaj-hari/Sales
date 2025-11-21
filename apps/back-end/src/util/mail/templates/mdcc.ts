export const MDCC_EMAIL_TEMPLATE = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { 
            font-family: Arial, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            margin: 0;
            padding: 0;
        }
        .container { 
            max-width: 600px; 
            margin: 0 auto; 
            padding: 20px;
            background: #ffffff;
        }
        .header { 
            background: #2563eb; 
            color: white; 
            padding: 20px; 
            text-align: center; 
            border-radius: 5px 5px 0 0;
        }
        .content { 
            padding: 30px; 
            background: #f9fafb;
            border: 1px solid #e5e7eb;
            border-top: none;
        }
        .document-list { 
            background: white; 
            padding: 20px; 
            border: 1px solid #e5e7eb; 
            border-radius: 5px; 
            margin: 20px 0; 
        }
        .document-list ul {
            margin: 0;
            padding-left: 20px;
        }
        .document-list li {
            margin-bottom: 8px;
        }
        .link-box { 
            background: white; 
            padding: 20px; 
            border: 2px dashed #2563eb; 
            border-radius: 5px; 
            margin: 20px 0; 
            word-break: break-all;
            text-align: center;
        }
        .button { 
            display: inline-block; 
            padding: 12px 24px; 
            background: #2563eb; 
            color: white; 
            text-decoration: none; 
            border-radius: 5px;
            font-weight: bold;
        }
        .footer { 
            margin-top: 20px; 
            padding: 20px; 
            background: #e5e7eb; 
            text-align: center; 
            font-size: 14px;
            border-radius: 0 0 5px 5px;
        }
        .customer-name {
            color: #2563eb;
            font-weight: bold;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Request for MDCC</h1>
        </div>
        <div class="content">
            <p><strong>Dear Sir,</strong></p>
            
            <p>Greetings of the day.</p>
            
            <p>Please find attached the following documents for <span class="customer-name">{{customerName}}</span>:</p>
            
            <div class="document-list">
                <ul>
                    <li><strong>PDI Data</strong></li>
                    <li><strong>Final FTR</strong></li>
                    <li><strong>Final Pallet List</strong></li>
                    <li><strong>JIR</strong></li>
                    <li><strong>Other supporting documents</strong> (OneDrive link included)</li>
                </ul>
            </div>
            
            <p>For your convenience, a summary sheet is also provided.</p>
            
            <div class="link-box">
                <p><strong>OneDrive Access Link:</strong></p>
                <div style="margin: 15px 0;">
                    <a href="{{oneDriveLink}}" class="button">Access Documents on OneDrive</a>
                </div>
                <p style="font-size: 12px; margin-top: 10px;">
                    <strong>Direct Link:</strong><br>
                    <a href="{{oneDriveLink}}">{{oneDriveLink}}</a>
                </p>
            </div>
            
            <p>Kindly review the documents and issue the MDCC at the earliest, enabling us to proceed with the dispatch in a timely manner.</p>
            
            <p>Please let us know in case any additional information is required.</p>
            
            <p><strong>Regards,</strong><br>
            Sales Portal – Auto Notification<br>
            Vikram Solar</p>
        </div>
        <div class="footer">
            <p>This is an automated message. Please do not reply to this email.</p>
            <p>Order Reference: <strong>{{splitOrderId}}</strong></p>
        </div>
    </div>
</body>
</html>
`;