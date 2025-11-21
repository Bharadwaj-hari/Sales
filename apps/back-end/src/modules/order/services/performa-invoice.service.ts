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
import { getCustomerData } from '../../../util/extended/User/api.user';

interface CustomerAddress {
  name: string;
  street: string;
  city: string;
  postalCode: string;
  region: string;
  country: string;
  telephone: string;
  pan?: string;
  gstn?: string;
  email: string;
}

interface InvoiceItem {
  materialCode: string;
  materialDescription: string;
  wattPeak: string;
  quantity: number;
  pricePerWp: number;
  totalValue?: number;
  salesOrderItem: string;
  reason: string;
  isNew?: boolean;
  CRDD: string;
  source: string;
  [key: string]: any;
}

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
  const { items, billingDetails, ...templateDataWithoutItems } = ProformaInvoiceConfig.TEMPLATE_DATA;
  return {
    ...templateDataWithoutItems,
    billingDetails: {
      // Remove hardcoded values and keep only structure
      billingNo: "",
      billingDate: "",
      docCurrency: "INR",
      customerPO: "", // EMPTY - will be populated from frontend
      poDate: "", // EMPTY - will be populated from frontend
      poAmendedDate: ""
    },
    images: {
      logo: ProformaInvoiceConfig.IMAGES.COMPANY_LOGO,
      signature: ProformaInvoiceConfig.IMAGES.SIGNATURE,
    },
  };
}

private async getDynamicInvoiceData(soldToParty: string, dto: CreateProformaInvoiceDto) {
  try {
    const useMockData = process.env.NODE_ENV === 'development' || process.env.IS_LOCAL === 'true';
    let customerData;

    if (useMockData) {
      this.logger.log('Using mock customer data');
      customerData = this.getMockCustomerData();
    } else {
      this.logger.log(`Fetching customer data for soldToParty: ${soldToParty}`);
      const response = await getCustomerData(soldToParty);
      
      if (response && Array.isArray(response)) {
        customerData = response;
      } else if (Array.isArray(response)) {
        customerData = response;
      } else {
        this.logger.error('Customer data format invalid, using mock data');
        customerData = this.getMockCustomerData();
      }
    }

    const addresses = this.extractCustomerAddresses(customerData);
    const baseData = this.getHardcodedInvoiceData();

    // CRITICAL: Ensure productDetails preserve totalValue
    const items = (dto.productDetails || []).map(item => {
      this.logger.debug(`🔍 Processing item in getDynamicInvoiceData: ${item.materialCode}`, {
        totalValue: item.totalValue,
        quantity: item.quantity,
        pricePerWp: item.pricePerWp,
        wattPeak: item.wattPeak
      });
      return {
        ...item,
        // Ensure totalValue is preserved
        totalValue: item.totalValue
      };
    });

    const dynamicData = {
      ...baseData,
      soldTo: this.buildSoldToData(addresses.soldToParty, baseData.soldTo),
      shipTo: this.buildShipToData(dto.shipToParty, addresses.shipToParty, baseData.shipTo),
      items: items, // Use the processed items that preserve totalValue
    };

    const billingDetails = this.buildBillingDetails(baseData.billingDetails, dto);

    this.logger.log(`Using customer: ${dynamicData.soldTo.name}, Items: ${dynamicData.items.length}`);

    if (dto.invoiceData) {
      return this.mergeInvoiceData(dynamicData, dto, billingDetails);
    }

    return { ...dynamicData, billingDetails };
  } catch (error) {
    this.logger.error('Error fetching customer data, using fallback:', error.message);
    return this.getFallbackInvoiceData(dto);
  }
}

  private buildSoldToData(address: CustomerAddress, baseSoldTo: any) {
    if (!address) return baseSoldTo;

    return {
      name: address.name || baseSoldTo.name,
      address: this.formatAddressForInvoice(address),
      pan: address.pan ? `PAN: ${address.pan}` : baseSoldTo.pan,
      gstn: address.gstn ? `GSTN: ${address.gstn}` : baseSoldTo.gstn,
      email: address.email || baseSoldTo.email,
    };
  }

  private buildShipToData(shipToParty: any, addressShipTo: CustomerAddress, baseShipTo: any) {
    if (shipToParty) {
      return { address: this.formatAddressForInvoice(shipToParty) };
    }
    if (addressShipTo) {
      return { address: this.formatAddressForInvoice(addressShipTo) };
    }
    return baseShipTo;
  }

  private buildBillingDetails(baseBilling: any, dto: CreateProformaInvoiceDto) {
    return {
      ...baseBilling,
      ...(dto.customerPO && { customerPO: dto.customerPO }),
      ...(dto.poDate && { poDate: dto.poDate }),
    };
  }

 private mergeInvoiceData(dynamicData: any, dto: CreateProformaInvoiceDto, billingDetails: any) {
  // Process items to preserve totalValue from both sources
  let mergedItems = dynamicData.items;
  
  if (dto.invoiceData?.items) {
    mergedItems = dto.invoiceData.items.map(item => ({
      ...item,
      totalValue: item.totalValue // Preserve totalValue from invoiceData
    }));
  } else if (dto.productDetails) {
    mergedItems = dto.productDetails.map(item => ({
      ...item,
      totalValue: item.totalValue // Preserve totalValue from productDetails
    }));
  }

  return {
    ...dynamicData,
    ...dto.invoiceData,
    items: mergedItems, // Use the processed items
    billingDetails: {
      ...billingDetails,
      ...dto.invoiceData?.billingDetails,
    },
    images: dynamicData.images,
  };
}

  private getFallbackInvoiceData(dto: CreateProformaInvoiceDto) {
    const baseData = this.getHardcodedInvoiceData();
    const billingDetails = this.buildBillingDetails(baseData.billingDetails, dto);

    const fallbackData = {
      ...baseData,
      soldTo: baseData.soldTo,
      shipTo: dto.shipToParty ? { address: this.formatAddressForInvoice(dto.shipToParty) } : baseData.shipTo,
      items: dto.productDetails || [],
      billingDetails,
    };

    if (dto.invoiceData) {
      return {
        ...fallbackData,
        ...dto.invoiceData,
        items: dto.invoiceData.items || dto.productDetails || fallbackData.items,
        billingDetails: {
          ...billingDetails,
          ...dto.invoiceData.billingDetails,
        },
        images: fallbackData.images,
      };
    }

    return fallbackData;
  }

  private getMockCustomerData(): any[] {
    return [
      {
        Account_group: 'ZSPT',
        Address: '0000049043',
        CUS_CODE: 'Bill To Party',
        City: 'SREE GANGA NAGAR',
        Country: 'IN',
        Customer2_Name: 'NDJ SOLAR POWER PRIVATE L',
        Customer2_Street: 'New Dhan Mandi Road, Near Syndicate',
        Customer2_Telephone: '9849515109',
        Name: 'NDJ SOLAR POWER PRIVATE L',
        PAN: 'AAFCN7991P',
        Postal_Code: '335001',
        Region: '08',
        Street: 'New Dhan Mandi Road, Near Syndicate',
        GST_NO: '08AAFCN7991P1ZF',
        Telephone: '9849515109',
        customer_1_email_address: 'info@ndjsolar.com',
        customer_2_email_address: 'info@ndjsolar.com',
      },
      {
        Account_group: 'ZSPT',
        Address: '0000049043',
        CUS_CODE: 'Ship To Party',
        City: 'SREE GANGA NAGAR',
        Country: 'IN',
        Customer2_Name: 'NDJ SOLAR POWER PRIVATE L',
        Customer2_Street: 'New Dhan Mandi Road, Near Syndicate',
        Customer2_Telephone: '9849515109',
        Name: 'NDJ SOLAR POWER PRIVATE L',
        PAN: 'AAFCN7991P',
        Postal_Code: '335001',
        Region: '08',
        Street: 'New Dhan Mandi Road, Near Syndicate',
        GST_NO: '08AAFCN7991P1ZF',
        Telephone: '9849515109',
        customer_1_email_address: 'info@ndjsolar.com',
        customer_2_email_address: 'info@ndjsolar.com',
      },
    ];
  }

  private extractCustomerAddresses(customerData: any[]): { soldToParty: CustomerAddress; shipToParty: CustomerAddress } {
    let soldToParty: CustomerAddress = null;
    let shipToParty: CustomerAddress = null;
    let billToParty: CustomerAddress = null;

    customerData.forEach((customer) => {
      const addressData: CustomerAddress = {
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

  private formatAddressForInvoice(address: any): string {
    if (!address) return '';
    const parts = [address.street, address.city, address.region, address.postalCode, address.country]
      .filter(part => part && part.trim() !== '');
    return parts.join(', ');
  }

  private generateInvoiceHTML(invoiceData: any, invoiceId?: number, createdAt?: Date): string {
  handlebars.registerHelper('formatCurrency', (amount) => {
    if (typeof amount !== 'number') {
      amount = parseFloat(amount) || 0;
    }
    return new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    }).format(amount);
  });

  handlebars.registerHelper('numberToWords', (num) => {
    if (typeof num !== 'number') {
      num = parseFloat(num) || 0;
    }
    const numberToWords = require('number-to-words');
    return `Rupees ${numberToWords.toWords(num).replace(/,/g, ' ')} Only`;
  });

  // Add debug logging before transformation
  this.logger.debug('📊 Data before transformation:', {
    itemsCount: invoiceData.items?.length,
    items: invoiceData.items?.map(item => ({
      materialCode: item.materialCode,
      totalValue: item.totalValue,
      quantity: item.quantity,
      pricePerWp: item.pricePerWp
    }))
  });

  const templateData = this.transformDataForTemplate(invoiceData, invoiceId, createdAt);
  
  // Add debug logging after transformation
  this.logger.debug('📊 Data after transformation:', {
    itemsCount: templateData.items?.length,
    items: templateData.items?.map(item => ({
      materialCode: item.materialCode,
      value: item.value,
      totalValue: item.totalValue
    })),
    totals: templateData.totals
  });

  const compiledTemplate = handlebars.compile(ProformaInvoiceTemplate);
  return compiledTemplate(templateData);
}

  private transformDataForTemplate(invoiceData: any, invoiceId?: number, createdAt?: Date): any {
  this.logger.log(`Transforming data for template, items: ${invoiceData.items?.length || 0}`);

  const templateData = {
    ...invoiceData,
    items: invoiceData.items || invoiceData.productDetails || [],
    totals: invoiceData.totals || {},
  };

  if (templateData.items && templateData.items.length > 0) {
    templateData.items = templateData.items.map((item: InvoiceItem, index: number) => {
      // PRESERVE THE ORIGINAL totalValue BEFORE TRANSFORMATION
      const originalTotalValue = item.totalValue;
      
      const value = this.calculateItemValue(item);
      console.log('item',item);
      const transformedItem = {
        itemCode: item.materialCode,
        materialDescription: item.materialDescription,
        hsnCode: item.hsnCode || '85414300',
        pricePerModule: item.pricePerModule || item.pricePerUnit || item.pricePerWp || 0,
        quantity: item.quantity || 0,
        unit: item.unit || 'EA',
        value: value,
        wattPeak: item.wattPeak || '',
        // CRITICAL: Preserve the totalValue for the calculateItemValue method
        totalValue: originalTotalValue,
        // Include all original properties to avoid data loss
        ...item
      };

      this.logger.debug(`Transformed item ${index + 1}:`, {
        materialCode: transformedItem.materialCode,
        materialDescription: transformedItem.materialDescription,
        quantity: transformedItem.quantity,
        pricePerWp: transformedItem.pricePerModule,
        wattPeak: transformedItem.wattPeak,
        totalValue: originalTotalValue, // Log the original totalValue from payload
        calculatedValue: value,
        usingTotalValueFromPayload: originalTotalValue !== undefined && originalTotalValue !== null
      });

      return transformedItem;
    });

    this.logger.log(`Successfully transformed ${templateData.items.length} items`);
  } else {
    this.logger.warn('No items provided in invoice data');
    templateData.items = [];
  }

  const totals = this.calculateTotals(templateData.items);
  templateData.totals = totals;

  if (invoiceId || createdAt) {
    templateData.billingDetails = {
      ...templateData.billingDetails,
      billingNo: invoiceId ? `${invoiceId}` : templateData.billingDetails?.billingNo,
      billingDate: new Date(createdAt || Date.now()).toLocaleDateString('en-GB'),
    };
  }

  this.logger.log(`Data transformation complete - Items: ${templateData.items.length}, Total: ${totals.total}`);
  
  // Final debug to verify values
  this.logger.debug('Final items with values:', templateData.items.map((item: any) => ({
    materialCode: item.materialCode,
    quantity: item.quantity,
    pricePerWp: item.pricePerModule,
    wattPeak: item.wattPeak,
    value: item.value,
    originalTotalValue: item.totalValue,
    calculationMethod: item.totalValue !== undefined ? 'FROM_PAYLOAD' : 'CALCULATED'
  })));

   this.debugTemplateData(templateData);
  
  return templateData;
}

 private calculateItemValue(item: InvoiceItem): number {
  // CRITICAL FIX: Always prioritize totalValue from payload if provided
  if (item.totalValue !== undefined && item.totalValue !== null) {
    const totalValue = typeof item.totalValue === 'string' ? parseFloat(item.totalValue) : item.totalValue;
    this.logger.debug(`✅ USING totalValue from payload for ${item.materialCode}: ${totalValue}`);
    return totalValue;
  }

  // Fallback calculation only if totalValue is not provided
  const price = item.pricePerModule || item.pricePerUnit || item.pricePerWp || 0;
  const quantity = item.quantity || 0;
  const wattage = item.wattPeak ? parseFloat(item.wattPeak) : 1;
  const value = quantity * price * wattage;
  console.log('value',value);

  this.logger.debug(`🔢 CALCULATED value for ${item.materialCode}: ${quantity} × ${price} × ${wattage} = ${value}`);

  return isNaN(value) ? 0 : value;
}

  private calculateTotals(items: any[]) {
    const basicValue = items.reduce((sum: number, item: any) => sum + (item.value || 0), 0);
    const gstPercent = 5;
    const gstAmount = +(basicValue * (gstPercent / 100)).toFixed(2);
    const total = basicValue + gstAmount;

    this.logger.debug(`Totals calculation: Basic=${basicValue}, GST=${gstAmount}, Total=${total}`);

    return {
      basicValue,
      gstPercent,
      gstAmount,
      total,
      roundOff: 0,
      grandTotal: total,
      advanceAdjusted: 0,
      balanceAmount: total,
    };
  }

  private async generatePDFFromHTML(html: string): Promise<Buffer> {
    let browser;
    try {
      browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });

      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '0.5in', right: '0.5in', bottom: '0.5in', left: '0.5in' },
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
    this.logger.log(`Creating proforma invoice, items: ${dto.productDetails?.length || 0}`);

    // Debug: Log incoming item details including totalValue
    if (dto.productDetails) {
      dto.productDetails.forEach((item, index) => {
        this.logger.debug(`Incoming item ${index + 1}:`, {
          materialCode: item.materialCode,
          materialDescription: item.materialDescription,
          quantity: item.quantity,
          pricePerWp: item.pricePerWp,
          wattPeak: item.wattPeak,
          totalValue: item.totalValue // Log the totalValue from payload
        });

         if (item.totalValue) {
        const calculated = (item.quantity || 0) * (item.pricePerWp || 0) * (item.wattPeak ? parseFloat(item.wattPeak) : 1);
        this.logger.debug(`   💡 Payload totalValue: ${item.totalValue} vs Calculated: ${calculated}`);
      }
  
      });
    }

    const soldToParty = dto.soldToParty || '0001003738';
    const invoiceData = await this.getDynamicInvoiceData(soldToParty, dto);

    

    const existingInvoice = await this.findExistingInvoice(dto);
    if (existingInvoice) {
      this.logger.warn(`Invoice already exists for ${dto.opportunityId || dto.splitOrderId}`);
      return existingInvoice;
    }

    try {
      const invoice = this.invoiceRepo.create({
        ...dto,
        version: 1,
        pdfPath: 'temporary',
        invoiceData,
        createdBy: dto.createdBy,
      });

      const savedInvoice = await this.invoiceRepo.save(invoice);
      this.logger.log(`Proforma Invoice saved with id=${savedInvoice.id}`);

      const htmlContent = this.generateInvoiceHTML(invoiceData, savedInvoice.id, savedInvoice.createdAt);
      const pdfBuffer = await this.generatePDFFromHTML(htmlContent);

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
        } as Express.Multer.File,
      );

      savedInvoice.pdfPath = uploadResult;
      await this.invoiceRepo.save(savedInvoice);

      // Final verification log with values
      this.logger.log(`Proforma Invoice created - ID: ${savedInvoice.id}, Items: ${invoiceData.items.length}`);
      this.logger.debug('Final item values:', invoiceData.items.map((item: any) => 
        `${item.materialCode}: ${item.value} (totalValue from payload: ${item.totalValue})`
      ));

      return savedInvoice;
    } catch (error) {
      this.logger.error('Error creating proforma invoice:', error);
      throw new InternalServerErrorException('Failed to create proforma invoice');
    }
  }

  private async findExistingInvoice(dto: CreateProformaInvoiceDto) {
    if (dto.opportunityId) {
      return await this.invoiceRepo.findOne({
        where: { opportunityId: dto.opportunityId },
        order: { version: 'DESC' },
      });
    } else if (dto.splitOrderId) {
      return await this.invoiceRepo.findOne({
        where: { splitOrderId: dto.splitOrderId },
        order: { version: 'DESC' },
      });
    }
    return null;
  }

  async generateNewVersion(splitOrderId: string, triggeredBy: string) {
    this.logger.log(`Generating new version for splitOrder: ${splitOrderId}`);
    
    const splitOrder = await this.splitRepo.findOne({ where: { id: splitOrderId } });
    if (!splitOrder) throw new InternalServerErrorException(`Split Order ${splitOrderId} not found`);

    const existingPIs = await this.invoiceRepo.find({
      where: { splitOrderId },
      order: { version: 'DESC' },
    });

    const lastVersion = existingPIs.length > 0 ? Number(existingPIs[0].version) : 1.0;
    const newVersion = parseFloat((lastVersion + 0.1).toFixed(1));

    let invoiceData;
    if (existingPIs.length > 0) {
      invoiceData = existingPIs[0].invoiceData;
      this.logger.log(`Using existing invoice data from version ${existingPIs[0].version}`);
    } else {
      invoiceData = await this.getDynamicInvoiceData('0001003738', {
        splitOrderId,
        opportunityId: splitOrder.originalOrder?.id?.toString(),
        createdBy: existingPIs[0]?.createdBy,
      } as CreateProformaInvoiceDto);
      this.logger.log('Generated new invoice data');
    }

    return await this.createAndSaveVersion(invoiceData, splitOrderId, splitOrder, newVersion, existingPIs[0]?.createdBy);
  }

  async generateNewVersionWithData(splitOrderId: string, triggeredBy: string, createDto?: CreateProformaInvoiceDto) {
    this.logger.log(`Generating new version with custom data for: ${splitOrderId}`);

    const splitOrder = await this.splitRepo.findOne({ where: { id: splitOrderId } });
    if (!splitOrder) throw new InternalServerErrorException(`Split Order ${splitOrderId} not found`);

    const existingPIs = await this.invoiceRepo.find({
      where: { splitOrderId },
      order: { version: 'DESC' },
    });

    const lastVersion = existingPIs.length > 0 ? Number(existingPIs[0].version) : 1.0;
    const newVersion = parseFloat((lastVersion + 0.1).toFixed(1));

    let invoiceData;

    // CRITICAL FIX: Process createDto data properly for new versions
    if (createDto) {
      this.logger.log('Processing custom data for new version');
      
      // Use the provided DTO data directly
      const soldToParty = createDto.soldToParty || '0001003738';
      invoiceData = await this.getDynamicInvoiceData(soldToParty, createDto);
      
      this.logger.debug(`Custom data processed - Items: ${invoiceData.items?.length}, Has totalValue: ${invoiceData.items?.some(item => item.totalValue !== undefined)}`);
      
      // Log the incoming product details from createDto
      if (createDto.productDetails) {
        createDto.productDetails.forEach((item, index) => {
          this.logger.debug(`Custom data item ${index + 1}:`, {
            materialCode: item.materialCode,
            totalValue: item.totalValue,
            quantity: item.quantity,
            pricePerWp: item.pricePerWp
          });
        });
      }
    } else if (existingPIs.length > 0) {
      invoiceData = existingPIs[0].invoiceData;
      this.logger.log(`Using invoice data from latest version ${existingPIs[0].version}`);
    } else {
      invoiceData = await this.getDynamicInvoiceData('0001003738', {
        splitOrderId,
        opportunityId: splitOrder.originalOrder?.id?.toString(),
        createdBy: existingPIs[0]?.createdBy,
      } as CreateProformaInvoiceDto);
      this.logger.log('Generated new invoice data');
    }

    this.logger.log(`Final invoice data for version ${newVersion} - Products: ${invoiceData.items?.length || 0}`);

    return await this.createAndSaveVersion(
      invoiceData, 
      splitOrderId, 
      splitOrder, 
      newVersion, 
      createDto?.createdBy || existingPIs[0]?.createdBy
    );
  }

  private async createAndSaveVersion(invoiceData: any, splitOrderId: string, splitOrder: OrderSplit, version: number, createdBy: string) {
    // Log the invoice data before saving to verify totalValue is present
    this.logger.debug(`Creating version ${version} with data:`, {
      itemsCount: invoiceData.items?.length,
      itemsWithTotalValue: invoiceData.items?.filter(item => item.totalValue !== undefined).length,
      sampleItem: invoiceData.items?.[0] ? {
        materialCode: invoiceData.items[0].materialCode,
        totalValue: invoiceData.items[0].totalValue,
        value: invoiceData.items[0].value
      } : 'No items'
    });

    const newInvoice = this.invoiceRepo.create({
      version,
      splitOrderId,
      opportunityId: splitOrder.originalOrder?.id?.toString() ?? null,
      invoiceData,
      pdfPath: 'temporary',
      createdBy,
    });

    const savedInvoice = await this.invoiceRepo.save(newInvoice);
    const htmlContent = this.generateInvoiceHTML(invoiceData, savedInvoice.id, savedInvoice.createdAt);
    const pdfBuffer = await this.generatePDFFromHTML(htmlContent);

    const uploadResult = await this.storageService.uploadFile(
      'proforma',
      splitOrderId,
      {
        buffer: pdfBuffer,
        originalname: `${splitOrder.soNumber}_v${version}_proforma_invoice.pdf`,
        mimetype: 'application/pdf',
        size: pdfBuffer.length,
      } as Express.Multer.File,
    );

    savedInvoice.pdfPath = uploadResult;
    await this.invoiceRepo.save(savedInvoice);

    this.logger.log(`New version created - v${version}, Items: ${invoiceData.items?.length || 0}`);
    return savedInvoice;
  }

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
      return [this.createMockInvoice(opportunityId)];
    }

    return invoices;
  }

  async findByVersion(opportunityId: string, version: number) {
    const invoice = await this.invoiceRepo.findOne({
      where: { opportunityId, version },
    });

    if (!invoice) {
      return this.createMockInvoice(opportunityId, version);
    }

    return invoice;
  }

  private createMockInvoice(opportunityId: string, version: number = 1) {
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

  async getProformaInvoiceTemplate() {
    return {
      success: true,
      data: this.getHardcodedInvoiceData(),
      message: 'Proforma invoice template data',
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
        const signedUrl = inv.pdfPath ? (await this.storageService.getSignedUrl(inv.pdfPath))?.path : null;
        return { ...inv, pdfUrl: signedUrl };
      }),
    );
  }

  async downloadProformaInvoice(id: string): Promise<{ buffer: Buffer; filename: string }> {
    const numericId = Number(id);
    if (isNaN(numericId)) {
      throw new BadRequestException(`Invalid ID: ${id} is not a number`);
    }

    const invoice = await this.invoiceRepo.findOne({ where: { id: numericId } });
    if (!invoice) {
      throw new NotFoundException(`Proforma Invoice with id ${id} not found`);
    }

    if (!invoice.pdfPath || typeof invoice.pdfPath !== 'string' || invoice.pdfPath.trim() === '') {
      throw new BadRequestException(`PDF path is invalid for invoice ${id}`);
    }

    const cleanPath = invoice.pdfPath.trim();
    const buffer = await this.storageService.getFile(cleanPath);

    if (!buffer || buffer.length === 0) {
      throw new NotFoundException(`PDF file not found in storage`);
    }

    const filename = `Proforma_Invoice_${invoice.id}_v${invoice.version}.pdf`;
    return { buffer, filename };
  }

  async sendProformaInvoiceEmail({ invoiceId, toEmail }: { invoiceId: string; toEmail?: string }) {
    try {
      const invoice = await this.invoiceRepo.findOne({ where: { id: Number(invoiceId) } });
      if (!invoice) throw new NotFoundException(`Proforma Invoice with id ${invoiceId} not found`);

      let recipientEmail = toEmail || invoice.invoiceData?.soldTo?.email;
      if (!recipientEmail) {
        throw new BadRequestException('No email address provided');
      }

      if (!invoice.pdfPath) {
        throw new BadRequestException(`PDF not available for invoice ${invoiceId}`);
      }

      const { buffer, filename } = await this.downloadProformaInvoice(invoiceId);
      const clientName = recipientEmail.split('@')[0];
      const invoiceNo = invoice.id || 'N/A';

      await this.mailService.sendMail({
        to: recipientEmail,
        subject: `Proforma Invoice – ${invoiceNo}`,
        text: `Hi ${clientName},\nHope you are doing well.\nPlease find attached the Proforma Invoice. Kindly review the details, including quantities, pricing, and payment terms.\nBest Regards,\nSales Portal – Auto Notification\nVikram Solar`,
        attachments: [{ filename, content: buffer, contentType: 'application/pdf' }],
      });

      return { success: true, message: `Email sent to ${recipientEmail}` };
    } catch (error) {
      this.logger.error(`Failed to send Proforma Invoice email:`, error);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException(`Failed to send Proforma Invoice email: ${error.message}`);
    }
  }

  async getLatestBySplitOrder(splitOrderId: string): Promise<ProformaInvoice | null> {
    try {
      const invoice = await this.invoiceRepo.findOne({
        where: { splitOrderId },
        order: { version: 'DESC' },
      });
      return invoice || null;
    } catch (error) {
      this.logger.error(`Error getting latest proforma invoice for ${splitOrderId}:`, error);
      return null;
    }
  }

  private debugTemplateData(templateData: any) {
  this.logger.debug('🔍 FINAL TEMPLATE DATA DEBUG:');
  this.logger.debug(`Total items: ${templateData.items?.length}`);
  
  if (templateData.items) {
    templateData.items.forEach((item: any, index: number) => {
      this.logger.debug(`Item ${index + 1}:`, {
        materialCode: item.materialCode,
        quantity: item.quantity,
        pricePerModule: item.pricePerModule,
        wattPeak: item.wattPeak,
        value: item.value,
        totalValue: item.totalValue,
        hasTotalValue: item.totalValue !== undefined
      });
    });
  }
  
  this.logger.debug('Totals:', templateData.totals);
}
}