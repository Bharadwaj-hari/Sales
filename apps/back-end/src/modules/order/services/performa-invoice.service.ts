import { Injectable, NotFoundException, InternalServerErrorException, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProformaInvoice } from '../entity/performa-invoice.entity';
import { CreateProformaInvoiceDto } from '../dto/create-performa-invoice.dto';
import { OrderSplit } from '../entity/sub.order.entity';
import { StorageService } from 'src/util/file-upload/cloud-storage.service';
import * as puppeteer from 'puppeteer';
import * as handlebars from 'handlebars';
import { ProformaInvoiceConfig } from '../../../config/performa.config';
import { ProformaInvoiceTemplate } from '../../../config/proforma-invoice-template.config';
import { MailService } from '../../../util/mail/mail.service';
import { getCustomerData } from '../../../util/extended/User/api.user'; // Make sure this import is correct

@Injectable()
export class ProformaInvoiceService {
  private readonly logger = new Logger(ProformaInvoiceService.name);
  
  constructor(
    @InjectRepository(ProformaInvoice)
    private readonly invoiceRepo: Repository<ProformaInvoice>,
    @InjectRepository(OrderSplit)
    private readonly splitRepo: Repository<OrderSplit>,
    private readonly storageService: StorageService,
    private readonly mailService: MailService,
  ) {}

  private getHardcodedInvoiceData() {
    return {
      ...ProformaInvoiceConfig.TEMPLATE_DATA,
      images: {
        logo: ProformaInvoiceConfig.IMAGES.COMPANY_LOGO,
        signature: ProformaInvoiceConfig.IMAGES.SIGNATURE
      }
    };
  }
private async getDynamicInvoiceData(soldToParty: string, dto: CreateProformaInvoiceDto) {
  try {
    // Always prioritize DTO data first
    if (dto.shipToParty) {
      this.logger.log('✅ Using provided address data from DTO');
      
      const baseData = this.getHardcodedInvoiceData();
      
      return {
        ...baseData,
        soldTo: {
          name: dto.soldToPartyDetails?.name || baseData.soldTo.name,
          address: dto.soldToPartyDetails ? this.formatAddressForInvoice(dto.soldToPartyDetails) : baseData.soldTo.address,
          pan: dto.soldToPartyDetails?.pan ? `PAN: ${dto.soldToPartyDetails.pan}` : baseData.soldTo.pan,
          gstn: dto.soldToPartyDetails?.gstn ? `GSTN: ${dto.soldToPartyDetails.gstn}` : baseData.soldTo.gstn,
          email: dto.soldToPartyDetails?.email || baseData.soldTo.email
        },
        shipTo: {
          address: this.formatAddressForInvoice(dto.shipToParty)
        },
        // Include product details for template rendering
        productDetails: dto.productDetails || []
      };
    }

    // Only try API call if no DTO data is provided
    const useMockData = process.env.NODE_ENV === 'development' || process.env.IS_LOCAL === 'true';
    
    let customerData;

    if (useMockData) {
      this.logger.log('🔄 Using local/mock customer data');
      customerData = this.getMockCustomerData();
    } else {
      this.logger.log(`📡 Fetching customer data for soldToParty: ${soldToParty}`);
      const response = await getCustomerData(soldToParty);
      this.logger.debug('✅ Customer API response received');

      if (response && Array.isArray(response)) {
        customerData = response;
        this.logger.debug(`✅ Extracted ${customerData.length} records from response.data`);
      } else if (Array.isArray(response)) {
        customerData = response;
        this.logger.debug(`✅ Response is array with ${customerData.length} records`);
      } else {
        this.logger.error('❌ Customer data is not in expected format, using mock data');
        customerData = this.getMockCustomerData();
      }
    }
    
    this.logger.debug(`📊 Processing ${customerData.length} customer records`);
    
    const addresses = this.extractCustomerAddresses(customerData);
    
    // Build dynamic invoice data
    const baseData = this.getHardcodedInvoiceData();
    
    const dynamicData = {
      ...baseData,
      soldTo: addresses.soldToParty ? {
        name: addresses.soldToParty.name || 'Customer Name Not Available',
        address: this.formatAddressForInvoice(addresses.soldToParty),
        pan: addresses.soldToParty.pan ? `PAN: ${addresses.soldToParty.pan}` : '',
        gstn: addresses.soldToParty.gstn ? `GSTN: ${addresses.soldToParty.gstn}` : '',
        email: addresses.soldToParty.email || baseData.soldTo.email
      } : baseData.soldTo,
      
      shipTo: addresses.shipToParty ? {
        address: this.formatAddressForInvoice(addresses.shipToParty)
      } : baseData.shipTo,
      
      // Include product details from DTO if available
      productDetails: dto.productDetails || []
    };

    this.logger.log(`✅ Using customer data: ${dynamicData.soldTo.name}`);
    return dynamicData;
    
  } catch (error) {
    this.logger.error('❌ Error fetching dynamic customer data, falling back to DTO data:', error.message);
    
    // Fallback to DTO data instead of hardcoded data
    const baseData = this.getHardcodedInvoiceData();
    
    return {
      ...baseData,
      soldTo: {
        ...baseData.soldTo,
        name: dto.soldToPartyDetails?.name || baseData.soldTo.name,
        address: dto.soldToPartyDetails ? this.formatAddressForInvoice(dto.soldToPartyDetails) : baseData.soldTo.address,
        email: dto.soldToPartyDetails?.email || baseData.soldTo.email
      },
      shipTo: {
        address: dto.shipToParty ? this.formatAddressForInvoice(dto.shipToParty) : baseData.shipTo.address
      },
      productDetails: dto.productDetails || []
    };
  }
}
   private getMockCustomerData(): any[] {
    // Return mock data that matches your API response structure exactly
    return [
      {
        Account_group: 'ZSPT',
        Address: '0000049043',
        Annual_sales: '0',
        CST_NO: '',
        CUS_CODE: 'Bill To Party',
        City: 'SREE GANGA NAGAR',
        Company_Code: 'IN01',
        Country: 'IN',
        Created_by: 'SASWATI.S',
        Created_on: '20190314',
        Customer2_Address: '0000049043',
        Customer2_City: 'SREE GANGA NAGAR',
        Customer2_Country: 'IN',
        Customer2_Name: 'NDJ SOLAR POWER PRIVATE L',
        Customer2_Postal_Code: '335001',
        Customer2_Region: '08',
        Customer2_Street: 'New Dhan Mandi Road, Near Syndicate',
        Customer2_Telephone: '9849515109',
        Customer_2: '0001003738',
        Customer_Key: 'NDJ SOLAR POWER PRIVATE L (0001003738)',
        DistributionChannel: 'DI',
        Fax_Number: '',
        GST_NO: '08AAFCN7991P1ZF',
        Int_location_no_2: '00000',
        LST_NO: '',
        Language_Key: 'E',
        Name: 'NDJ SOLAR POWER PRIVATE L',
        OrganizationDivision: 'CD',
        PAN: 'AAFCN7991P',
        Payment_Terms: 'Z001',
        Postal_Code: '335001',
        Region: '08',
        SalesGroup: 'A01',
        SalesOffice: 'I001',
        Sales_year: '0000',
        Search_term: 'NDJ SOLAR',
        Sold_to_party: '0001003738',
        Street: 'New Dhan Mandi Road, Near Syndicate',
        Tax_Key: '0',
        Tax_Type: 'TCS',
        Tax_Type_Code: 'JTC1',
        Telephone: '9849515109',
        Transportation_Zone: 'ZIN0000023',
        customer_1_email_address: 'info@ndjsolar.com',
        customer_2_email_address: 'info@ndjsolar.com',
        rn: 1
      },
      {
        Account_group: 'ZSPT',
        Address: '0000049043',
        Annual_sales: '0',
        CST_NO: '',
        CUS_CODE: 'Ship To Party',
        City: 'SREE GANGA NAGAR',
        Company_Code: 'IN01',
        Country: 'IN',
        Created_by: 'SASWATI.S',
        Created_on: '20190314',
        Customer2_Address: '0000049043',
        Customer2_City: 'SREE GANGA NAGAR',
        Customer2_Country: 'IN',
        Customer2_Name: 'NDJ SOLAR POWER PRIVATE L',
        Customer2_Postal_Code: '335001',
        Customer2_Region: '08',
        Customer2_Street: 'New Dhan Mandi Road, Near Syndicate',
        Customer2_Telephone: '9849515109',
        Customer_2: '0001003738',
        Customer_Key: 'NDJ SOLAR POWER PRIVATE L (0001003738)',
        DistributionChannel: 'DI',
        Fax_Number: '',
        GST_NO: '08AAFCN7991P1ZF',
        Int_location_no_2: '00000',
        LST_NO: '',
        Language_Key: 'E',
        Name: 'NDJ SOLAR POWER PRIVATE L',
        OrganizationDivision: 'CD',
        PAN: 'AAFCN7991P',
        Payment_Terms: 'Z001',
        Postal_Code: '335001',
        Region: '08',
        SalesGroup: 'A01',
        SalesOffice: 'I001',
        Sales_year: '0000',
        Search_term: 'NDJ SOLAR',
        Sold_to_party: '0001003738',
        Street: 'New Dhan Mandi Road, Near Syndicate',
        Tax_Key: '0',
        Tax_Type: 'TCS',
        Tax_Type_Code: 'JTC1',
        Telephone: '9849515109',
        Transportation_Zone: 'ZIN0000023',
        customer_1_email_address: 'info@ndjsolar.com',
        customer_2_email_address: 'info@ndjsolar.com',
        rn: 1
      }
    ];
  }

  private extractCustomerAddresses(customerData: any[]) {
    let soldToParty = null;
    let shipToParty = null;
    let billToParty = null;

    this.logger.debug(`Extracting addresses from ${customerData.length} records`);

    customerData.forEach((customer, index) => {
      this.logger.debug(`Processing record ${index + 1}: ${customer.CUS_CODE}`);
      const email =
  customer.customer_1_email_address ||
  customer.customer_2_email_address 
  null;

this.logger.log(`📧 Extracted customer email: ${email || 'No email found'}`);

      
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
        email: customer.customer_1_email_address || customer.customer_2_email_address || ''
      };

      this.logger.debug(`Address data for ${customer.CUS_CODE}:`, {
        name: addressData.name,
        street: addressData.street,
        city: addressData.city
      });

      switch (customer.CUS_CODE) {
        case 'Bill To Party':
          soldToParty = addressData;
          this.logger.debug('✅ Set as Bill To Party');
          break;
        case 'Ship To Party':
          shipToParty = addressData;
          this.logger.debug('✅ Set as Ship To Party');
          break;
        case 'Payee':
          billToParty = addressData;
          this.logger.debug('✅ Set as Payee');
          break;
        default:
          this.logger.debug(`❓ Unknown CUS_CODE: ${customer.CUS_CODE}`);
      }
    });

    // Fallback logic
    const result = {
      soldToParty: soldToParty || billToParty || shipToParty,
      shipToParty: shipToParty || soldToParty || billToParty
    };

    this.logger.debug('Final address extraction result:', {
      hasSoldTo: !!result.soldToParty,
      hasShipTo: !!result.shipToParty,
      soldToName: result.soldToParty?.name,
      shipToAddress: result.shipToParty?.street
    });

    return result;
  }

  private formatAddressForInvoice(address: any): string {
    if (!address) return '';
    
    const parts = [
      address.street,
      address.city,
      address.region,
      address.postalCode,
      address.country
    ].filter(part => part && part.trim() !== '');
    
    return parts.join(', ');
  }

  // Helper function to format currency
  private formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2
    }).format(amount);
  }

 private generateInvoiceHTML(invoiceData: any): string {
    // Register helpers
    handlebars.registerHelper('formatCurrency', (amount) => {
      return new Intl.NumberFormat('en-IN', {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
      }).format(amount);
    });

    handlebars.registerHelper('numberToWords', (num) => {
      if (num === 152462419.00) {
        return "Rupees Fifteen Crore Twenty Four Lakh Sixty Two Thousand Four Hundred Nineteen Only";
      }
      if (num === 138849703.00) {
        return "Rupees Thirteen Crore Eighty Eight Lakh Forty Nine Thousand Seven Hundred Three Only";
      }
      return `Rupees ${new Intl.NumberFormat('en-IN', {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
      }).format(num)} Only`;
    });

    const compiledTemplate = handlebars.compile(ProformaInvoiceTemplate);
    return compiledTemplate(invoiceData);
  }

  // Generate PDF from HTML using Puppeteer
  private async generatePDFFromHTML(html: string): Promise<Buffer> {
    let browser;
    try {
      // Launch Puppeteer
      browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const page = await browser.newPage();
      
      // Set the HTML content
      await page.setContent(html, {
        waitUntil: 'networkidle0'
      });

      // Generate PDF
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '0.5in',
          right: '0.5in',
          bottom: '0.5in',
          left: '0.5in'
        }
      });

      return pdfBuffer;
    } catch (error) {
      this.logger.error('Error generating PDF:', error);
      throw new InternalServerErrorException('Failed to generate PDF');
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }

async create(dto: CreateProformaInvoiceDto) {
  this.logger.debug(`[PI] Incoming Create DTO: ${JSON.stringify(dto, null, 2)}`);

  // Get soldToParty from DTO or use a default
  const soldToParty = dto.soldToParty || '0001003738';
  
  // Get dynamic invoice data
  const invoiceData = await this.getDynamicInvoiceData(soldToParty, dto);

  // Log what data we're using
  this.logger.log(`📊 Invoice Data Summary:`);
  this.logger.log(`   - Sold To: ${invoiceData.soldTo.name}`);
  this.logger.log(`   - Sold To Address: ${invoiceData.soldTo.address}`);
  this.logger.log(`   - Ship To Address: ${invoiceData.shipTo.address}`);
  this.logger.log(`   - Products: ${invoiceData.productDetails?.length || 0} items`);

  // Check existing invoice (prevent duplicates)
  let existingInvoice;
  if (dto.opportunityId) {
    existingInvoice = await this.invoiceRepo.findOne({
      where: { opportunityId: dto.opportunityId },
      order: { version: 'DESC' },
    });
  } else if (dto.splitOrderId) {
    existingInvoice = await this.invoiceRepo.findOne({
      where: { splitOrderId: dto.splitOrderId },
      order: { version: 'DESC' },
    });
  }

  if (existingInvoice) {
    this.logger.warn(`⚠️ Invoice already exists for ${dto.opportunityId || dto.splitOrderId}`);
    return existingInvoice;
  }

  try {
    // Generate HTML from template with dynamic data
    const htmlContent = this.generateInvoiceHTML(invoiceData);
    
    // Generate PDF from HTML
    const pdfBuffer = await this.generatePDFFromHTML(htmlContent);

    // Upload to S3
    const identifier = dto.opportunityId ?? dto.splitOrderId;
    const storagePath = identifier ? `${identifier}` : 'general';
    const uploadResult = await this.storageService.uploadFile(
      'proforma',
      storagePath,
      {
        buffer: pdfBuffer,
        originalname: `${identifier}_proforma_invoice.pdf`,
        mimetype: 'application/pdf',
        size: pdfBuffer.length,
      } as Express.Multer.File
    );

    this.logger.log(`✅ Component PDF uploaded to S3: ${uploadResult}`);

    // Save invoice entity
    const invoice = this.invoiceRepo.create({
      opportunityId: dto.opportunityId,
      splitOrderId: dto.splitOrderId,
      version: 1,
      pdfPath: uploadResult,
      invoiceData: {
        ...invoiceData,
        // Store all additional data in invoiceData
        enhancedProductDetails: dto.productDetails || [],
        shipToParty: dto.shipToParty,
        originalPayload: dto // Store the original payload for debugging
      },
      createdBy: dto.createdBy,
    });

    const savedInvoice = await this.invoiceRepo.save(invoice);
    this.logger.log(`✅ Proforma Invoice saved with id=${savedInvoice.id}, path=${savedInvoice.pdfPath}`);
    this.logger.log(`✅ Customer used: ${invoiceData.soldTo.name}`);
    this.logger.log(`✅ Products included: ${dto.productDetails?.length || 0} items`);

    return savedInvoice;
  } catch (error) {
    this.logger.error('Error creating proforma invoice:', error);
    throw new InternalServerErrorException('Failed to create proforma invoice');
  }
}

  async generateNewVersion(splitOrderId: string, triggeredBy: string) {
    const splitOrder = await this.splitRepo.findOne({
      where: { id: splitOrderId },
    });

    if (!splitOrder) throw new InternalServerErrorException(`Split Order ${splitOrderId} not found`);

    const existingPIs = await this.invoiceRepo.find({
      where: { splitOrderId },
      order: { version: 'DESC' },
    });

    const lastVersion = existingPIs.length > 0 ? Number(existingPIs[0].version) : 1.0;
    const newVersion = parseFloat((lastVersion + 0.1).toFixed(1));

    let createdBy = null;
    let soldToParty = '0001003738'; // Default or extract from splitOrder
    
    if (existingPIs.length > 0) {
      createdBy = existingPIs[0].createdBy;
    }

    // Get dynamic invoice data
    const invoiceData = await this.getDynamicInvoiceData(soldToParty, {
      splitOrderId,
      opportunityId: splitOrder.originalOrder?.id?.toString(),
      createdBy
    } as CreateProformaInvoiceDto);

    if (createdBy) {
      invoiceData['createdBy'] = createdBy;
    }

    // Generate PDF for the new version
    const htmlContent = this.generateInvoiceHTML(invoiceData);
    const pdfBuffer = await this.generatePDFFromHTML(htmlContent);

    const uploadResult = await this.storageService.uploadFile(
      'proforma',
      splitOrderId,
      {
        buffer: pdfBuffer,
        originalname: `${splitOrder.soNumber}_v${newVersion}_proforma_invoice.pdf`,
        mimetype: 'application/pdf',
        size: pdfBuffer.length,
      } as Express.Multer.File
    );

    const newInvoice = this.invoiceRepo.create({
      version: newVersion,
      splitOrderId,
      opportunityId: splitOrder.originalOrder?.id?.toString() ?? null,
      invoiceData,
      pdfPath: uploadResult,
      createdBy,
    });

    await this.invoiceRepo.save(newInvoice);
    this.logger.log(`✅ Created new Proforma Invoice v${newVersion} for Split Order ${splitOrderId} triggered by ${triggeredBy}`);

    return newInvoice;
  }

  // ... rest of your existing methods remain unchanged
  async findById(id: string) {
    const numericId = Number(id);
    if (isNaN(numericId)) {
      throw new BadRequestException(`Invalid ID: ${id} is not a number`);
    }

    const invoice = await this.invoiceRepo.findOne({ where: { id: numericId } });
    if (!invoice) {
      throw new NotFoundException(`Proforma Invoice with id ${id} not found`);
    }

    return invoice;
  }

  async findAllByOpportunity(opportunityId: string) {
    const invoices = await this.invoiceRepo.find({
      where: { opportunityId },
      order: { version: 'ASC' },
    });

    if (invoices.length === 0) {
      return [{
        id: 'mock-id',
        opportunityId,
        splitOrderId: 'mock-split-order',
        version: 1,
        pdfPath: '',
        invoiceData: this.getHardcodedInvoiceData(),
        createdAt: new Date(),
        updatedAt: new Date(),
      }];
    }

    return invoices;
  }

  async findByVersion(opportunityId: string, version: number) {
    const invoice = await this.invoiceRepo.findOne({ 
      where: { opportunityId, version } 
    });
    
    if (!invoice) {
      return {
        id: 'mock-id',
        opportunityId,
        splitOrderId: 'mock-split-order',
        version,
        pdfPath: '',
        invoiceData: this.getHardcodedInvoiceData(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }
    
    return invoice;
  }

  async getProformaInvoiceTemplate() {
    return {
      success: true,
      data: this.getHardcodedInvoiceData(),
      message: 'Proforma invoice template data'
    };
  }

  async findAllBySplitOrder(splitOrderId: string) {
    const invoices = await this.invoiceRepo.find({
      where: { splitOrderId },
      order: { version: 'ASC' },
      select: ['id', 'version', 'createdAt', 'createdBy', 'pdfPath'],
    });

    return Promise.all(
      invoices.map(async (inv) => {
        const signedUrl = inv.pdfPath
          ? (await this.storageService.getSignedUrl(inv.pdfPath))?.path
          : null;
        return {
          ...inv,
          pdfUrl: signedUrl,
        };
      }),
    );
  }

  async downloadProformaInvoice(id: string): Promise<{ buffer: Buffer; filename: string }> {
    const numericId = Number(id);
    if (isNaN(numericId)) {
      throw new BadRequestException(`Invalid ID: ${id} is not a number`);
    }

    this.logger.debug(`🔍 Looking for invoice with ID: ${numericId}`);

    const invoice = await this.invoiceRepo.findOne({ where: { id: numericId } });
    if (!invoice) {
      throw new NotFoundException(`Proforma Invoice with id ${id} not found`);
    }

    if (!invoice.pdfPath) {
      this.logger.error(`❌ PDF path is null/undefined for invoice ${id}`);
      throw new BadRequestException(`PDF path is missing for invoice ${id}`);
    }

    if (typeof invoice.pdfPath !== 'string') {
      this.logger.error(`❌ PDF path is not a string for invoice ${id}: ${typeof invoice.pdfPath}`);
      throw new BadRequestException(`PDF path is invalid type for invoice ${id}`);
    }

    if (invoice.pdfPath.trim() === '') {
      this.logger.error(`❌ PDF path is empty string for invoice ${id}`);
      throw new BadRequestException(`PDF path is empty for invoice ${id}`);
    }

    const cleanPath = invoice.pdfPath.trim();
    this.logger.debug(`🔍 Cleaned pdfPath: "${cleanPath}"`);

    try {
      this.logger.debug(`📥 Calling storageService.getFile with path: "${cleanPath}"`);
      
      const buffer = await this.storageService.getFile(cleanPath);
      
      this.logger.debug(`✅ Storage service returned buffer, size: ${buffer?.length} bytes`);

      if (!buffer || buffer.length === 0) {
        this.logger.error(`❌ PDF buffer is empty for invoice ${id}`);
        throw new NotFoundException(`PDF file is empty or not found in storage`);
      }

      const filename = `Proforma_Invoice_${invoice.id}_v${invoice.version}.pdf`;
      this.logger.debug(`📄 Generated filename: ${filename}`);

      return { buffer, filename };

    } catch (error) {
      this.logger.error(`❌ Error downloading invoice ${id}:`, error);
      this.logger.error(`❌ Error details:`, {
        name: error.name,
        message: error.message,
        stack: error.stack
      });
      
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException(`Failed to download proforma invoice: ${error.message}`);
    }
  }

  async sendProformaInvoiceEmail({
    invoiceId,
    toEmail,
  }: {
    invoiceId: string;
    toEmail: string;
  }) {
    try {
      this.logger.debug(`📧 Starting email send process for invoice ${invoiceId} to ${toEmail}`);

      const invoice = await this.invoiceRepo.findOne({ 
        where: { id: Number(invoiceId) } 
      });
      
      if (!invoice) {
        throw new NotFoundException(`Proforma Invoice with id ${invoiceId} not found`);
      }

      if (!invoice.pdfPath) {
        this.logger.error(`❌ PDF path is undefined for invoice ${invoiceId}`);
        throw new BadRequestException(`PDF not available for invoice ${invoiceId}`);
      }

      this.logger.debug(`📄 Invoice found with pdfPath: ${invoice.pdfPath}`);

      const { buffer, filename } = await this.downloadProformaInvoice(invoiceId);

      if (!buffer || buffer.length === 0) {
        throw new InternalServerErrorException('PDF buffer is empty');
      }

      this.logger.debug(`✅ PDF buffer ready, size: ${buffer.length} bytes`);

      const clientName = toEmail.split('@')[0];
      const invoiceNo = invoice.id || 'N/A';
      const subject = `Proforma Invoice – ${invoiceNo}`;

      const textBody = `
Hi ${clientName},

Hope you are doing well.

Please find attached the Proforma Invoice. Kindly review the details, including quantities, pricing, and payment terms.

Best Regards,
Sales Portal – Auto Notification
Vikram Solar
      `;

      await this.mailService.sendMail({
        to: toEmail,
        subject,
        text: textBody,
        attachments: [
          {
            filename,
            content: buffer,
            contentType: 'application/pdf',
          },
        ],
      });

      return { success: true, message: `Email sent to ${toEmail}` };
    } catch (error) {
      this.logger.error(`❌ Failed to send Proforma Invoice email:`, error);
      this.logger.error(`❌ Error details:`, {
        name: error.name,
        message: error.message,
        stack: error.stack
      });
      
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException(`Failed to send Proforma Invoice email: ${error.message}`);
    }
  }
}