import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { plainToClass } from 'class-transformer';
import { validateSync } from 'class-validator';
import * as fs from 'fs';
import { AccessConfigDto } from './access.dto';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from 'metadata.decorator';
 
@Injectable()
export class RolesGuard implements CanActivate {
  private readonly accessConfig: AccessConfigDto;
 
  constructor(private reflector: Reflector) {
/*************  ✨ Windsurf Command ⭐  *************/
/**
 * Constructor for RolesGuard.
 * Reads and parses the role.config.json file.
 * Validates the JSON against the AccessConfigDto.
 * @param reflector The Reflector instance.
 */
/*******  a7a9d4b5-6add-40cb-a03e-aff9f2b330ac  *******/    // Read and parse JSON file
    const rawData = fs.readFileSync('./role.config.json', 'utf-8');
    const jsonData = JSON.parse(rawData);
 
    // Validate JSON against DTO
    const validatedConfig = plainToClass(AccessConfigDto, { config: jsonData });
    const errors = validateSync(validatedConfig);
    if (errors.length > 0) {
      throw new Error(`Invalid access configuration: ${JSON.stringify(errors)}`);
    }
    this.accessConfig = validatedConfig;
  }
 
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const userRole = request.user?.role || 'guest'; // From auth or default
    const currentRoute = request.route?.path; // e.g., '/test'
 
    // Check if route is public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
 
    if (isPublic) {
      return true;
    }
    console.log(currentRoute)
    return this.isRouteAllowed(userRole, currentRoute);
  }
 
  // Reusable method to check if a path is allowed for a role
  isRouteAllowed(userRole: string, path: string): boolean {
    const roleConfig = this.accessConfig.config.find(
      (item) => item.role === userRole,
    );
 
    if (!roleConfig) {
      return false; // No config for this role
    }
 
    const allowedRoutes = roleConfig.access.flatMap((accessItem) => [
      accessItem.frontEndRoute,
      ...accessItem.backEndRoute,
    ]);
 
    console.log('Allowed routes for role', userRole, ':', allowedRoutes,path);
 
    return allowedRoutes.includes(path);
  }
}