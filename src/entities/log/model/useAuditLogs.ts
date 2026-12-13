import { useQuery } from "@tanstack/react-query";
import { auditLogKeys } from "../api/keys";
import { getDb } from "@/shared/api";
import type { AuditLogFilters, RawAuditLogRow } from "./types";
import { mapRawLog } from "../lib";

export const useAuditLogs = (filters: AuditLogFilters) => {
    return useQuery({
        queryKey: auditLogKeys.list(filters),
        queryFn: async () => {
            const db = await getDb();

            const conditions: string[] = [];
            const params: unknown[] = [];

            if (filters.userId?.trim()) {
                params.push(`%${filters.userId.trim()}%`);
                conditions.push(`user_id LIKE $${params.length}`);
            }

            if (filters.eventType && filters.eventType !== "all") {
                params.push(filters.eventType);
                conditions.push(`event_type = $${params.length}`);
            }

            if (filters.entityType && filters.entityType !== "all") {
                params.push(filters.entityType);
                conditions.push(`entity_type = $${params.length}`);
            }

            if (filters.dateFrom) {
                const startMs = new Date(`${filters.dateFrom}T00:00:00.000Z`).getTime();
                if (!Number.isNaN(startMs)) {
                    params.push(startMs);
                    conditions.push(`timestamp >= $${params.length}`);
                }
            }

            if (filters.dateTo) {
                const endMs = new Date(`${filters.dateTo}T23:59:59.999Z`).getTime();
                if (!Number.isNaN(endMs)) {
                    params.push(endMs);
                    conditions.push(`timestamp <= $${params.length}`);
                }
            }

            if (filters.search?.trim()) {
                params.push(`%${filters.search.trim()}%`);
                const idx = params.length;
                conditions.push(`(
                    event_type LIKE $${idx}
                    OR COALESCE(user_id, '') LIKE $${idx}
                    OR COALESCE(entity_type, '') LIKE $${idx}
                    OR COALESCE(entity_id, '') LIKE $${idx}
                    OR COALESCE(json(old_values), '') LIKE $${idx}
                    OR COALESCE(json(new_values), '') LIKE $${idx}
                    OR COALESCE(json(additional_info), '') LIKE $${idx}
                )`);
            }

            const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

            const rows = await db.select<RawAuditLogRow[]>(
                `
                    SELECT
                        log_id,
                        timestamp,
                        event_type,
                        user_id,
                        user_ip,
                        workstation_id,
                        entity_type,
                        entity_id,
                        action,
                        json(old_values) AS old_values,
                        json(new_values) AS new_values,
                        json(additional_info) AS additional_info
                    FROM audit_log
                    ${whereClause}
                    ORDER BY timestamp DESC
                    LIMIT 500
                `,
                params,
            );

            return rows.map(mapRawLog);
        },
    });
};
