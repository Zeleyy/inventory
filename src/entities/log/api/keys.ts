import type { AuditLogFilters } from "../model";

export const auditLogKeys = {
    all: ["audit_logs"] as const,

    lists: () => [...auditLogKeys.all, "list"] as const,
    list: (filters: AuditLogFilters) => [...auditLogKeys.lists(), filters] as const,

    details: () => [...auditLogKeys.all, "detail"] as const,
    detail: (id: number) => [...auditLogKeys.details(), id] as const,

    meta: () => [...auditLogKeys.all, "meta"] as const,
};
