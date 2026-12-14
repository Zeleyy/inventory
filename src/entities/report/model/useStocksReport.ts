import { getDb } from "@/shared/api";
import { useQuery } from "@tanstack/react-query";
import { reportKeys } from "../api";
import type { ReportFilters, StockReportRow } from "./types";

export const useStocksReport = (filters: ReportFilters, enabled: boolean) => {
    return useQuery({
        queryKey: reportKeys.stocks(filters),
        enabled,
        queryFn: async (): Promise<StockReportRow[]> => {
            const db = await getDb();
            const conditions: string[] = [];
            const params: unknown[] = [];

            if (filters.warehouseId !== "all") {
                params.push(Number(filters.warehouseId));
                conditions.push(`w.warehouse_id = $${params.length}`);
            }
            if (filters.categoryId !== "all") {
                params.push(Number(filters.categoryId));
                conditions.push(`p.category_id = $${params.length}`);
            }

            const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

            return await db.select<StockReportRow[]>(
                `
                    SELECT
                        p.sku AS sku,
                        p.product_name AS name,
                        w.warehouse_name AS warehouse,
                        COALESCE(st.quantity, 0) AS qty,
                        p.unit AS unit
                    FROM products p
                    CROSS JOIN warehouses w
                    LEFT JOIN stocks st
                        ON st.product_id = p.product_id AND st.warehouse_id = w.warehouse_id
                    ${whereClause}
                    ORDER BY p.product_name ASC, w.warehouse_id ASC
                `,
                params,
            );
        },
    });
};
