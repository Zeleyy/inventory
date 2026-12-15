import { useMutation } from "@tanstack/react-query";
import { notificationKeys } from "../api";
import type { SaveNotificationRuleInput } from "./types";
import { getDb, queryClient } from "@/shared/api";

export const useSaveNotificationRule = () => {
    return useMutation({
        mutationFn: async ({
            ruleId,
            data,
        }: {
            ruleId?: number;
            data: SaveNotificationRuleInput;
        }) => {
            const db = await getDb();

            const users = await db.select<{ user_id: number }[]>(
                "SELECT user_id FROM users ORDER BY user_id ASC LIMIT 1",
            );
            const authorId = users[0]?.user_id;
            if (authorId === undefined) {
                throw new Error("В системе нет пользователей для поля created_by");
            }

            const condStr = data.condition_json ? JSON.stringify(data.condition_json) : null;
            let targetRuleId = ruleId;

            if (targetRuleId) {
                await db.execute(
                    `
                        UPDATE notification_rules
                        SET rule_name = $1,
                            event_type = $2,
                            condition_json = CASE WHEN $3 IS NOT NULL THEN jsonb($3) ELSE NULL END,
                            scope_type = $4,
                            scope_id = $5,
                            channel = $6,
                            enabled = $7
                        WHERE rule_id = $8
                    `,
                    [
                        data.rule_name.trim(),
                        data.event_type,
                        condStr,
                        data.scope_type,
                        data.scope_type === "all" ? null : data.scope_id,
                        data.channel,
                        data.enabled,
                        targetRuleId,
                    ],
                );

                await db.execute("DELETE FROM notification_rule_recipients WHERE rule_id = $1", [
                    targetRuleId,
                ]);
            } else {
                const res = await db.execute(
                    `
                        INSERT INTO notification_rules (
                            rule_name,
                            event_type,
                            condition_json,
                            scope_type,
                            scope_id,
                            channel,
                            enabled,
                            created_by
                        )
                        VALUES (
                            $1,
                            $2,
                            CASE WHEN $3 IS NOT NULL THEN jsonb($3) ELSE NULL END,
                            $4,
                            $5,
                            $6,
                            $7,
                            $8
                        )
                    `,
                    [
                        data.rule_name.trim(),
                        data.event_type,
                        condStr,
                        data.scope_type,
                        data.scope_type === "all" ? null : data.scope_id,
                        data.channel,
                        data.enabled,
                        authorId,
                    ],
                );
                targetRuleId = res.lastInsertId;
            }

            if (targetRuleId) {
                const recipients =
                    data.recipient_user_ids.length > 0 ? data.recipient_user_ids : [authorId];
                await Promise.all(
                    recipients.map((uid) =>
                        db.execute(
                            `
                                    INSERT INTO notification_rule_recipients (rule_id, recipient_type, recipient_id)
                                    VALUES ($1, 'user', $2)
                                `,
                            [targetRuleId, uid],
                        ),
                    ),
                );
            }
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: notificationKeys.rules() });
        },
    });
};
