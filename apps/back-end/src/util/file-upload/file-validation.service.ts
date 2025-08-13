import { Injectable, BadRequestException } from '@nestjs/common';
import { ALLOWED_MAX_FILE_SIZE } from './file-upload.enum';
@Injectable()
export class FileValidationService {
    validateDocFile(file: Express.Multer.File) {
        if (!file) {
            throw new BadRequestException('document file is required');
        }

        const allowedMimeTypes = [
            'application/msword', // .doc
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
            'application/vnd.ms-excel', // .xls
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
            'text/plain', // .txt
            'application/pan',  //.pan
            'application/acad',  // .dwg
            'image/vnd.dwg'      //.dwg
        ];

        if (!allowedMimeTypes.includes(file.mimetype)) {
            throw new BadRequestException('Invalid document file type');
        }
        if (file.size > ALLOWED_MAX_FILE_SIZE) {
            throw new BadRequestException('document file size exceeded');
        }
        return file;
    }

    validateImageOrPdfFile(file: Express.Multer.File) {
        if (!file) {
            throw new BadRequestException('document file is required');
        }

        const allowedMimeTypes = ["image/png", "image/jpeg", "image/jpg", "application/pdf"];

        if (!allowedMimeTypes.includes(file.mimetype)) {
            throw new BadRequestException('Invalid document file type, only supporting Image (png, jpeg, jpg) or pdf files');
        }
        if (file.size > ALLOWED_MAX_FILE_SIZE) {
            throw new BadRequestException('document file size exceeded');
        }
        return file;
    }

    validatePdfFile(file: Express.Multer.File) {
        if (!file) {
            throw new BadRequestException('PDF file is required');
        }
        if (file.mimetype !== 'application/pdf' && file.mimetype !== '.pan') {
            throw new BadRequestException('Invalid PDF or PAN file type');
        }
        if (file.size > ALLOWED_MAX_FILE_SIZE) {
            throw new BadRequestException('PDF file size exceeded');
        }
        return file;
    }
}
