import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { notificationKeys } from "../api";

export const useMarkAllNotificationsRead = () => {
    return useMutation({
        mutationFn: async () => {
            const db = await getDb();
            await db.execute("UPDATE notifications SET read_at = $1 WHERE read_at IS NULL", [
                Date.now(),
            ]);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: notificationKeys.list() });
        },
    });
};
