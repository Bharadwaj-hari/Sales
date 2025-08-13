import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ZipService } from './zip.service'; // Adjust path as needed
 // Adjust path as needed

@Module({
  imports: [
    // Import ConfigModule to make configuration available
    ConfigModule.forRoot({
      load: [
        () => ({
          zipDirectory: process.env.ZIP_DIRECTORY || '.',  // Default to './ziped' if no env var is set
        }),
      ],
      isGlobal: true,  // Makes the configuration globally available
    }),
  ],

  providers: [
    ZipService,
    {
      provide: ConfigService,
      useClass: ConfigService,
    }
  ],

  exports:[ZipService]
})
export class zipModule {}
