import type { AuditLogRow, RawAuditLogRow } from "../model";

export function parseJsonField(raw: string | null): Record<string, unknown> | null {
    if (!raw) return null;
    try {
        return JSON.parse(raw) as Record<string, unknown>;
    } catch {
        return null;
    }
}

export function mapRawLog(row: RawAuditLogRow): AuditLogRow {
    return {
        ...row,
        old_values: parseJsonField(row.old_values),
        new_values: parseJsonField(row.new_values),
        additional_info: parseJsonField(row.additional_info),
    };
}
