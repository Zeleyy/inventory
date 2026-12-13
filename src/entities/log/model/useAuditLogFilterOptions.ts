import { useQuery } from "@tanstack/react-query";
import { auditLogKeys } from "../api";
import { getDb } from "@/shared/api";

export const useAuditLogFilterOptions = () => {
    return useQuery({
        queryKey: auditLogKeys.meta(),
        queryFn: async () => {
            const db = await getDb();
            const events = await db.select<{ event_type: string }[]>(
                "SELECT DISTINCT event_type FROM audit_log ORDER BY event_type ASC",
            );
            const entities = await db.select<{ entity_type: string }[]>(
                "SELECT DISTINCT entity_type FROM audit_log WHERE entity_type IS NOT NULL ORDER BY entity_type ASC",
            );
            return {
                eventTypes: events.map((e) => e.event_type),
                entityTypes: entities.map((e) => e.entity_type),
            };
        },
    });
};
