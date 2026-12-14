import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { documentKeys } from "../api";
import type { UpdateDocumentInput } from "./types";

export const useUpdateDocument = () => {
    return useMutation({
        mutationFn: async ({
            documentId,
            update,
        }: {
            documentId: number;
            update: UpdateDocumentInput;
        }) => {
            const db = await getDb();

            if (update.discount_amount < 0) {
                throw new Error("Общая скидка не может быть отрицательной");
            }

            const oldRows = await db.select<
                {
                    doc_type: string;
                    status: string;
                    warehouse_id: number | null;
                    supplier_id: number | null;
                    discount_amount: number;
                    manager_id: number | null;
                    due_date: number | null;
                }[]
            >(
                `
                    SELECT doc_type, status, warehouse_id, supplier_id, discount_amount, manager_id, due_date
                    FROM documents
                    WHERE document_id = $1
                `,
                [documentId],
            );

            const oldDoc = oldRows[0];
            if (!oldDoc) {
                throw new Error("Документ не найден");
            }
            if (oldDoc.status !== "draft") {
                throw new Error("Редактировать можно только черновик документа");
            }

            const itemsSumRows = await db.select<{ sum: number }[]>(
                "SELECT COALESCE(SUM(total), 0) AS sum FROM document_items WHERE document_id = $1",
                [documentId],
            );
            const itemsSum = itemsSumRows[0]?.sum ?? 0;
            const totalAmount = Math.max(0, itemsSum - update.discount_amount);

            await db.execute(
                `
                    UPDATE documents
                    SET doc_type = $1,
                        status = $2,
                        warehouse_id = $3,
                        supplier_id = $4,
                        discount_amount = $5,
                        total_amount = $6,
                        manager_id = $7,
                        due_date = $8
                    WHERE document_id = $9
                `,
                [
                    update.doc_type,
                    update.status,
                    update.warehouse_id,
                    update.supplier_id,
                    update.discount_amount,
                    totalAmount,
                    update.manager_id,
                    update.due_date,
                    documentId,
                ],
            );

            await db.execute(
                `
                    INSERT INTO audit_log (
                        event_type,
                        entity_type,
                        entity_id,
                        action,
                        old_values,
                        new_values
                    )
                    VALUES ($1, 'document', $2, 'update', jsonb($3), jsonb($4))
                `,
                [
                    `document_${update.doc_type}_update`,
                    String(documentId),
                    JSON.stringify(oldDoc),
                    JSON.stringify({ ...update, total_amount: totalAmount }),
                ],
            );
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: documentKeys.all });
        },
    });
};
