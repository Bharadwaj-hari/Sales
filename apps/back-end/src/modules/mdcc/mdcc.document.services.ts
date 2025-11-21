import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrderSplit } from '../order/entity/sub.order.entity';
import { MailService } from '../../util/mail/mail.service';
import { DocumentService } from '../order/services/document.service';
import { getCustomerData } from '../../util/extended/User/api.user';
import * as handlebars from 'handlebars';
import { MDCC_EMAIL_TEMPLATE } from '../../util/mail/templates/mdcc';

interface CustomerInfo {
  email: string;
  name: string;
}

@Injectable()
export class MDCCDocumentService {
  private readonly mdccTemplate: HandlebarsTemplateDelegate;

  constructor(
    @InjectRepository(OrderSplit)
    private readonly orderSplitRepository: Repository<OrderSplit>,
    private readonly documentService : DocumentService,
    private readonly mailService: MailService,
  ) {
    // Compile the imported template
    this.mdccTemplate = handlebars.compile(MDCC_EMAIL_TEMPLATE);
  }

  private async getCustomerInfoFromOrder(orderSplit: OrderSplit): Promise<CustomerInfo> {
    try {
      // FIRST PRIORITY: Try to get from soldTo party (like proforma invoice service)
      const soldToParty = orderSplit.originalOrder?.quote_Id;
      console.log('soldToParty', soldToParty);
      
      if (soldToParty) {
        try {
          const customerData = await getCustomerData(soldToParty);
          if (customerData && Array.isArray(customerData) && customerData.length > 0) {
            const { soldToParty: soldToAddress } = this.extractCustomerAddresses(customerData);
            
            if (soldToAddress?.email && soldToAddress?.name) {
              return {
                email: soldToAddress.email,
                name: soldToAddress.name
              };
            }

            const customerWithInfo = customerData.find(customer => {
              const email = customer.customer_1_email_address || customer.customer_2_email_address;
              const name = customer.Name || customer.Customer2_Name;
              return email && email.includes('@') && name;
            });

            if (customerWithInfo) {
              return {
                email: customerWithInfo.customer_1_email_address || customerWithInfo.customer_2_email_address,
                name: customerWithInfo.Name || customerWithInfo.Customer2_Name
              };
            }
          }
        } catch (sapError) {
          console.warn(`Failed to fetch customer data for soldTo ${soldToParty}:`, sapError.message);
        }
      }

      // SECOND PRIORITY: Check account email and name
      const account = orderSplit.originalOrder?.opportunity?.account;
      if (account) {
        const possibleEmailFields = [
          'email', 'account_email', 'customer_email', 'contact_email',
          'primary_email', 'email_address', 'accountEmail'
        ];

        const possibleNameFields = [
          'name', 'account_name', 'customer_name', 'contact_name',
          'primary_contact', 'accountName', 'customerName'
        ];

        let customerEmail = '';
        let customerName = '';

        for (const field of possibleEmailFields) {
          if (account[field]) {
            customerEmail = account[field];
            break;
          }
        }

        for (const field of possibleNameFields) {
          if (account[field]) {
            customerName = account[field];
            break;
          }
        }

        if (customerEmail && customerName) {
          return { email: customerEmail, name: customerName };
        }
      }

      // THIRD PRIORITY: Try shipTo party as fallback
      const shipToParty = orderSplit.shipTo || orderSplit.originalOrder?.ship_to;
      if (shipToParty && shipToParty !== soldToParty) {
        try {
          const customerData = await getCustomerData(shipToParty);
          if (customerData && Array.isArray(customerData) && customerData.length > 0) {
            const customerWithInfo = customerData.find(customer => {
              const email = customer.customer_1_email_address || customer.customer_2_email_address;
              const name = customer.Name || customer.Customer2_Name;
              return email && email.includes('@') && name;
            });

            if (customerWithInfo) {
              return {
                email: customerWithInfo.customer_1_email_address || customerWithInfo.customer_2_email_address,
                name: customerWithInfo.Name || customerWithInfo.Customer2_Name
              };
            }
          }
        } catch (shipToError) {
          // Continue to final fallback
        }
      }

      // FINAL FALLBACK: Use default values
      return {
        email: 'haribalbharadwaj@gmail.com',
        name: 'Valued Customer'
      };

    } catch (error) {
      console.error('Error in getCustomerInfoFromOrder:', error);
      return {
        email: 'haribalbharadwaj@gmail.com',
        name: 'Valued Customer'
      };
    }
  }

  private extractCustomerAddresses(customerData: any[]): { 
    soldToParty: any; 
    shipToParty: any; 
  } {
    let soldToParty: any = null;
    let shipToParty: any = null;
    let billToParty: any = null;

    customerData.forEach((customer) => {
      const addressData = {
        name: customer.Name || customer.Customer2_Name,
        street: customer.Street || customer.Customer2_Street,
        city: customer.City || customer.Customer2_City,
        postalCode: customer.Postal_Code || customer.Customer2_Postal_Code,
        region: customer.Region || customer.Customer2_Region,
        country: customer.Country || customer.Customer2_Country,
        telephone: customer.Telephone || customer.Customer2_Telephone,
        pan: customer.PAN,
        gstn: customer.GST_NO,
        email: customer.customer_1_email_address || customer.customer_2_email_address || '',
      };

      switch (customer.CUS_CODE) {
        case 'Bill To Party':
          soldToParty = addressData;
          break;
        case 'Ship To Party':
          shipToParty = addressData;
          break;
        case 'Payee':
          billToParty = addressData;
          break;
      }
    });

    return {
      soldToParty: soldToParty || billToParty || shipToParty,
      shipToParty: shipToParty || soldToParty || billToParty,
    };
  }

  async sendOneDriveLinkToCustomer(
    userId: string,
    splitOrderId: string,
    oneDriveLink: string
  ): Promise<{ success: boolean; message: string }> {
    if (!oneDriveLink) {
      throw new Error('OneDrive link is required');
    }

    if (!this.isValidOneDriveLink(oneDriveLink)) {
      throw new Error('Invalid OneDrive link format');
    }

    try {
      const orderSplit = await this.orderSplitRepository.findOne({
        where: { id: splitOrderId },
        relations: ['originalOrder', 'originalOrder.opportunity', 'originalOrder.opportunity.account']
      });

      if (!orderSplit) {
        throw new Error('Order split not found');
      }

      const customerInfo = await this.getCustomerInfoFromOrder(orderSplit);
      
      await this.sendMDCCEmailWithTemplate(customerInfo, oneDriveLink, splitOrderId);

        await this.orderSplitRepository.update(splitOrderId, {
        MDCCRequestSent: true,
        MDCCRequestSentAt: new Date(),
        MDCCRequestedBy: userId
      });

      return { 
        success: true, 
        message: `MDCC email sent successfully to ${customerInfo.name} (${customerInfo.email})` 
      };
    } catch (error) {
      throw new Error(`Failed to send MDCC email: ${error.message}`);
    }
  }

    async uploadMDCCCertificate(
    splitOrderId: string,
    file: Express.Multer.File,
    userId: string
  ): Promise<{ success: boolean; message: string; document?: any }> {
    try {
      const orderSplit = await this.orderSplitRepository.findOne({
        where: { id: splitOrderId }
      });

      if (!orderSplit) {
        throw new Error('Order split not found');
      }

      if (!orderSplit.MDCCRequestSent) {
        throw new Error('MDCC request must be sent before uploading certificate');
      }

      // Use existing document service to upload the certificate
      const uploadDto = {
        orderSplitId: splitOrderId,
        userId: userId
      };

      const { documents } = await this.documentService.uploadFiles([file], uploadDto);

      // You can add specific metadata for MDCC certificates if needed
      // For now, we'll rely on the document type or file name to identify MDCC certificates

      return {
        success: true,
        message: 'MDCC certificate uploaded successfully',
        document: documents[0]
      };
    } catch (error) {
      throw new Error(`Failed to upload MDCC certificate: ${error.message}`);
    }
  }

  async getMDCCCertificates(splitOrderId: string): Promise<any[]> {
    try {
      // Get all documents for this order split
      const allDocuments = await this.documentService.getDocumentsByOrderSplit(splitOrderId);
      
      // Filter for MDCC certificates (you can implement logic based on file name, type, etc.)
      const mdccCertificates = allDocuments.filter(doc => 
        doc.fileName.toLowerCase().includes('mdcc') || 
        doc.fileName.toLowerCase().includes('certificate') ||
        doc.mimeType === 'application/pdf' // Assuming MDCC certificates are PDFs
      );

      return mdccCertificates;
    } catch (error) {
      throw new Error(`Failed to get MDCC certificates: ${error.message}`);
    }
  }



async deleteMDCCCertificate(documentId: string): Promise<{ success: boolean; message: string }> {
  try {
    // Use the document service to delete the certificate
    const result = await this.documentService.deleteDocument(documentId);
    
    return {
      success: true,
      message: 'MDCC certificate deleted successfully'
    };
  } catch (error) {
    console.error('Error deleting MDCC certificate:', error);
    throw new Error(`Failed to delete MDCC certificate: ${error.message}`);
  }
}


  private isValidOneDriveLink(link: string): boolean {
    const oneDrivePatterns = [
      /https:\/\/(.*\.)?sharepoint\.com/,
      /https:\/\/(.*\.)?live\.com/,
      /https:\/\/onedrive\.live\.com/,
      /https:\/\/(.*\.)?sharepoint\.com.*personal/,
    ];
    
    return oneDrivePatterns.some(pattern => pattern.test(link));
  }

  private async sendMDCCEmailWithTemplate(
    customerInfo: CustomerInfo,
    oneDriveLink: string,
    splitOrderId: string
  ): Promise<void> {
    const emailSubject = `Request for MDCC – ${customerInfo.name}`;
    
    // Generate HTML using imported template
    const templateData = {
      customerName: customerInfo.name,
      oneDriveLink: oneDriveLink,
      splitOrderId: splitOrderId
    };

    const htmlContent = this.mdccTemplate(templateData);

    // Plain text version
    const emailText = `
Dear Sir,

Greetings of the day.

Please find attached the following documents for ${customerInfo.name}:

• PDI Data
• Final FTR
• Final Pallet List
• JIR
• Other supporting documents (OneDrive link included)

For your convenience, a summary sheet is also provided below/attached.

OneDrive Link: ${oneDriveLink}

Kindly review the documents and issue the MDCC at the earliest, enabling us to proceed with the dispatch in a timely manner.

Please let us know in case any additional information is required.

Regards,
Sales Portal – Auto Notification
Vikram Solar
    `;

    const mailOptions: any = {
      to: customerInfo.email,
      subject: emailSubject,
      text: emailText,
      html: htmlContent,
    };

    await this.mailService.sendMail(mailOptions);
  }
}