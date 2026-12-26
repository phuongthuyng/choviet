import type { LoginInput, PlatformRole, RegisterInput, Session, User } from '@choviet/contracts';
import { Injectable } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { AppError, Database, isUniqueViolation, notFound } from '../platform/index.js';
import { REFRESH_TTL_SECONDS, Tokens, hashRefreshSecret, newRefreshSecret } from './tokens.js';

export interface IssuedTokens {
  access: string;
  refresh: string;
  csrf: string;
}

export interface CurrentUser extends User {
  sessionId: string;
}

const userFields = { id: true, email: true, fullName: true, platformRole: true } as const;

const unauthenticated = () => new AppError(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập');

function toUser(row: {
  id: string;
  email: string;
  fullName: string;
  platformRole: string | null;
}): User {
  return { ...row, platformRole: row.platformRole as PlatformRole | null };
}

@Injectable()
export class AuthService {
  // Verified when the email is unknown, so response time does not reveal which emails exist.
  private readonly dummyHash = hash(newRefreshSecret());

  constructor(
    private readonly db: Database,
    private readonly tokens: Tokens,
  ) {}

  async register(input: RegisterInput, device: string) {
    const passwordHash = await hash(input.password);
    try {
      const user = await this.db.client.user.create({
        data: { email: input.email, fullName: input.fullName, passwordHash },
        select: userFields,
      });
      return { user: toUser(user), tokens: await this.startSession(user.id, device) };
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new AppError(409, 'EMAIL_TAKEN', 'Email này đã có tài khoản');
      }
      throw error;
    }
  }

  async login(input: LoginInput, device: string) {
    const row = await this.db.client.user.findUnique({
      where: { email: input.email },
      select: { ...userFields, passwordHash: true },
    });
    const matches = await verify(row?.passwordHash ?? (await this.dummyHash), input.password);
    if (!row || !matches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng');
    }
    const { passwordHash: _, ...user } = row;
    return { user: toUser(user), tokens: await this.startSession(user.id, device) };
  }

  async authenticate(accessToken: string): Promise<CurrentUser | undefined> {
    const sessionId = await this.tokens.readAccess(accessToken);
    if (!sessionId) return undefined;
    const session = await this.db.client.session.findFirst({
      where: { id: sessionId, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true, user: { select: userFields } },
    });
    return session ? { ...toUser(session.user), sessionId: session.id } : undefined;
  }

  async refresh(refreshToken: string | undefined): Promise<IssuedTokens> {
    const [sessionId, secret] = refreshToken?.split('.') ?? [];
    if (!sessionId || !secret) throw unauthenticated();

    const nextSecret = newRefreshSecret();
    const now = new Date();
    const live = { id: sessionId, revokedAt: null, expiresAt: { gt: now } };
    const rotated = await this.db.client.session.updateMany({
      where: { ...live, refreshHash: hashRefreshSecret(secret) },
      data: { refreshHash: hashRefreshSecret(nextSecret), lastUsedAt: now },
    });
    if (rotated.count === 0) {
      // A live session with a different secret means this token was already used once: treat as stolen.
      await this.db.client.session.updateMany({ where: live, data: { revokedAt: now } });
      throw unauthenticated();
    }
    return this.issue(sessionId, nextSecret);
  }

  async listSessions(current: CurrentUser): Promise<Session[]> {
    const rows = await this.db.client.session.findMany({
      where: { userId: current.id, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { lastUsedAt: 'desc' },
    });
    return rows.map((row) => ({
      id: row.id,
      device: row.device,
      createdAt: row.createdAt.toISOString(),
      lastUsedAt: row.lastUsedAt.toISOString(),
      current: row.id === current.sessionId,
    }));
  }

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const revoked = await this.db.client.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (revoked.count === 0) throw notFound();
  }

  private async startSession(userId: string, device: string): Promise<IssuedTokens> {
    const secret = newRefreshSecret();
    const session = await this.db.client.session.create({
      data: {
        userId,
        device,
        refreshHash: hashRefreshSecret(secret),
        expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
      },
    });
    return this.issue(session.id, secret);
  }

  private async issue(sessionId: string, secret: string): Promise<IssuedTokens> {
    return {
      access: await this.tokens.signAccess(sessionId),
      refresh: `${sessionId}.${secret}`,
      csrf: this.tokens.csrfFor(sessionId),
    };
  }
}
