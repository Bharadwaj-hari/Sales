import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { config } from './config/config';
import { ValidationPipe } from '@nestjs/common';


async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,  // Automatically strips properties that are not in the DTO
    forbidNonWhitelisted: true, // Throws an error if any property is not in the DTO
    transform: true,  // Automatically transforms payload into DTO instances
  }));
  app.enableCors({
    origin: process.env.CORS_ORIGIN.split(","), // Frontend URL
    methods: 'GET,POST,PUT,PATCH,DELETE', // Allowed HTTP methods
    allowedHeaders: 'Content-Type, Authorization', // Allowed headers
    credentials: true, // Allow cookies or credentials to be sent
  });

  

  

  await app.listen(config().port||3002);
}

bootstrap();
