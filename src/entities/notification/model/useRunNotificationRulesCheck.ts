import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import type { RuleEventType } from "./types";
import { notificationKeys } from "../api";

export const useRunNotificationRulesCheck = () => {
    return useMutation({
        mutationFn: async () => {
            const db = await getDb();
            const rules = await db.select<
                {
                    rule_id: number;
                    rule_name: string;
                    event_type: RuleEventType;
                    condition_json: string | null;
                    scope_type: string | null;
                    scope_id: number | null;
                    channel: string;
                    created_by: number;
                }[]
            >(
                `
                    SELECT
                        rule_id,
                        rule_name,
                        event_type,
                        json(condition_json) AS condition_json,
                        scope_type,
                        scope_id,
                        channel,
                        created_by
                    FROM notification_rules
                    WHERE enabled = 1
                `,
            );

            let createdCount = 0;

            const createNotif = async (params: {
                ruleId: number;
                channel: string;
                createdBy: number;
                type: string;
                severity: "info" | "warning" | "critical";
                title: string;
                message: string;
                entityType: string;
                entityId: string;
            }) => {
                const dup = await db.select<{ count: number }[]>(
                    `
                        SELECT COUNT(*) as count
                        FROM notifications
                        WHERE rule_id = $1
                          AND entity_type = $2
                          AND entity_id = $3
                          AND read_at IS NULL
                    `,
                    [params.ruleId, params.entityType, params.entityId],
                );
                if ((dup[0]?.count ?? 0) > 0) return;

                const recRows = await db.select<{ recipient_id: number }[]>(
                    "SELECT recipient_id FROM notification_rule_recipients WHERE rule_id = $1 AND recipient_type = 'user'",
                    [params.ruleId],
                );
                const userIds =
                    recRows.length > 0 ? recRows.map((r) => r.recipient_id) : [params.createdBy];

                for (const uid of userIds) {
                    const res = await db.execute(
                        `
                            INSERT INTO notifications (
                                rule_id,
                                type,
                                severity,
                                title,
                                message,
                                entity_type,
                                entity_id,
                                user_id
                            )
                            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                        `,
                        [
                            params.ruleId,
                            params.type,
                            params.severity,
                            params.title,
                            params.message,
                            params.entityType,
                            params.entityId,
                            uid,
                        ],
                    );

                    if (res.lastInsertId) {
                        await db.execute(
                            `
                                INSERT INTO notification_deliveries (notification_id, channel, status, sent_at)
                                VALUES ($1, $2, 'sent', $3)
                            `,
                            [res.lastInsertId, params.channel, Date.now()],
                        );
                        createdCount++;
                    }
                }
            };

            for (const rule of rules) {
                const cond = rule.condition_json ? JSON.parse(rule.condition_json) : {};

                if (rule.event_type === "low_stock") {
                    const lowProducts = await db.select<
                        {
                            product_id: number;
                            sku: string;
                            product_name: string;
                            unit: string;
                            min_stock: number;
                            qty: number;
                        }[]
                    >(
                        `
                            SELECT
                                p.product_id,
                                p.sku,
                                p.product_name,
                                p.unit,
                                p.min_stock,
                                COALESCE(SUM(st.quantity), 0) AS qty
                            FROM products p
                            LEFT JOIN stocks st ON st.product_id = p.product_id
                                ${rule.scope_type === "warehouse" && rule.scope_id ? `AND st.warehouse_id = ${Number(rule.scope_id)}` : ""}
                            WHERE 1=1
                                ${rule.scope_type === "category" && rule.scope_id ? `AND p.category_id = ${Number(rule.scope_id)}` : ""}
                                ${rule.scope_type === "product" && rule.scope_id ? `AND p.product_id = ${Number(rule.scope_id)}` : ""}
                            GROUP BY p.product_id
                            HAVING qty < p.min_stock
                        `,
                    );

                    for (const p of lowProducts) {
                        await createNotif({
                            ruleId: rule.rule_id,
                            channel: rule.channel,
                            createdBy: rule.created_by,
                            type: rule.rule_name,
                            severity: p.qty === 0 ? "critical" : "warning",
                            title: `Низкий остаток: ${p.product_name}`,
                            message: `${p.product_name} (${p.sku}): осталось ${p.qty} ${p.unit}. при минимуме ${p.min_stock} ${p.unit}.`,
                            entityType: "product",
                            entityId: String(p.product_id),
                        });
                    }
                } else if (rule.event_type === "expiring_batch") {
                    const days = Number(cond.days ?? 7);
                    const deadlineMs = Date.now() + days * 24 * 60 * 60 * 1000;

                    const batches = await db.select<
                        {
                            batch_id: number;
                            product_id: number;
                            product_name: string;
                            batch_number: string | null;
                            expiry_date: number;
                        }[]
                    >(
                        `
                            SELECT b.batch_id, b.product_id, p.product_name, b.batch_number, b.expiry_date
                            FROM product_batches b
                            JOIN products p ON p.product_id = b.product_id
                            WHERE b.quantity > 0
                              AND b.expiry_date IS NOT NULL
                              AND b.expiry_date <= $1
                              ${rule.scope_type === "warehouse" && rule.scope_id ? `AND b.warehouse_id = ${Number(rule.scope_id)}` : ""}
                              ${rule.scope_type === "product" && rule.scope_id ? `AND b.product_id = ${Number(rule.scope_id)}` : ""}
                        `,
                        [deadlineMs],
                    );

                    for (const b of batches) {
                        await createNotif({
                            ruleId: rule.rule_id,
                            channel: rule.channel,
                            createdBy: rule.created_by,
                            type: rule.rule_name,
                            severity: "warning",
                            title: `Истекает срок годности: ${b.product_name}`,
                            message: `Партия ${b.batch_number || `#${b.batch_id}`} товара «${b.product_name}» истекает ${new Date(b.expiry_date).toLocaleDateString("ru-RU")}.`,
                            entityType: "product",
                            entityId: String(b.product_id),
                        });
                    }
                } else if (rule.event_type === "overdue_document") {
                    const overdueDocs = await db.select<
                        { document_id: number; doc_type: string; total_amount: number }[]
                    >(
                        `
                            SELECT document_id, doc_type, total_amount
                            FROM documents
                            WHERE status = 'overdue'
                               OR (due_date IS NOT NULL AND due_date < $1 AND status NOT IN ('paid', 'cancelled'))
                        `,
                        [Date.now()],
                    );

                    for (const d of overdueDocs) {
                        await createNotif({
                            ruleId: rule.rule_id,
                            channel: rule.channel,
                            createdBy: rule.created_by,
                            type: rule.rule_name,
                            severity: "critical",
                            title: `Просрочен документ #${d.document_id}`,
                            message: `Документ #${d.document_id} на сумму ${d.total_amount.toLocaleString()} ₽ просрочен.`,
                            entityType: "document",
                            entityId: String(d.document_id),
                        });
                    }
                } else if (rule.event_type === "large_document") {
                    const threshold = Number(cond.min_amount ?? 100000);
                    const largeDocs = await db.select<
                        { document_id: number; total_amount: number }[]
                    >(
                        `
                            SELECT document_id, total_amount
                            FROM documents
                            WHERE status IN ('posted', 'paid')
                              AND total_amount >= $1
                        `,
                        [threshold],
                    );

                    for (const d of largeDocs) {
                        await createNotif({
                            ruleId: rule.rule_id,
                            channel: rule.channel,
                            createdBy: rule.created_by,
                            type: rule.rule_name,
                            severity: "info",
                            title: `Крупный документ #${d.document_id}`,
                            message: `Проведён документ #${d.document_id} на сумму ${d.total_amount.toLocaleString()} ₽ (порог ${threshold.toLocaleString()} ₽).`,
                            entityType: "document",
                            entityId: String(d.document_id),
                        });
                    }
                }
            }

            return createdCount;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: notificationKeys.list() });
        },
    });
};
