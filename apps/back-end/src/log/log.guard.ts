// src/common/guards/logger.guard.ts
import { Injectable, CanActivate, ExecutionContext, Logger } from '@nestjs/common';
import { Request } from 'express';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class LoggerGuard implements CanActivate {
  private readonly logger = new Logger(LoggerGuard.name);

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const { method, originalUrl, body, ip, headers } = request;

    // Extract JWT token from Authorization header
    const authHeader = headers['authorization'];
    let email = 'N/A'; // Default if no token or email is found

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1]; // Extract token after 'Bearer '
      try {
        // Decode the JWT token (no signature verification needed for logging)
        const decoded: any = jwt.decode(token);
        email = decoded?.email || 'N/A'; // Extract email or fallback to 'N/A'
      } catch (error) {
        this.logger.warn(`Failed to decode JWT: ${error.message}`);
      }
    }

    // Log incoming request details including user email
    this.logger.log(
      `Incoming Request: [${method}] ${originalUrl} - IP: ${ip} - User-Agent: ${headers['user-agent']} - Email: ${email} - Body: ${JSON.stringify(body)}`,
    );

    // Always allow activation (unless you add auth logic)
    return true;
  }
}