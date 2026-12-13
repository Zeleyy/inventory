export type AuditAction = "create" | "update" | "delete" | "view" | "approve";

export interface AuditLogRow {
    log_id: number;
    timestamp: number;
    event_type: string;
    user_id: string | null;
    user_ip: string | null;
    workstation_id: string | null;
    entity_type: string | null;
    entity_id: string | null;
    action: AuditAction | null;
    old_values: Record<string, unknown> | null;
    new_values: Record<string, unknown> | null;
    additional_info: Record<string, unknown> | null;
}

export interface AuditLogFilters {
    search?: string;
    userId?: string;
    eventType?: string;
    entityType?: string;
    dateFrom?: string;
    dateTo?: string;
}

export interface RawAuditLogRow extends Omit<
    AuditLogRow,
    "old_values" | "new_values" | "additional_info"
> {
    old_values: string | null;
    new_values: string | null;
    additional_info: string | null;
}
