import { useQuery } from "@tanstack/react-query";
import { notificationKeys } from "../api";
import { getDb } from "@/shared/api";
import type { NotificationItem } from "./types";

export const useNotifications = () => {
    return useQuery({
        queryKey: notificationKeys.list(),
        queryFn: async () => {
            const db = await getDb();
            return await db.select<NotificationItem[]>(
                `
                    SELECT
                        notification_id,
                        rule_id,
                        type,
                        severity,
                        title,
                        message,
                        entity_type,
                        entity_id,
                        user_id,
                        created_at,
                        read_at
                    FROM notifications
                    ORDER BY created_at DESC
                    LIMIT 200
                `,
            );
        },
    });
};
