import { Test, TestingModule } from '@nestjs/testing';
import { ExcelExportService } from './json.service';
import * as fs from 'fs/promises';
import * as path from 'path';
import { Workbook } from 'exceljs';

describe('ExcelExportService', () => {
    let service: ExcelExportService;
    const testExportPath = './test-exports';

    beforeEach(async () => {
        // Clean up test directory before each test
        try {
            await fs.rm(testExportPath, { recursive: true, force: true });
        } catch (err) { }

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ExcelExportService,
                {
                    provide: 'EXCEL_EXPORT_PATH',
                    useValue: testExportPath,
                },
            ],
        }).compile();

        service = module.get<ExcelExportService>(ExcelExportService);
    });

    afterAll(async () => {
        // Clean up after all tests
        try {
            await fs.rm(testExportPath, { recursive: true, force: true });
        } catch (err) { }
    });

    describe('jsonToExcel', () => {
        it('should create an Excel file with basic data', async () => {
            const testData = [
                { id: 1, name: 'John', age: 30 },
                { id: 2, name: 'Jane', age: 25 },
            ];

            const fileName = 'basic-test';
            const filePath = await service.jsonToExcel(testData, fileName);

            // Verify file was created
            expect(fs.access(filePath)).resolves.not.toThrow();

            // Verify file content
            const workbook = new Workbook();
            await workbook.xlsx.readFile(filePath);
            const worksheet = workbook.getWorksheet(1);

            expect(worksheet).toBeDefined();
            expect(worksheet.rowCount).toBe(3); // Header + 2 rows
            expect(worksheet.getRow(1).values).toEqual([undefined, 'id', 'name', 'age']); // Header
            expect(worksheet.getRow(2).values).toEqual([undefined, 1, 'John', 30]);
            expect(worksheet.getRow(3).values).toEqual([undefined, 2, 'Jane', 25]);
        });

        it('should handle formatting options', async () => {
            const testData = [
                { id: 1, name: 'John', dob: '1990-01-01', salary: 1000.50 },
                { id: 2, name: 'Jane', dob: '1995-05-15', salary: 2000.75 },
            ];

            const fileName = 'formatted-test';
            const filePath = await service.jsonToExcel(testData, fileName, {
                sheetName: 'Employees',
                columnWidths: { id: 10, name: 20, dob: 15, salary: 15 },
                headerStyle: { font: { bold: true, color: { argb: 'FF0000FF' } } },
                dateColumns: ['dob'],
                customFormatters: {
                    salary: (value) => `$${value.toFixed(2)}`,
                },
            });

            // Verify file was created
            await expect(fs.access(filePath)).resolves.not.toThrow();

            // Verify file content
            const workbook = new Workbook();
            await workbook.xlsx.readFile(filePath);
            const worksheet = workbook.getWorksheet('Employees');

            expect(worksheet).toBeDefined();
            expect(worksheet.getColumn(1).width).toBe(10); // id column
            expect(worksheet.getColumn(2).width).toBe(20); // name column

            // Verify header style - access by column number instead of name
            const headerRow = worksheet.getRow(1);
            expect(headerRow.getCell(1).style.font?.bold).toBe(true); // First column (id)
            expect(headerRow.getCell(1).style.font?.color?.argb).toBe('FF0000FF');

            // Verify date formatting - third column (dob)
            expect(worksheet.getRow(2).getCell(3).value).toBeInstanceOf(Date);

            // Verify custom formatting - fourth column (salary)
            expect(worksheet.getRow(2).getCell(4).value).toBe('$1000.50');
            expect(worksheet.getRow(3).getCell(4).value).toBe('$2000.75');
        });

        it('should throw error for empty data', async () => {
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => { });

            try {
                await service.jsonToExcel([], 'empty-test');
                fail('Expected an error to be thrown');
            } catch (error) {
                expect(error.message).toContain('No data provided for Excel export');
            }

            consoleSpy.mockRestore();
        });
    });

    describe('jsonToExcelSimple', () => {
        it('should create a basic Excel file', async () => {
            const testData = [
                { id: 1, name: 'Test' },
                { id: 2, name: 'Example' },
            ];

            const fileName = 'simple-test';
            const filePath = await service.jsonToExcelSimple(testData, fileName);

            // Verify file was created
            expect(fs.access(filePath)).resolves.not.toThrow();

            // Basic content verification
            const workbook = new Workbook();
            await workbook.xlsx.readFile(filePath);
            const worksheet = workbook.getWorksheet(1);

            expect(worksheet).toBeDefined();
            expect(worksheet.rowCount).toBe(3); // Header + 2 rows
        });
    });

    describe('ensureDirectoryExists', () => {
        it('should create directory if it does not exist', async () => {
            const testDir = path.join(testExportPath, 'new-directory');
            await service['ensureDirectoryExists'](testDir); // Testing private method
            await expect(fs.access(testDir)).resolves.not.toThrow();
        });

        it('should not throw if directory exists', async () => {
            const testDir = path.join(testExportPath, 'existing-directory');
            await fs.mkdir(testDir, { recursive: true });
            await expect(service['ensureDirectoryExists'](testDir)).resolves.not.toThrow();
        });
    });
});