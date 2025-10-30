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

    async getFile(path: string) {
        if (!path) return;
        const command = new GetObjectCommand({
            Bucket: this.bucketName,
            Key: path,
        });

        try {
            const response = await this.s3Client.send(command);
            return response.Body;
        } catch (error) {
            console.error('AWS S3 Get File Error:', error);
            throw new Error('Failed to get file from S3');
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

