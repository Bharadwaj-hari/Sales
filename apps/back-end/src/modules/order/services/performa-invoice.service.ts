import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProformaInvoice } from '../entity/performa-invoice.entity';
import { CreateProformaInvoiceDto } from '../dto/create-performa-invoice.dto';
import * as fs from 'fs';
import * as path from 'path';
import PDFDocument from 'pdfkit';

@Injectable()
export class ProformaInvoiceService {
  constructor(
    @InjectRepository(ProformaInvoice)
    private readonly invoiceRepo: Repository<ProformaInvoice>,
  ) {}

  // Hardcoded invoice data matching the frontend component
  private getHardcodedInvoiceData() {
    return {
      company: {
        name: "VIKRAM SOLAR LIMITED",
        address: "The Chambers, 8th Floor, 1885 Rajdanga Main Road",
        city: "Kolkata - 700107",
        state: "WEST BENGAL",
        country: "India",
        fax: "",
        phone: "6380006942",
        email: "haribalbharadwaj@gmail.com",
        web: "www.vikramsolar.com",
        cnNo: "U18101WB2009PTC106448",
        gstnPanNo: "AABCV158BD"
      },
      soldTo: {
        name: "Everrevo Energy Private Limited",
        address: "SHOP NO 412, RED CORAL OPP TO CADILA CIRCLE, HANI VILLAGE Valodana - 390022, Gujarat",
        pan: "PAN: AAFCE3309J",
        gstn: "GSTN: 24AAFCE3309J1ZU"
      },
      shipTo: {
        address: "Halvad - Enerpac B2, Dipdaya & 451, Supadka, 363330 Dugariya & Supadka, Halvad, Morbi"
      },
      billingDetails: {
        billingNo: "210740132",
        billingDate: "19.08.2025",
        docCurrency: "INR",
        customerPO: "4500001223",
        poDate: "28.03.2025",
        poAmendedDate: "09.07.2025"
      },
      items: [
        {
          itemCode: "1",
          materialDescription: "PV Module - 590WP WP - 590 Price",
          hsnCode: "85414300",
          pricePerModule: 8555.00,
          quantity: 15912.00,
          unit: "Nos",
          value: 136127160.00
        }
      ],
      totals: {
        basicValue: 136127160.00,
        gstPercent: 5,
        gstAmount: 16335259.20,
        total: 3401670000,
        roundOff: -0.20,
        grandTotal: 152462419.00,
        advanceAdjusted: 13612716.00,
        balanceAmount: 138849703.00
      }
    };
  }

async create(dto: CreateProformaInvoiceDto) {
  const hardcodedData = this.getHardcodedInvoiceData();

  // --- CASE 1: MAIN ORDER ---
  if (!dto.splitOrderId) {
    // Check if a Proforma already exists for this opportunity
    const existing = await this.invoiceRepo.findOne({
      where: { opportunityId: dto.opportunityId, splitOrderId: null },
    });

    // If it already exists, just return it (no new version)
    if (existing) {
      return existing;
    }

    // If not, create a new one (version = 1)
    const pdfFileName = `proforma-${dto.opportunityId}-main.pdf`;
    const pdfDir = path.join(process.cwd(), 'uploads', 'invoices');
    if (!fs.existsSync(pdfDir)) fs.mkdirSync(pdfDir, { recursive: true });
    const pdfPath = path.join(pdfDir, pdfFileName);

    const doc = new PDFDocument();
    doc.pipe(fs.createWriteStream(pdfPath));
    doc.fontSize(18).text('Proforma Invoice (Main Order)', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(JSON.stringify(hardcodedData, null, 2));
    doc.end();

    const invoice = this.invoiceRepo.create({
      ...dto,
      version: 1,
      pdfPath,
      invoiceData: hardcodedData,
    });

    return this.invoiceRepo.save(invoice);
  }

  // --- CASE 2: SUB ORDER ---
  // For suborders, versioning applies based on new approvals
  const last = await this.invoiceRepo.findOne({
    where: { opportunityId: dto.opportunityId, splitOrderId: dto.splitOrderId },
    order: { version: 'DESC' },
  });

  // Logic: if new approvals (line item or price) are approved,
  // we create a new version, else reuse last one.
  const isNewApproval = dto.newApproval === true; // you can pass this flag from frontend

  let version = 1;
  if (last) {
    version = isNewApproval ? last.version + 1 : last.version;
  }

  // If no new approval and version exists, return the last one
  if (!isNewApproval && last) {
    return last;
  }

  const pdfFileName = `proforma-${dto.opportunityId}-${dto.splitOrderId}-v${version}.pdf`;
  const pdfDir = path.join(process.cwd(), 'uploads', 'invoices');
  if (!fs.existsSync(pdfDir)) fs.mkdirSync(pdfDir, { recursive: true });
  const pdfPath = path.join(pdfDir, pdfFileName);

  const doc = new PDFDocument();
  doc.pipe(fs.createWriteStream(pdfPath));
  doc.fontSize(18).text(`Proforma Invoice (Sub Order v${version})`, { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(JSON.stringify(hardcodedData, null, 2));
  doc.end();

  const invoice = this.invoiceRepo.create({
    ...dto,
    version,
    pdfPath,
    invoiceData: hardcodedData,
  });

  return this.invoiceRepo.save(invoice);
}

async findById(id: string) {
  const invoice = await this.invoiceRepo.findOne({ where: { id } });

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

    // If no invoices found, return a mock response with hardcoded data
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
      // Return mock data if not found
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

  // New method to get just the hardcoded data
  async getProformaInvoiceTemplate() {
    return {
      success: true,
      data: this.getHardcodedInvoiceData(),
      message: 'Proforma invoice template data'
    };
  }
}