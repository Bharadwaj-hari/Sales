import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';

import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from 'metadata.decorator';
import { ActionEnum } from './enum/action.enum';
import { RbacService } from './rabc.service';
@Injectable()
export class RoleGuard implements CanActivate {
  constructor(
    private accessService: RbacService,
    private reflector: Reflector
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {

    const request = context.switchToHttp().getRequest();

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    if (!request.user.role) {
      throw new UnauthorizedException()
    }

    let actions = this.accessService.canAccessPage(request.user.role, request.route.path)

    if (!actions) {
      throw new UnauthorizedException()
    }
    request.user.permission=this.accessService.getRole(request.user.role)
    return actions

  }
}