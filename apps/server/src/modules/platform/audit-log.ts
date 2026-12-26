import { Injectable } from '@nestjs/common';
import type { Prisma } from '@choviet/db';
import type { Tx } from './database.js';

export interface AuditEntry {
  actorId: string;
  action: string;
  target: string;
  ip?: string;
  metadata?: Prisma.InputJsonObject;
}

@Injectable()
export class AuditLog {
  // Takes the caller's transaction so an action is never saved without its log entry.
  async record(tx: Tx, entry: AuditEntry): Promise<void> {
    await tx.auditLog.create({ data: entry });
  }
}
