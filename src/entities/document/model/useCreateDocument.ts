import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import type { CreateDocumentInput } from "./types";
import { documentKeys } from "../api";

export const useCreateDocument = () => {
    return useMutation({
        mutationFn: async (data: CreateDocumentInput) => {
            const db = await getDb();

            if (data.items.length === 0) {
                throw new Error("Добавьте хотя бы одну позицию в документ");
            }

            let authorId = data.created_by;
            if (!authorId) {
                const users = await db.select<{ user_id: number }[]>(
                    "SELECT user_id FROM users ORDER BY user_id ASC LIMIT 1",
                );
                if (!users[0]) {
                    throw new Error("В системе нет ни одного пользователя для поля created_by");
                }
                authorId = users[0].user_id;
            }

            const itemsSum = data.items.reduce(
                (acc, item) => acc + Math.max(0, item.quantity * item.price - item.discount),
                0,
            );
            const totalAmount = Math.max(0, itemsSum - data.discount_amount);

            const docRes = await db.execute(
                `
                    INSERT INTO documents (
                        doc_type,
                        status,
                        warehouse_id,
                        supplier_id,
                        total_amount,
                        discount_amount,
                        manager_id,
                        due_date,
                        created_by
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                `,
                [
                    data.doc_type,
                    data.status,
                    data.warehouse_id,
                    data.supplier_id,
                    totalAmount,
                    data.discount_amount,
                    data.manager_id,
                    data.due_date,
                    authorId,
                ],
            );

            const documentId = docRes.lastInsertId;
            if (!documentId) {
                throw new Error("Не удалось получить ID созданного документа");
            }

            await Promise.all(
                data.items.map((item) =>
                    db.execute(
                        `
                        INSERT INTO document_items (
                            document_id,
                            product_id,
                            quantity,
                            price,
                            cost,
                            discount
                        )
                        VALUES ($1, $2, $3, $4, $5, $6)
                    `,
                        [
                            documentId,
                            item.product_id,
                            item.quantity,
                            item.price,
                            item.cost,
                            item.discount,
                        ],
                    ),
                ),
            );

            await db.execute(
                `
                    INSERT INTO audit_log (
                        event_type,
                        user_id,
                        entity_type,
                        entity_id,
                        action,
                        new_values
                    )
                    VALUES ($1, $2, 'document', $3, 'create', jsonb($4))
                `,
                [
                    `document_${data.doc_type}_create`,
                    String(authorId),
                    String(documentId),
                    JSON.stringify({
                        doc_type: data.doc_type,
                        status: data.status,
                        total_amount: totalAmount,
                        items_count: data.items.length,
                    }),
                ],
            );

            return documentId;
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: documentKeys.lists() });
        },
    });
};
