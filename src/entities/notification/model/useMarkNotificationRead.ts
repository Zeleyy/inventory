import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { notificationKeys } from "../api";

export const useMarkNotificationRead = () => {
    return useMutation({
        mutationFn: async (notificationId: number) => {
            const db = await getDb();
            const now = Date.now();
            await db.execute("UPDATE notifications SET read_at = $1 WHERE notification_id = $2", [
                now,
                notificationId,
            ]);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: notificationKeys.list() });
        },
    });
};
