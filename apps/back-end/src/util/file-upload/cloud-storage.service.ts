import { Injectable, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand,
    HeadObjectCommand
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
// import { SUPPORTED_FEATURES } from '../config/supported.features.config';
import { join } from 'path';
import { createReadStream, createWriteStream } from 'fs';
import { pipeline } from 'stream';
import { promisify } from 'util';

const streamPipeline = promisify(pipeline);

type SignedUrlResponse = {
    id: string;
    path: string;
};

@Injectable()
export class StorageService {
    private s3Client: S3Client;
    private bucketName: string;

    constructor(
        @Inject(ConfigService) private configService: ConfigService,
    ) {
        this.s3Client = new S3Client({
            region: this.configService.get<string>('AWS_REGION'),
            // credentials: {
            //     accessKeyId: this.configService.get<string>('AWS_ACCESS_KEY_ID'),
            //     secretAccessKey: this.configService.get<string>('AWS_SECRET_ACCESS_KEY'),
            // },
        });

        this.bucketName = this.configService.get<string>('AWS_S3_BUCKET_NAME');
        ({
            region: this.configService.get<string>('AWS_REGION'),
            accessKeyId: this.configService.get<string>('AWS_ACCESS_KEY_ID'),
            secretAccessKey: this.configService.get<string>('AWS_SECRET_ACCESS_KEY'),
            bucketName: this.bucketName,
        });
    }

    async uploadFile(feature: any, prefix: string, file: Express.Multer.File): Promise<string> {
        if (!file) return;

        const filePath = `${feature?.toLowerCase()}/${prefix}_${Date.now()}/${file.originalname}`;
        console.log("Uploading file:", file.originalname, "to path:", filePath);

        try {
            // Check if file already exists
            const headCommand = new HeadObjectCommand({
                Bucket: this.bucketName,
                Key: filePath,
            });

            try {
                await this.s3Client.send(headCommand);
                console.log(`File already exists at ${filePath}, it will be overwritten.`);
            } catch (err: any) {
                if (err.name === 'NotFound') {
                    console.log(`File does not exist. A new one will be uploaded to ${filePath}.`);
                } else {
                    throw err; // Unknown error checking for file
                }
            }

            // Upload (this will overwrite if exists)
            const putCommand = new PutObjectCommand({
                Bucket: this.bucketName,
                Key: filePath,
                Body: file.buffer,
                ContentType: file.mimetype,
                ContentDisposition: file.mimetype === 'application/pdf' ? 'inline' : 'attachment',
            });

            const uploadResponse = await this.s3Client.send(putCommand);
            console.log("S3 Upload Response:", uploadResponse);

            return filePath;
        } catch (error) {
            console.error('AWS S3 Upload Error:', error);
            throw new Error('Failed to upload file to S3');
        }
    }

    // async uploadZip(feature: SUPPORTED_FEATURES, name: string, filePath: string): Promise<string> {
    //     if (!(name && filePath)) return;
    //     const fileStream = createReadStream(filePath);
    //     const destination = `${feature?.toLowerCase()}/_${Date.now()}_${name}`;

    //     const command = new PutObjectCommand({
    //         Bucket: this.bucketName,
    //         Key: destination,
    //         Body: fileStream,
    //         ContentType: 'application/zip',
    //     });

    //     try {
    //         await this.s3Client.send(command);
    //         console.log('Zip file uploaded successfully:', destination);
    //         return destination;
    //     } catch (error) {
    //         console.error('AWS S3 Zip Upload Error:', error);
    //         throw new Error('Failed to upload ZIP file');
    //     }
    // }

// In your StorageService, update the getFile method
async getFile(path: string): Promise<Buffer> {
  // 🔹 Add detailed logging
  console.log('🔍 getFile called with path:', path);
  console.log('🔍 Path type:', typeof path);
  console.log('🔍 Path length:', path?.length);
  
  if (!path) {
    console.error('❌ Path is null or undefined');
    throw new Error('Path is required');
  }
  
  if (typeof path !== 'string') {
    console.error('❌ Path is not a string:', typeof path);
    throw new Error('Path must be a string');
  }
  
  const trimmedPath = path.trim();
  if (trimmedPath === '') {
    console.error('❌ Path is empty string');
    throw new Error('Path cannot be empty');
  }

  console.log('🔍 Using trimmed path:', trimmedPath);

  const command = new GetObjectCommand({
    Bucket: this.bucketName,
    Key: trimmedPath,
  });

  try {
    console.log('🔍 S3 GetObjectCommand:', {
      Bucket: this.bucketName,
      Key: trimmedPath
    });

    const response = await this.s3Client.send(command);
    
    if (!response.Body) {
      console.error('❌ No file found in S3 response');
      throw new Error('No file found in S3');
    }

    console.log('🔍 S3 response received, converting to buffer...');

    // Convert the AWS SDK v3 stream to Buffer
    const chunks: Uint8Array[] = [];
    
    // @ts-ignore - AWS SDK v3 Body is a ReadableStream
    for await (const chunk of response.Body) {
      chunks.push(chunk);
    }
    
    const buffer = Buffer.concat(chunks);
    console.log(`✅ Buffer created successfully, size: ${buffer.length} bytes`);
    
    return buffer;
  } catch (error) {
    console.error('❌ AWS S3 Get File Error:', error);
    console.error('❌ Error details:', {
      name: error.name,
      message: error.message,
      code: error.code
    });
    throw new Error(`Failed to get file from S3: ${error.message}`);
  }
}

    async deleteFile(fileName: string): Promise<void> {
        if (!fileName) return;

        const command = new DeleteObjectCommand({
            Bucket: this.bucketName,
            Key: fileName,
        });

        try {
            await this.s3Client.send(command);
            console.log("File deleted successfully from S3:", fileName);
        } catch (error) {
            console.error('AWS S3 Delete Error:', error);
            throw new Error('Failed to delete file from S3');
        }
    }

    async downloadFile(name: string, path: string): Promise<string> {
        if (!path) return;
        const localFilePath = join(__dirname, name);

        const command = new GetObjectCommand({
            Bucket: this.bucketName,
            Key: path,
        });

        try {
            const response = await this.s3Client.send(command);
            if (!response.Body) {
                throw new Error('No file found in S3 response');
            }

            const fileStream = createWriteStream(localFilePath);
            await streamPipeline(response.Body as any, fileStream);
            console.log("File downloaded successfully:", localFilePath);
            return localFilePath;
        } catch (error) {
            console.error('AWS S3 Download Error:', error);
            throw new Error('Failed to download file');
        }
    }


    async getSignedUrl(path:string){
        


        try {
            console.log(path)
            const command = new GetObjectCommand({
                Bucket: this.bucketName,
                Key: path,
            });


            const signedUrl = await getSignedUrl(this.s3Client, command, {
                expiresIn: 60 * 60
            });
            
            
            return { path: signedUrl };
        } catch (error) {
            console.error('AWS S3 Signed URL Error:', error);
            return {"success":false};
        }
    }
}

