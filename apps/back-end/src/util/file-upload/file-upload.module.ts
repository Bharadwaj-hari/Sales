import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
// import { ConfigModule, ConfigService } from '@nestjs/config';
// import GoogleStorage from 'multer-google-storage';
import { StorageService } from './cloud-storage.service';
import multer from 'multer';
import {ALLOWED_MAX_FILE_SIZE } from './file-upload.enum';
import { FileValidationService } from './file-validation.service';

@Module({
    imports: [
        MulterModule.register({
            storage: multer.memoryStorage(),
            limits: {
                fileSize: ALLOWED_MAX_FILE_SIZE
            },
            // fileFilter: (req, file, callback) => {
            //     if (ALLOWED_FILE_TYPES.includes(file.mimetype)) {
            //         callback(null, true);
            //     } else {
            //         callback(new BadRequestException('Invalid file type. Only .doc, .docs, and .pdf files are allowed.'), false);
            //     }
            // },
        }),
    ],
    providers: [StorageService, FileValidationService],
    exports: [MulterModule, FileValidationService,StorageService],
})
export class FileUploadModule {}
