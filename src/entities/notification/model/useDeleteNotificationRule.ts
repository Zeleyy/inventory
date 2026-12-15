import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { notificationKeys } from "../api";

export const useDeleteNotificationRule = () => {
    return useMutation({
        mutationFn: async (ruleId: number) => {
            const db = await getDb();
            await db.execute("DELETE FROM notification_rules WHERE rule_id = $1", [ruleId]);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: notificationKeys.rules() });
        },
    });
};
