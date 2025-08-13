import { Module } from '@nestjs/common';
import { ExcelExportService } from './json.service';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [ConfigModule],
  providers: [
    ExcelExportService,
    {
      provide: 'EXCEL_EXPORT_PATH',
      useFactory: async (configService: ConfigService) => {
        return configService.get<string>('EXCEL_EXPORT_PATH') || './exports';
      },
      inject: [ConfigService],
    },
  ],
  exports: [ExcelExportService],
})
export class ExcelExportModule {}