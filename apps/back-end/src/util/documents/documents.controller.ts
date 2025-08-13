import { Controller, Get, Param, Res } from '@nestjs/common';
import { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { PdfService } from '../pdf/pdf.service';

@Controller('documents')
export class DocumentsController {
  constructor(private readonly pdfService: PdfService) {}

  @Get()
  async getDocuments() {
    // This would come from your database in a real app
    return [
      {
        id: 'folder1',
        name: 'Financial Reports',
        type: 'folder',
        children: [
          {
            id: 'doc1',
            name: 'Q1 Report.pdf',
            type: 'pdf',
            url: '/api/documents/file/Q1 Report.pdf'
          },
          {
            id: 'doc2',
            name: 'Q2 Report.xlsx',
            type: 'excel',
            url: '/api/documents/file/Q2 Report.xlsx'
          }
        ]
      },
      {
        id: 'doc3',
        name: 'Annual Report.pdf',
        type: 'pdf',
        url: '/api/documents/file/Annual Report.pdf'
      }
    ];
  }

  @Get('file/:filename')
  async getFile(@Param('filename') filename: string, @Res() res: Response) {
    const filePath = path.join(__dirname, '..', 'documents', filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).send('File not found');
    }

    // Determine content type based on file extension
    const ext = path.extname(filename).toLowerCase();
    let contentType = 'application/octet-stream';
    
    if (ext === '.pdf') {
      contentType = 'application/pdf';
    } else if (ext === '.xlsx') {
      contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  }
}