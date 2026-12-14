import { useQuery } from "@tanstack/react-query";
import { reportKeys } from "../api";
import type { AbcReportRow, ReportFilters } from "./types";
import { getDb } from "@/shared/api";
import { parseDateBounds } from "../lib";

export const useAbcReport = (filters: ReportFilters, enabled: boolean) => {
    return useQuery({
        queryKey: reportKeys.abc(filters),
        enabled,
        queryFn: async (): Promise<AbcReportRow[]> => {
            const db = await getDb();
            const { startMs, endMs } = parseDateBounds(filters.dateFrom, filters.dateTo);

            const whFilter =
                filters.warehouseId !== "all"
                    ? `AND d.warehouse_id = ${Number(filters.warehouseId)}`
                    : "";
            const catFilter =
                filters.categoryId !== "all"
                    ? `AND p.category_id = ${Number(filters.categoryId)}`
                    : "";

            const rows = await db.select<{ sku: string; name: string; revenue: number }[]>(
                `
                    SELECT
                        p.sku AS sku,
                        p.product_name AS name,
                        COALESCE(SUM(di.total), 0) AS revenue
                    FROM products p
                    LEFT JOIN document_items di ON di.product_id = p.product_id
                    LEFT JOIN documents d
                        ON d.document_id = di.document_id
                        AND d.doc_type IN ('sale', 'issue')
                        AND d.status IN ('posted', 'paid')
                        AND d.doc_date BETWEEN $1 AND $2
                        ${whFilter}
                    WHERE 1=1 ${catFilter}
                    GROUP BY p.product_id
                    ORDER BY revenue DESC
                `,
                [startMs, endMs],
            );

            const totalRevenue = rows.reduce((sum, r) => sum + r.revenue, 0);
            let cumulativeShare = 0;

            return rows.map((r) => {
                const exactShare = totalRevenue > 0 ? (r.revenue / totalRevenue) * 100 : 0;
                const prevCum = cumulativeShare;
                cumulativeShare += exactShare;

                let group: "A" | "B" | "C" = "C";
                if (r.revenue > 0 && prevCum < 80) {
                    group = "A";
                } else if (r.revenue > 0 && prevCum < 95) {
                    group = "B";
                }

                return {
                    sku: r.sku,
                    name: r.name,
                    revenue: r.revenue,
                    share: Number(exactShare.toFixed(1)),
                    group,
                };
            });
        },
    });
};
