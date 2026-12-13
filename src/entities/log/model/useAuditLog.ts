import { getDb } from "@/shared/api";
import { mapRawLog } from "../lib";
import { auditLogKeys } from "../api";
import { useQuery } from "@tanstack/react-query";
import type { RawAuditLogRow } from "./types";

export const useAuditLog = (logId: number) => {
    return useQuery({
        queryKey: auditLogKeys.detail(logId),
        enabled: Number.isFinite(logId),
        queryFn: async () => {
            const db = await getDb();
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
                    WHERE log_id = $1
                `,
                [logId],
            );
            return rows[0] ? mapRawLog(rows[0]) : null;
        },
    });
};
