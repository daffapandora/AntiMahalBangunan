// lib/audit.ts
// Audit trail system — logs every data mutation to audit_logs table

import { prisma } from "./db";
import { AuditAction, Prisma } from "@prisma/client";

interface AuditLogParams {
    userId: number | null;
    action: AuditAction;
    tableName: string;
    recordId?: string | number | null;
    oldData?: Record<string, unknown> | null;
    newData?: Record<string, unknown> | null;
    ipAddress?: string | null;
}

/**
 * Create an audit log entry
 */
export async function createAuditLog(params: AuditLogParams): Promise<void> {
    try {
        await prisma.auditLog.create({
            data: {
                userId: params.userId,
                action: params.action,
                tableName: params.tableName,
                recordId: params.recordId?.toString() ?? null,
                oldData: params.oldData as Prisma.InputJsonValue | undefined,
                newData: params.newData as Prisma.InputJsonValue | undefined,
                ipAddress: params.ipAddress ?? null,
            },
        });
    } catch (error) {
        // Audit logging should NEVER break the main operation
        console.error("[AUDIT] Failed to create audit log:", error);
    }
}

/**
 * Helper to extract IP from Next.js request headers
 */
export function getClientIP(headers: Headers): string {
    return (
        headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        headers.get("x-real-ip") ??
        "unknown"
    );
}

/**
 * Compute diff between old and new data (only changed fields)
 */
export function computeDiff(
    oldData: Record<string, unknown>,
    newData: Record<string, unknown>
): { old: Record<string, unknown>; new: Record<string, unknown> } {
    const oldDiff: Record<string, unknown> = {};
    const newDiff: Record<string, unknown> = {};

    for (const key of Object.keys(newData)) {
        if (JSON.stringify(oldData[key]) !== JSON.stringify(newData[key])) {
            oldDiff[key] = oldData[key];
            newDiff[key] = newData[key];
        }
    }

    return { old: oldDiff, new: newDiff };
}
