import { useQuery } from "@tanstack/react-query";
import { documentKeys } from "../api";
import { getDb } from "@/shared/api";
import type { DocumentDetail, DocumentItemDetail } from "./types";

export const useDocument = (documentId: number) => {
    return useQuery({
        queryKey: documentKeys.detail(documentId),
        enabled: Number.isFinite(documentId),
        queryFn: async () => {
            const db = await getDb();
            const rows = await db.select<Omit<DocumentDetail, "items">[]>(
                `
                    SELECT
                        d.document_id,
                        d.doc_type,
                        d.status,
                        d.doc_date,
                        d.warehouse_id,
                        w.warehouse_name,
                        d.supplier_id,
                        s.company_name,
                        d.total_amount,
                        d.discount_amount,
                        d.manager_id,
                        COALESCE(u.full_name, u.login) AS manager_name,
                        d.due_date,
                        d.created_by
                    FROM documents d
                    LEFT JOIN warehouses w ON w.warehouse_id = d.warehouse_id
                    LEFT JOIN suppliers s ON s.supplier_id = d.supplier_id
                    LEFT JOIN users u ON u.user_id = d.manager_id
                    WHERE d.document_id = $1
                `,
                [documentId],
            );

            const doc = rows[0];
            if (!doc) return null;

            const items = await db.select<DocumentItemDetail[]>(
                `
                    SELECT
                        di.document_item_id,
                        di.document_id,
                        di.product_id,
                        p.sku,
                        p.product_name,
                        p.unit,
                        di.quantity,
                        di.price,
                        di.cost,
                        di.discount,
                        di.total
                    FROM document_items di
                    JOIN products p ON p.product_id = di.product_id
                    WHERE di.document_id = $1
                    ORDER BY di.document_item_id ASC
                `,
                [documentId],
            );

            return { ...doc, items };
        },
    });
};
