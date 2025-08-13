import { Injectable } from '@nestjs/common';
import archiver from 'archiver';
import { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ZipService {
  constructor(private configService: ConfigService) {}

  // Method to create and return a ZIP file stream from disk
  generateZipFromDisk(res: Response): void {
    // Get the directory path from the config
    const directory = this.configService.get<string>('zipDirectory');
    console.log(`Using directory: ${directory}`);

    // Set the response headers for downloading a ZIP file
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename=archive.zip');

    const archive = archiver('zip', {
      zlib: { level: 9 }, // Compression level
    });

    // Pipe the archive data to the response
    archive.pipe(res);

    // Ensure the directory exists
    if (!fs.existsSync(directory)) {
      console.error(`Directory not found: ${directory}`);
      return;
    }

    // Read all the files from the directory
    const files = fs.readdirSync(directory);

    // Append all files from the directory to the ZIP archive
    files.forEach((file) => {
      const filePath = path.join(directory, file);
      if (fs.lstatSync(filePath).isFile()) { // Ensure it's a file (not a subdirectory)
        archive.file(filePath, { name: file });
      }
    });

    // Finalize the archive (this will finish the process and send the ZIP file)
    archive.finalize();
  }
}
