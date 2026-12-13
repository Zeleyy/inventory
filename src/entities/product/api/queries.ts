import { getDb } from "@/shared/api";

export const writeProductAudit = async (
    action: "create" | "update" | "delete",
    productId: number | string,
    oldValues: Record<string, unknown> | null,
    newValues: Record<string, unknown> | null,
    additionalInfo?: Record<string, unknown>,
    userId?: number,
) => {
    const db = await getDb();
    await db.execute(
        `
            INSERT INTO audit_log (
                event_type,
                entity_type,
                entity_id,
                action,
                old_values,
                new_values,
                additional_info,
                user_id
            )
            VALUES (
                $1,
                'product',
                $2,
                $3,
                CASE WHEN $4 IS NOT NULL THEN jsonb($4) ELSE NULL END,
                CASE WHEN $5 IS NOT NULL THEN jsonb($5) ELSE NULL END,
                CASE WHEN $6 IS NOT NULL THEN jsonb($6) ELSE NULL END,
                $7
            )
        `,
        [
            `product_${action}`,
            String(productId),
            action,
            oldValues ? JSON.stringify(oldValues) : null,
            newValues ? JSON.stringify(newValues) : null,
            additionalInfo ? JSON.stringify(additionalInfo) : null,
            userId !== undefined ? String(userId) : null,
        ],
    );
};
