import { getDb } from "@/shared/api";
import { reportKeys } from "../api";
import { useQuery } from "@tanstack/react-query";
import type { DeficitReportRow, ReportFilters } from "./types";
import { parseDateBounds } from "../lib";

export const useDeficitReport = (filters: ReportFilters, enabled: boolean) => {
    return useQuery({
        queryKey: reportKeys.deficit(filters),
        enabled,
        queryFn: async (): Promise<DeficitReportRow[]> => {
            const db = await getDb();
            const { startMs, endMs, daysCount } = parseDateBounds(filters.dateFrom, filters.dateTo);

            const stockWhFilter =
                filters.warehouseId !== "all"
                    ? `AND st.warehouse_id = ${Number(filters.warehouseId)}`
                    : "";
            const moveWhFilter =
                filters.warehouseId !== "all"
                    ? `AND sm.warehouse_id = ${Number(filters.warehouseId)}`
                    : "";
            const catFilter =
                filters.categoryId !== "all"
                    ? `AND p.category_id = ${Number(filters.categoryId)}`
                    : "";

            const rows = await db.select<
                {
                    sku: string;
                    name: string;
                    stock: number;
                    min_stock: number;
                    sold_qty: number;
                }[]
            >(
                `
                    SELECT
                        p.sku AS sku,
                        p.product_name AS name,
                        COALESCE((
                            SELECT SUM(st.quantity)
                            FROM stocks st
                            WHERE st.product_id = p.product_id ${stockWhFilter}
                        ), 0) AS stock,
                        p.min_stock AS min_stock,
                        COALESCE((
                            SELECT SUM(sm.quantity)
                            FROM stock_movements sm
                            WHERE sm.product_id = p.product_id
                              AND sm.operation_type = 'issue'
                              AND sm.movement_date BETWEEN $1 AND $2
                              ${moveWhFilter}
                        ), 0) AS sold_qty
                    FROM products p
                    WHERE 1=1 ${catFilter}
                `,
                [startMs, endMs],
            );

            return rows
                .map((r) => {
                    const dailySales = Number((r.sold_qty / daysCount).toFixed(2));
                    const daysLeft =
                        r.stock === 0
                            ? 0
                            : dailySales > 0
                              ? Number((r.stock / dailySales).toFixed(1))
                              : 999;

                    return {
                        sku: r.sku,
                        name: r.name,
                        stock: r.stock,
                        minStock: r.min_stock,
                        dailySales,
                        daysLeft,
                    };
                })
                .filter((item) => item.stock <= item.minStock || item.daysLeft < 7)
                .sort((a, b) => a.daysLeft - b.daysLeft);
        },
    });
};
