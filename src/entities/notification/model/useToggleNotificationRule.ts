import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { notificationKeys } from "../api";

export const useToggleNotificationRule = () => {
    return useMutation({
        mutationFn: async ({ ruleId, enabled }: { ruleId: number; enabled: 0 | 1 }) => {
            const db = await getDb();
            await db.execute("UPDATE notification_rules SET enabled = $1 WHERE rule_id = $2", [
                enabled,
                ruleId,
            ]);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: notificationKeys.rules() });
        },
    });
};
