import type { PlatformRole } from '@choviet/contracts';
import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  SetMetadata,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AppError, notFound } from '../platform/index.js';
import { AuthService, type CurrentUser } from './auth.service.js';
import { cookieNames } from './cookies.js';
import { Tokens } from './tokens.js';

const PUBLIC = 'auth:public';
const ROLES = 'auth:platform-roles';

export const Public = () => SetMetadata(PUBLIC, true);
export const PlatformRoles = (...roles: PlatformRole[]) => SetMetadata(ROLES, roles);

type AuthedRequest = Request & { user?: CurrentUser };

export const CurrentUserParam = createParamDecorator((_: unknown, context: ExecutionContext) => {
  return context.switchToHttp().getRequest<AuthedRequest>().user;
});

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
    private readonly tokens: Tokens,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC, targets)) return true;

    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const token: unknown = request.cookies[cookieNames.access];
    const user = typeof token === 'string' ? await this.auth.authenticate(token) : undefined;
    if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập');

    if (
      request.method !== 'GET' &&
      !this.tokens.isValidCsrf(user.sessionId, request.headers['x-csrf-token'])
    ) {
      throw new AppError(
        403,
        'INVALID_CSRF_TOKEN',
        'Phiên làm việc không hợp lệ, vui lòng tải lại trang',
      );
    }

    const roles = this.reflector.getAllAndOverride<PlatformRole[]>(ROLES, targets);
    if (roles && !(user.platformRole && roles.includes(user.platformRole))) throw notFound();

    request.user = user;
    return true;
  }
}
