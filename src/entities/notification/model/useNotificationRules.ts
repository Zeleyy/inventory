import { useQuery } from "@tanstack/react-query";
import { notificationKeys } from "../api";
import { getDb } from "@/shared/api";
import type { NotificationRule, RuleEventType } from "./types";

export const useNotificationRules = () => {
    return useQuery({
        queryKey: notificationKeys.rules(),
        queryFn: async (): Promise<NotificationRule[]> => {
            const db = await getDb();

            interface RawRuleRow {
                rule_id: number;
                rule_name: string;
                event_type: RuleEventType;
                condition_json: string | null;
                scope_type: NotificationRule["scope_type"];
                scope_id: number | null;
                channel: NotificationRule["channel"];
                enabled: 0 | 1;
                created_by: number;
                created_at: number;
                category_name: string | null;
                warehouse_name: string | null;
                product_name: string | null;
            }

            const rows = await db.select<RawRuleRow[]>(
                `
                    SELECT
                        r.rule_id,
                        r.rule_name,
                        r.event_type,
                        json(r.condition_json) AS condition_json,
                        r.scope_type,
                        r.scope_id,
                        r.channel,
                        r.enabled,
                        r.created_by,
                        r.created_at,
                        c.category_name,
                        w.warehouse_name,
                        p.product_name
                    FROM notification_rules r
                    LEFT JOIN categories c ON r.scope_type = 'category' AND c.category_id = r.scope_id
                    LEFT JOIN warehouses w ON r.scope_type = 'warehouse' AND w.warehouse_id = r.scope_id
                    LEFT JOIN products p ON r.scope_type = 'product' AND p.product_id = r.scope_id
                    ORDER BY r.rule_id ASC
                `,
            );

            const recRows = await db.select<
                {
                    rule_id: number;
                    recipient_type: "user" | "role";
                    recipient_id: number;
                    user_label: string | null;
                }[]
            >(
                `
                    SELECT
                        rr.rule_id,
                        rr.recipient_type,
                        rr.recipient_id,
                        COALESCE(u.full_name, u.login) AS user_label
                    FROM notification_rule_recipients rr
                    LEFT JOIN users u ON rr.recipient_type = 'user' AND u.user_id = rr.recipient_id
                `,
            );

            return rows.map((r) => {
                let parsedCondition: Record<string, unknown> | null = null;
                if (r.condition_json) {
                    try {
                        parsedCondition = JSON.parse(r.condition_json);
                    } catch {
                        parsedCondition = null;
                    }
                }

                let scopeLabel = "Вся система";
                if (r.scope_type === "category") {
                    scopeLabel = `Категория: ${r.category_name ?? `#${r.scope_id}`}`;
                } else if (r.scope_type === "warehouse") {
                    scopeLabel = `Склад: ${r.warehouse_name ?? `#${r.scope_id}`}`;
                } else if (r.scope_type === "product") {
                    scopeLabel = `Товар: ${r.product_name ?? `#${r.scope_id}`}`;
                }

                const recipients = recRows
                    .filter((rec) => rec.rule_id === r.rule_id)
                    .map((rec) => ({
                        recipient_type: rec.recipient_type,
                        recipient_id: rec.recipient_id,
                        label:
                            rec.recipient_type === "user"
                                ? rec.user_label || `User #${rec.recipient_id}`
                                : `Роль #${rec.recipient_id}`,
                    }));

                return {
                    rule_id: r.rule_id,
                    rule_name: r.rule_name,
                    event_type: r.event_type,
                    condition_json: parsedCondition,
                    scope_type: r.scope_type,
                    scope_id: r.scope_id,
                    scope_label: scopeLabel,
                    channel: r.channel,
                    enabled: r.enabled,
                    created_by: r.created_by,
                    created_at: r.created_at,
                    recipients,
                };
            });
        },
    });
};
