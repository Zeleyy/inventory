import { useQuery } from "@tanstack/react-query";
import { reportKeys } from "../api";
import type { ReportFilters, SalesByCategoryRow } from "./types";
import { getDb } from "@/shared/api";
import { parseDateBounds } from "../lib";

export const useSalesByCategoryReport = (filters: ReportFilters, enabled: boolean) => {
    return useQuery({
        queryKey: reportKeys.salesByCategory(filters),
        enabled,
        queryFn: async (): Promise<SalesByCategoryRow[]> => {
            const db = await getDb();
            const { startMs, endMs, prevStartMs, prevEndMs } = parseDateBounds(
                filters.dateFrom,
                filters.dateTo,
            );

            const whFilter =
                filters.warehouseId !== "all"
                    ? `AND d.warehouse_id = ${Number(filters.warehouseId)}`
                    : "";
            const catFilter =
                filters.categoryId !== "all"
                    ? `AND p.category_id = ${Number(filters.categoryId)}`
                    : "";

            const rows = await db.select<
                {
                    category: string;
                    sold: number;
                    revenue: number;
                    docs_count: number;
                    prev_revenue: number;
                }[]
            >(
                `
                    SELECT
                        COALESCE(c.category_name, 'Без категории') AS category,
                        COALESCE(SUM(CASE WHEN d.doc_date BETWEEN $1 AND $2 THEN di.quantity ELSE 0 END), 0) AS sold,
                        COALESCE(SUM(CASE WHEN d.doc_date BETWEEN $1 AND $2 THEN di.total ELSE 0 END), 0) AS revenue,
                        COUNT(DISTINCT CASE WHEN d.doc_date BETWEEN $1 AND $2 THEN d.document_id END) AS docs_count,
                        COALESCE(SUM(CASE WHEN d.doc_date BETWEEN $3 AND $4 THEN di.total ELSE 0 END), 0) AS prev_revenue
                    FROM document_items di
                    JOIN documents d ON d.document_id = di.document_id
                    JOIN products p ON p.product_id = di.product_id
                    LEFT JOIN categories c ON c.category_id = p.category_id
                    WHERE d.doc_type IN ('sale', 'issue')
                      AND d.status IN ('posted', 'paid')
                      AND d.doc_date BETWEEN $3 AND $2
                      ${whFilter}
                      ${catFilter}
                    GROUP BY c.category_id, c.category_name
                    HAVING sold > 0 OR revenue > 0
                    ORDER BY revenue DESC
                `,
                [startMs, endMs, prevStartMs, prevEndMs],
            );

            const totalRevenue = rows.reduce((sum, r) => sum + r.revenue, 0);

            return rows.map((r) => {
                const share = totalRevenue > 0 ? Math.round((r.revenue / totalRevenue) * 100) : 0;
                const avgCheck = r.docs_count > 0 ? Math.round(r.revenue / r.docs_count) : 0;

                let growth = "—";
                if (r.prev_revenue > 0) {
                    const diff = Math.round(((r.revenue - r.prev_revenue) / r.prev_revenue) * 100);
                    growth = diff >= 0 ? `+${diff}%` : `${diff}%`;
                } else if (r.revenue > 0) {
                    growth = "+100%";
                }

                return {
                    category: r.category,
                    sold: r.sold,
                    revenue: r.revenue,
                    avgCheck,
                    share,
                    growth,
                };
            });
        },
    });
};
