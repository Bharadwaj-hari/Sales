import { Module } from '@nestjs/common';
import { PdfService } from './pdf.service';

import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [ConfigModule],
  providers: [
    PdfService,
    {
      provide: 'TEMPLATE_PATH',
      useFactory: async (configService: ConfigService) => {
        // Load the template directory path from the configuration or environment variables
        return configService.get<string>('TEMPLATE_PATH') || './templates'; // Default to './templates'
      },
      inject: [ConfigService],
    },
  ],
  
  exports: [PdfService],
})
export class PdfModule {}
