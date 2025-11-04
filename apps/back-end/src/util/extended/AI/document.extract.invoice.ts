import { Injectable, Logger } from '@nestjs/common';
import { BedrockRuntimeClient, InvokeModelWithResponseStreamCommand } from '@aws-sdk/client-bedrock-runtime';
import { createWorker } from 'tesseract.js';

import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { PDFParse } from 'pdf-parse';
// import { convert } from 'pdf2pic'; // Added for PDF-to-image conversion

@Injectable()
export class AiDocumentExtractorService {
  private readonly logger = new Logger(AiDocumentExtractorService.name);
  private bedrockClient: BedrockRuntimeClient;
  private readonly MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
  private readonly MAX_TEXT_LENGTH = 80000;

  constructor() {
    this.bedrockClient = new BedrockRuntimeClient({
      region: process.env.AWS_REGION || 'us-east-1',
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }

  /**
   * Extract GSTIN and Address using streaming approach
   */
  async extractStructuredData(file: Express.Multer.File): Promise<any> {
    if (!file) {
      throw new Error('No file provided');
    }

    if (file.size > this.MAX_FILE_SIZE) {
      throw new Error(`File too large. Maximum size is ${this.MAX_FILE_SIZE / 1024 / 1024}MB`);
    }

    try {
      const extractedText = await this.extractTextWithStreamingOptimization(file);
      this.logger.log(`Extracted text length: ${extractedText.length} characters`);

      if (!extractedText || extractedText.trim().length === 0) {
        throw new Error('No text could be extracted from the document');
      }

      const processedText = this.processExtractedText(extractedText);
      return await this.streamAIResponse(processedText);
    } catch (error) {
      this.logger.error(`Error in extractStructuredData: ${error.message}`);
      throw error;
    }
  }

  /**
   * Stream AI response for better performance with large text
   */
  private async streamAIResponse(text: string): Promise<any> {
    const prompt = this.createExtractionPrompt(text);

    const requestBody = {
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: 1000,
      temperature: 0.7,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: prompt,
            },
          ],
        },
      ],
    };

    const command = new InvokeModelWithResponseStreamCommand({
      modelId: 'arn:aws:bedrock:ap-south-1:699475923901:inference-profile/apac.anthropic.claude-3-5-sonnet-20240620-v1:0',
      contentType: 'application/json',
      body: JSON.stringify(requestBody),
    });

    let fullResponse = '';

    try {
      const response = await this.bedrockClient.send(command);

      if (!response.body) {
        throw new Error('No response body received from Bedrock');
      }

      for await (const chunk of response.body) {
        if (chunk.chunk?.bytes) {
          const chunkText = JSON.parse(Buffer.from(chunk.chunk.bytes).toString());

          if (chunkText.type === 'content_block_delta' && chunkText.delta?.text) {
            fullResponse += chunkText.delta.text;
          }
        }
      }

      // Attempt to parse the response as JSON
      try {
        const result = JSON.parse(fullResponse);
        this.logger.log('Successfully parsed streaming AI response');
        return result;
      } catch (parseError) {
        this.logger.error(`Failed to parse AI output: ${fullResponse}`);
        throw new Error(`AI response is not valid JSON: ${fullResponse}`);
      }
    } catch (error) {
      this.logger.error(`Error in streamAIResponse: ${error.message}`);
      throw error;
    }
  }

  /**
   * Extract text with streaming optimization for large files
   */
  private async extractTextWithStreamingOptimization(file: Express.Multer.File): Promise<string> {
    const ext = this.getFileExtension(file.originalname);

    if (ext === 'pdf') {
      return await this.extractTextFromPDFWithStreaming(file.buffer, file.size);
    } else if (['png', 'jpg', 'jpeg'].includes(ext)) {
      return await this.extractTextFromImageOptimized(file.buffer);
    } else {
      throw new Error(`Unsupported file type: ${ext}`);
    }
  }

  /**
   * PDF extraction with streaming optimization
   */
  private async extractTextFromPDFWithStreaming(buffer: Buffer, fileSize: number): Promise<string> {
    try {
      this.logger.log(`Extracting text from PDF with streaming optimization (${fileSize} bytes)...`);

      // Standard extraction for smaller files
       const pdfParse=new PDFParse({data:buffer})
      const data = await pdfParse.getText() // max: 0 means all pages

      if (data.text && data.text.trim().length > 0) {
        return data.text;
      }

      // For scanned PDFs, use OCR
      this.logger.log('No text found in PDF, attempting OCR...');
      return null
    } catch (error) {
      this.logger.error(`Error in PDF extraction: ${error.message}`);
      return await this.fallbackTextExtraction(buffer);
    }
  }

  /**
   * Process large PDF in chunks to avoid memory issues
   */
  // private async processLargePDFInChunks(buffer: Buffer): Promise<string> {
  //   this.logger.log('Processing large PDF in chunks...');

  //   try {
  //     const pdfParse=new PDFParse({data:buffer})
  //     const data = await pdfParse.getText() // Limit to 10 pages
  //     let extractedText = data.text || '';

  //     if (extractedText.length > 1000) {
  //       this.logger.log(`Using text from first 10 pages: ${extractedText.length} chars`);
  //       return extractedText;
  //     }

  //     this.logger.log('Insufficient text, using OCR on first 5 pages...');
  //     return await this.extractTextFromScannedPDFWithProgress(buffer, 5);
  //   } catch (error) {
  //     this.logger.error(`Chunked processing failed: ${error.message}`);
  //     throw error;
  //   }
  // }

  /**
   * OCR with progress tracking for scanned PDFs
   */
  // private async extractTextFromScannedPDFWithProgress(buffer: Buffer, maxPages: number = 5): Promise<string> {
  //   this.logger.log(`Starting OCR for up to ${maxPages} pages...`);

  //   try {
  //     // Convert PDF pages to images
  //     const outputDir = await fs.mkdtemp(path.join(os.tmpdir(), 'pdf2pic-'));
  //     const options = {
  //       density: 100,
  //       format: 'png',
  //       outputDir,
  //       outputName: 'page',
  //       pages: `1-${maxPages}`,
  //     };

  //     const convertToImages = convert(buffer, options);
  //     const images = await convertToImages.bulk(-1); // Convert all specified pages

  //     let extractedText = '';
  //     const worker = await createWorker('eng');

  //     try {
  //       for (const image of images) {
  //         const imagePath = path.join(outputDir, `page-${image.page}.png`);
  //         const buffer = await fs.readFile(imagePath);
  //         const { data: { text } } = await worker.recognize(buffer);
  //         extractedText += text + '\n';
  //         this.logger.log(`Processed page ${image.page}`);
  //       }
  //     } finally {
  //       await worker.terminate();
  //       await fs.rm(outputDir, { recursive: true, force: true });
  //     }

  //     return extractedText;
  //   } catch (error) {
  //     this.logger.error(`OCR Error: ${error.message}`);
  //     throw new Error(`Failed to extract text from scanned PDF: ${error.message}`);
  //   }
  // }

  /**
   * Optimized image text extraction
   */
  private async extractTextFromImageOptimized(buffer: Buffer): Promise<string> {
    this.logger.log('Extracting text from image using optimized OCR...');

    const worker = await createWorker('eng');

    try {
      const { data: { text } } = await worker.recognize(buffer);
      return text;
    } catch (error) {
      this.logger.error(`OCR Error: ${error.message}`);
      throw new Error(`Failed to extract text from image: ${error.message}`);
    } finally {
      await worker.terminate();
    }
  }

  /**
   * Fallback text extraction when primary methods fail
   */
  private async fallbackTextExtraction(buffer: Buffer): Promise<string> {
    this.logger.log('Using fallback text extraction...');

    try {
       const pdfParse=new PDFParse({data:buffer})
      const data = await pdfParse.getText();
      return data.text || '';
    } catch (error) {
      this.logger.error(`Fallback extraction failed: ${error.message}`);
      return '';
    }
  }

  /**
   * Process and optimize extracted text
   */
  private processExtractedText(text: string): string {
    if (!text) return '';

    // Remove excessive whitespace
    let processed = text.replace(/\s+/g, ' ').trim();

    // Truncate if too long
    if (processed.length > this.MAX_TEXT_LENGTH) {
      this.logger.log(`Truncating text from ${processed.length} to ${this.MAX_TEXT_LENGTH} characters`);
      processed = processed.substring(0, this.MAX_TEXT_LENGTH);
    }

    return processed;
  }

  /**
   * Get file extension from filename
   */
  private getFileExtension(filename: string): string {
    return filename.toLowerCase().split('.').pop() || '';
  }

  /**
   * Create prompt for AI extraction
   */
  private createExtractionPrompt(extractedText: string): string {
    return `
      Analyze the following text extracted from a financial document and extract the following information:

      DOCUMENT TEXT:
      ${extractedText}

      Please extract:
      1. GSTIN (Goods and Services Tax Identification Number) - 15-character alphanumeric code
      2. Complete business address

      Respond ONLY with a valid JSON object in this exact format:
      {
        "gstin": "extracted GSTIN or empty string if not found",
        "address": "extracted complete address or empty string if not found"
        "city":"extracted city or empty string if not found",
        "district":"extracted district or empty string if not found",
        "country":"extracted country or empty string if not found",
        "pinCode":"extracted pinCode or empty string if not found"
      }

      Do not include any additional text, explanations, or markdown formatting.
      If you cannot find a field, return an empty string for that field.
    `.trim();
  }
}