import { Injectable, Inject } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';
import { jsPDF } from 'jspdf'; // jsPDF for PDF generation
import autoTable from 'jspdf-autotable'; // jsPDF AutoTable plugin

@Injectable()
export class PdfService {
  constructor(@Inject('TEMPLATE_PATH') private readonly templatePath: string) {}

  /**
   * Generate a customizable PDF with data and optionally add a table.
   * @param configData - Configuration data to customize the PDF (includes title, image paths, table data, etc.)
   * @param fileName - The name of the generated PDF file
   * @param tableData - Optional table data (header and body) for PDF table
   * @returns The file path where the PDF is saved
   */
  async savePdfToDisk(
    configData: {
      title: string;
      titlePosition: { x: number; y: number };
      fontSize: number;
      font: string;
      imageUrls?: string;
      imagePosition?: { x: number; y: number; width: number; height: number };
      tableData?: { head: string[][]; body: string[][] };
      tableStyles?: object; // Custom table styles
    },
    fileName: string
  ): Promise<string> {
    try {
      // 1. Create a PDF document using jsPDF
      const doc = new jsPDF();
      doc.setFont(configData.font, 'normal');
      doc.setFontSize(configData.fontSize);

      // Add title text at custom position
      doc.text(configData.title, configData.titlePosition.x, configData.titlePosition.y);

      // 2. If an image URL is provided, add the image from disk at the specified position
      if (configData.imageUrls) {
        const imagePath = path.join(__dirname, '..', 'assets', 'images', configData.imageUrls);
        const imageBase64 = await this.convertImageToBase64(imagePath);
        
        // Add the image to the PDF at the specified position
        doc.addImage(
          imageBase64,
          'JPEG',
          configData.imagePosition?.x || 20,
          configData.imagePosition?.y || 30,
          configData.imagePosition?.width || 180,
          configData.imagePosition?.height || 100
        );
      }

      // 3. If tableData is provided, add a table to the PDF with customizable styles
      if (configData.tableData) {
        autoTable(doc, {
          head: configData.tableData.head,
          body: configData.tableData.body,
          ...configData.tableStyles, // Apply custom table styles
        });
      }

      // 4. Define the file path for saving the generated PDF
      const filePath = path.join(__dirname, '..', 'generated_pdfs', `${fileName}.pdf`);
      await this.ensureDirectoryExists(filePath); // Ensure the directory exists

      // 5. Save the PDF to disk
      const pdfData = doc.output('arraybuffer');
      await fs.writeFile(filePath, Buffer.from(pdfData));

      return filePath; // Return the path where the PDF is saved
    } catch (error) {
      console.error('Error generating PDF:', error);
      throw new Error(`Failed to generate PDF: ${error.message}`);
    }
  }

  /**
   * Convert an image to a base64 string.
   * @param imagePath - Path to the image file on disk
   * @returns A promise resolving to the base64 string of the image
   */
  private async convertImageToBase64(imagePath: string): Promise<string> {
    try {
      // Read the image file as a buffer
      const imageBuffer = await fs.readFile(imagePath);

      // Convert the buffer to a base64 string
      const imageBase64 = imageBuffer.toString('base64');

      // Get the file extension to determine the MIME type (e.g., 'image/jpeg', 'image/png')
      const ext = path.extname(imagePath).substring(1); // Remove the leading dot
      const mimeType = `image/${ext}`;

      // Return the base64 string with the MIME type prefix
      return `data:${mimeType};base64,${imageBase64}`;
    } catch (error) {
      console.error('Error reading image file:', error);
      throw new Error(`Failed to convert image to base64: ${error.message}`);
    }
  }

  /**
   * Ensure the directory for the PDF exists.
   * @param filePath - The file path where the PDF will be saved
   */
  private async ensureDirectoryExists(filePath: string): Promise<void> {
    const directoryPath = path.dirname(filePath);
    try {
      await fs.access(directoryPath); // Check if directory exists
    } catch (err) {
      if (err.code === 'ENOENT') {
        await fs.mkdir(directoryPath, { recursive: true }); // Create directory if it doesn't exist
      }
    }
  }
}
