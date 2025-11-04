// src/common/interceptors/logger.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
  HttpException,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Injectable()
export class LoggerInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggerInterceptor.name);

  async intercept(context: ExecutionContext, next: CallHandler): Promise<any> {
    // Get request and response objects
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const { method, originalUrl, body, ip, headers } = request;

    // Capture start time for duration
    const start = Date.now();

    try {
      // Execute the route handler and return result
      const result = await next.handle().toPromise(); // Convert Observable to Promise
      return result;
    } catch (error) {
      // Log error details
      const duration = Date.now() - start;
      const status = error instanceof HttpException ? error.getStatus() : response.statusCode || 500;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      this.logger.error(
        `Error in Request: [${method}] ${originalUrl} - Status: ${status} - Duration: ${duration}ms - IP: ${ip} - User-Agent: ${headers['user-agent']} - Body: ${JSON.stringify(body)} - Error: ${errorMessage}`,
        error instanceof Error ? error.stack : undefined,
      );

      // Re-throw the error to ensure it propagates
      throw error;
    }
  }
}