import type { getDb } from "@/shared/api";

export const recalculateDocumentTotal = async (
    db: Awaited<ReturnType<typeof getDb>>,
    documentId: number,
) => {
    await db.execute(
        `
            UPDATE documents
            SET total_amount = MAX(
                0,
                COALESCE((SELECT SUM(total) FROM document_items WHERE document_id = $1), 0) - discount_amount
            )
            WHERE document_id = $1
        `,
        [documentId],
    );
};
