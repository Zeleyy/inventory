import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import type { DocumentDetail, DocumentItemDetail } from "./types";
import { documentKeys } from "../api";
import { stockKeys } from "@/entities/stock";
import { productKeys } from "@/entities/product";
import { movementsKeys } from "@/entities/movement";

export const usePostDocument = () => {
    return useMutation({
        mutationFn: async (documentId: number) => {
            const db = await getDb();

            const docs = await db.select<Omit<DocumentDetail, "items">[]>(
                "SELECT * FROM documents WHERE document_id = $1",
                [documentId],
            );
            const doc = docs[0];
            if (!doc) throw new Error("Документ не найден");
            if (doc.status !== "draft") {
                throw new Error("Документ уже проведён или отменён");
            }
            if (!doc.warehouse_id) {
                throw new Error("У документа не указан склад — проведение невозможно");
            }

            const items = await db.select<DocumentItemDetail[]>(
                `
                    SELECT di.*, p.product_name
                    FROM document_items di
                    JOIN products p ON p.product_id = di.product_id
                    WHERE di.document_id = $1
                `,
                [documentId],
            );
            if (items.length === 0) {
                throw new Error("Нельзя провести пустой документ без товаров");
            }

            const affectsStock = doc.doc_type !== "order";
            const isIncoming = doc.doc_type === "receipt" || doc.doc_type === "return";
            const movementType = isIncoming ? "receipt" : "issue";

            const prefixMap: Record<string, string> = {
                receipt: "ПН",
                issue: "РН",
                sale: "РЛ",
                return: "ВЗ",
                order: "ЗП",
            };
            const docNumber = `${prefixMap[doc.doc_type] ?? "ДОК"}-${String(documentId).padStart(4, "0")}`;

            if (affectsStock) {
                if (!isIncoming) {
                    for (const item of items) {
                        const stockRows = await db.select<{ quantity: number }[]>(
                            "SELECT quantity FROM stocks WHERE product_id = $1 AND warehouse_id = $2",
                            [item.product_id, doc.warehouse_id],
                        );
                        const available = stockRows[0]?.quantity ?? 0;
                        if (available < item.quantity) {
                            throw new Error(
                                `Недостаточно товара "${item.product_name}" на складе (доступно: ${available}, требуется: ${item.quantity})`,
                            );
                        }
                    }
                }

                for (const item of items) {
                    await db.execute(
                        `
                            INSERT INTO stock_movements (
                                product_id,
                                warehouse_id,
                                operation_type,
                                quantity,
                                document_id,
                                document_number,
                                supplier_id,
                                reason
                            )
                            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                        `,
                        [
                            item.product_id,
                            doc.warehouse_id,
                            movementType,
                            item.quantity,
                            documentId,
                            docNumber,
                            isIncoming ? doc.supplier_id : null,
                            `Проведение документа ${docNumber}`,
                        ],
                    );

                    if (isIncoming) {
                        await db.execute(
                            `
                                INSERT INTO stocks (product_id, warehouse_id, quantity)
                                VALUES ($1, $2, $3)
                                ON CONFLICT(product_id, warehouse_id)
                                DO UPDATE SET quantity = quantity + excluded.quantity
                            `,
                            [item.product_id, doc.warehouse_id, item.quantity],
                        );
                    } else {
                        await db.execute(
                            `
                                UPDATE stocks
                                SET quantity = quantity - $1
                                WHERE product_id = $2 AND warehouse_id = $3
                            `,
                            [item.quantity, item.product_id, doc.warehouse_id],
                        );
                    }
                }
            }

            await db.execute("UPDATE documents SET status = 'posted' WHERE document_id = $1", [
                documentId,
            ]);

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
                    VALUES ($1, 'document', $2, 'approve', jsonb($3), jsonb($4))
                `,
                [
                    `document_${doc.doc_type}_post`,
                    String(documentId),
                    JSON.stringify({ status: doc.status }),
                    JSON.stringify({ status: "posted", doc_number: docNumber }),
                ],
            );
        },
        onSuccess: async (_, documentId) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: documentKeys.detail(documentId) }),
                queryClient.invalidateQueries({ queryKey: documentKeys.lists() }),
                queryClient.invalidateQueries({ queryKey: movementsKeys.all }),
                queryClient.invalidateQueries({ queryKey: stockKeys.all }),
                queryClient.invalidateQueries({ queryKey: productKeys.all }),
            ]);
        },
    });
};
