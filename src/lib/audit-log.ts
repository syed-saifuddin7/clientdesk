import type { PoolClient } from "pg";
import { pool } from "@/lib/database";

type AuditLogEvent = {
  userId: string;
  action: string;
  entityType: string;
  entityId?: number | null;
  description: string;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  metadata?: Record<string, unknown>;
};

export async function logAuditEvent(
  event: AuditLogEvent,
  db: typeof pool | PoolClient = pool
) {
  await db.query(
    `INSERT INTO audit_logs (
      user_id,
      action,
      entity_type,
      entity_id,
      description,
      old_values,
      new_values,
      metadata
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      event.userId,
      event.action,
      event.entityType,
      event.entityId ?? null,
      event.description,
      event.oldValues ? JSON.stringify(event.oldValues) : null,
      event.newValues ? JSON.stringify(event.newValues) : null,
      JSON.stringify(event.metadata ?? {}),
    ]
  );
}