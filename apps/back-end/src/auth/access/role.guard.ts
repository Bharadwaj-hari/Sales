import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AccessService } from './access.service';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from 'metadata.decorator';
import { ActionEnum } from './enum/action.enum';
@Injectable()
export class RoleGuard implements CanActivate {
  constructor(
    private accessService: AccessService,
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

    let actions = await this.accessService.getActionsAndPermissions(request.user.role, request.route.path)

    if (!actions) {
      throw new UnauthorizedException()
    }

    if (Object.values(ActionEnum).some(action => request.method == action)) {
      return true
    }
    return false

  }
}