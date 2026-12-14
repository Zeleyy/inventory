import { getDb } from "@/shared/api";
import { reportKeys } from "../api";
import { useQuery } from "@tanstack/react-query";
import type { ReportFilters, TurnoverReportRow } from "./types";
import { parseDateBounds } from "../lib";

export const useTurnoverReport = (filters: ReportFilters, enabled: boolean) => {
    return useQuery({
        queryKey: reportKeys.turnover(filters),
        enabled,
        queryFn: async (): Promise<TurnoverReportRow[]> => {
            const db = await getDb();
            const { startMs, endMs } = parseDateBounds(filters.dateFrom, filters.dateTo);

            const stockWhFilter =
                filters.warehouseId !== "all"
                    ? `AND st.warehouse_id = ${Number(filters.warehouseId)}`
                    : "";
            const docWhFilter =
                filters.warehouseId !== "all"
                    ? `AND d.warehouse_id = ${Number(filters.warehouseId)}`
                    : "";
            const catFilter =
                filters.categoryId !== "all"
                    ? `AND p.category_id = ${Number(filters.categoryId)}`
                    : "";

            const rows = await db.select<
                {
                    sku: string;
                    name: string;
                    purchase_price: number;
                    current_stock: number;
                    sold_qty: number;
                    cogs: number;
                }[]
            >(
                `
                    SELECT
                        p.sku AS sku,
                        p.product_name AS name,
                        p.purchase_price AS purchase_price,
                        COALESCE((
                            SELECT SUM(st.quantity)
                            FROM stocks st
                            WHERE st.product_id = p.product_id ${stockWhFilter}
                        ), 0) AS current_stock,
                        COALESCE((
                            SELECT SUM(di.quantity)
                            FROM document_items di
                            JOIN documents d ON d.document_id = di.document_id
                            WHERE di.product_id = p.product_id
                              AND d.doc_type IN ('sale', 'issue')
                              AND d.status IN ('posted', 'paid')
                              AND d.doc_date BETWEEN $1 AND $2
                              ${docWhFilter}
                        ), 0) AS sold_qty,
                        COALESCE((
                            SELECT SUM(di.quantity * COALESCE(di.cost, p.purchase_price))
                            FROM document_items di
                            JOIN documents d ON d.document_id = di.document_id
                            WHERE di.product_id = p.product_id
                              AND d.doc_type IN ('sale', 'issue')
                              AND d.status IN ('posted', 'paid')
                              AND d.doc_date BETWEEN $1 AND $2
                              ${docWhFilter}
                        ), 0) AS cogs
                    FROM products p
                    WHERE 1=1 ${catFilter}
                    ORDER BY p.product_name ASC
                `,
                [startMs, endMs],
            );

            return rows.map((r) => {
                const startStock = r.current_stock + r.sold_qty;
                const avgStock = Number(((startStock + r.current_stock) / 2).toFixed(1));
                const avgStockCost = avgStock * r.purchase_price;
                const ratio =
                    avgStockCost > 0
                        ? Number((r.cogs / avgStockCost).toFixed(2))
                        : r.cogs > 0
                          ? 99
                          : 0;

                const status = ratio >= 2 ? "Высокая" : ratio >= 1 ? "Норма" : "Залежалый";

                return {
                    sku: r.sku,
                    name: r.name,
                    avgStock,
                    cogs: Math.round(r.cogs),
                    ratio,
                    status,
                };
            });
        },
    });
};
