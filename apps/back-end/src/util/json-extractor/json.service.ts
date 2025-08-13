import { Injectable, Inject } from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as XLSX from 'xlsx';
import { Workbook, Style } from 'exceljs';

@Injectable()
export class ExcelExportService {
  constructor(@Inject('EXCEL_EXPORT_PATH') private readonly exportPath: string) {}

  /**
   * Convert JSON data to Excel file with formatting options
   * @param jsonData - Array of JSON objects to convert
   * @param fileName - Name of the output file (without extension)
   * @param options - Configuration options for the export
   * @returns Path to the generated Excel file
   */
  async jsonToExcel(
    jsonData: Record<string, any>[],
    fileName: string,
    options: {
      sheetName?: string;
      columnWidths?: Record<string, number>;
      headerStyle?: Partial<Style>;
      dateColumns?: string[];
      customFormatters?: Record<string, (value: any) => string | number | Date>;
    } = {}
  ): Promise<string> {
    try {
      // Ensure the export directory exists
      await this.ensureDirectoryExists(this.exportPath);

      // Create workbook and worksheet
      const workbook = new Workbook();
      const worksheet = workbook.addWorksheet(options.sheetName || 'Sheet1');

      // Add data to worksheet
      if (jsonData.length === 0) {
        throw new Error('No data provided for Excel export');
      }

      // Get all unique keys from the JSON data for headers
      const headers = Array.from(
        new Set(jsonData.flatMap(obj => Object.keys(obj)))
      ).filter((key: string) => key !== undefined && key !== null) as string[];

      //headers with optional styling
      worksheet.addRow(headers);
      
      // Apply header style
      if (options.headerStyle) {
        const headerRow = worksheet.getRow(1);
        headerRow.eachCell(cell => {
          cell.style = options.headerStyle as Style;
        });
      }

      // Add data rows
      jsonData.forEach(dataItem => {
        const row = headers.map(header => {
          // Apply custom formatter if exists
          if (options.customFormatters?.[header]) {
            return options.customFormatters[header](dataItem[header]);
          }
          
          // Format dates if specified
          if (options.dateColumns?.includes(header) && dataItem[header]) {
            return new Date(dataItem[header]);
          }
          
          return dataItem[header] ?? null;
        });
        worksheet.addRow(row);
      });

      // Set column widths
      if (options.columnWidths) {
        headers.forEach((header, index) => {
          const col = worksheet.getColumn(index + 1);
          col.width = options.columnWidths[header] || 15;
        });
      }

      // Auto-filter
      worksheet.autoFilter = {
        from: 'A1',
        to: {
          row: 1,
          column: headers.length
        }
      };

      // Freeze header row
      worksheet.views = [
        { state: 'frozen', ySplit: 1 }
      ];

      // Generate file path
      const filePath = path.join(this.exportPath, `${fileName}.xlsx`);

      // Save the workbook
      await workbook.xlsx.writeFile(filePath);

      return filePath;
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      throw new Error(`Failed to export to Excel: ${error.message}`);
    }
  }

  /**
   * Convert JSON to Excel using xlsx library (alternative implementation)
   * @param jsonData - Array of JSON objects to convert
   * @param fileName - Name of the output file (without extension)
   * @returns Path to the generated Excel file
   */
  async jsonToExcelSimple(
    jsonData: Record<string, any>[],
    fileName: string
  ): Promise<string> {
    try {
      // Ensure the export directory exists
      await this.ensureDirectoryExists(this.exportPath);

      // Create worksheet from JSON
      const worksheet = XLSX.utils.json_to_sheet(jsonData);

      // Create workbook
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');

      // Generate file path
      const filePath = path.join(this.exportPath, `${fileName}.xlsx`);

      // Write file
      XLSX.writeFile(workbook, filePath);

      return filePath;
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      throw new Error(`Failed to export to Excel: ${error.message}`);
    }
  }

  /**
   * Ensure the export directory exists
   * @param directoryPath - Path to check/create
   */
  private async ensureDirectoryExists(directoryPath: string): Promise<void> {
    try {
      await fs.access(directoryPath);
    } catch (err) {
      if (err.code === 'ENOENT') {
        await fs.mkdir(directoryPath, { recursive: true });
      } else {
        throw err;
      }
    }
  }
}