import {
  type LoginInput,
  type RegisterInput,
  type Session,
  type User,
  loginSchema,
  registerSchema,
} from '@choviet/contracts';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { APP_CONFIG, type AppConfig } from '../../config.js';
import { UuidPipe, ZodPipe } from '../platform/index.js';
import { CurrentUserParam, Public } from './auth.guard.js';
import { AuthService, type CurrentUser } from './auth.service.js';
import { clearAuthCookies, cookieNames, setAuthCookies } from './cookies.js';

const deviceOf = (req: Request) => (req.headers['user-agent'] ?? 'unknown').slice(0, 300);

@Controller('v1/auth')
export class AuthController {
  private readonly secure: boolean;

  constructor(
    private readonly auth: AuthService,
    @Inject(APP_CONFIG) config: AppConfig,
  ) {
    this.secure = config.NODE_ENV === 'production';
  }

  @Public()
  @Post('register')
  async register(
    @Body(new ZodPipe(registerSchema)) input: RegisterInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<User> {
    const { user, tokens } = await this.auth.register(input, deviceOf(req));
    setAuthCookies(res, tokens, this.secure);
    return user;
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(
    @Body(new ZodPipe(loginSchema)) input: LoginInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<User> {
    const { user, tokens } = await this.auth.login(input, deviceOf(req));
    setAuthCookies(res, tokens, this.secure);
    return user;
  }

  @Public()
  @Post('refresh')
  @HttpCode(204)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    const token: unknown = req.cookies[cookieNames.refresh];
    try {
      const tokens = await this.auth.refresh(typeof token === 'string' ? token : undefined);
      setAuthCookies(res, tokens, this.secure);
    } catch (error) {
      clearAuthCookies(res, this.secure);
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(204)
  async logout(
    @CurrentUserParam() user: CurrentUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.revokeSession(user.id, user.sessionId);
    clearAuthCookies(res, this.secure);
  }

  @Get('me')
  me(@CurrentUserParam() { sessionId: _, ...user }: CurrentUser): User {
    return user;
  }

  @Get('sessions')
  sessions(@CurrentUserParam() user: CurrentUser): Promise<Session[]> {
    return this.auth.listSessions(user);
  }

  @Delete('sessions/:id')
  @HttpCode(204)
  async revoke(
    @CurrentUserParam() user: CurrentUser,
    @Param('id', new UuidPipe()) id: string,
  ): Promise<void> {
    await this.auth.revokeSession(user.id, id);
  }
}
