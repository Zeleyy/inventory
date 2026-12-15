import { useMutation } from "@tanstack/react-query";
import type { DocumentItemInput } from "./types";
import { getDb, queryClient } from "@/shared/api";
import { documentKeys, recalculateDocumentTotal } from "../api";

export const useAddDocumentItem = () => {
    return useMutation({
        mutationFn: async ({
            documentId,
            item,
        }: {
            documentId: number;
            item: DocumentItemInput;
        }) => {
            const db = await getDb();

            const docRows = await db.select<{ status: string }[]>(
                "SELECT status FROM documents WHERE document_id = $1",
                [documentId],
            );
            if (!docRows[0]) throw new Error("Документ не найден");
            if (docRows[0].status !== "draft") {
                throw new Error("Добавлять товары можно только в черновик документа");
            }

            const existing = await db.select<{ document_item_id: number }[]>(
                "SELECT document_item_id FROM document_items WHERE document_id = $1 AND product_id = $2",
                [documentId, item.product_id],
            );

            if (existing[0]) {
                await db.execute(
                    `
                        UPDATE document_items
                        SET quantity = quantity + $1,
                            price = $2,
                            discount = discount + $3
                        WHERE document_item_id = $4
                    `,
                    [item.quantity, item.price, item.discount, existing[0].document_item_id],
                );
            } else {
                await db.execute(
                    `
                        INSERT INTO document_items (document_id, product_id, quantity, price, cost, discount)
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
                );
            }

            await recalculateDocumentTotal(db, documentId);
        },
        onSuccess: async (_, { documentId }) => {
            await queryClient.invalidateQueries({ queryKey: documentKeys.detail(documentId) });
            await queryClient.invalidateQueries({ queryKey: documentKeys.lists() });
        },
    });
};
