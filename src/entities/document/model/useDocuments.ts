import { useQuery } from "@tanstack/react-query";
import { documentKeys } from "../api";
import { getDb } from "@/shared/api";
import type { DocumentListItem } from "./types";

export const useDocuments = () => {
    return useQuery({
        queryKey: documentKeys.lists(),
        queryFn: async () => {
            const db = await getDb();
            return await db.select<DocumentListItem[]>(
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
                        d.due_date,
                        d.created_by
                    FROM documents d
                    LEFT JOIN warehouses w ON w.warehouse_id = d.warehouse_id
                    LEFT JOIN suppliers s ON s.supplier_id = d.supplier_id
                    ORDER BY d.doc_date DESC, d.document_id DESC
                `,
            );
        },
    });
};
