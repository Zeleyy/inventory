import { useQuery } from "@tanstack/react-query";
import { getDb } from "@/shared/api";
import type { DashboardData, Period } from "./types";
import { dashboardKeys } from "../api";
import { formatDelta } from "@/shared/lib/format";
import { getPeriodBounds } from "../lib/getPeriodBounds";

interface SalesSummaryRow {
    revenue: number;
    sold_qty: number;
    docs_count: number;
    cogs: number;
}

interface StockValueRow {
    total_stock_value: number;
}

interface ServiceLevelRow {
    total_products: number;
    in_stock_products: number;
}

interface DynamicsRow {
    bucket: string;
    revenue: number;
}

interface CategoryRow {
    category_name: string;
    revenue: number;
}

interface TopProductRow {
    product_id: number;
    product_name: string;
    sold_qty: number;
    revenue: number;
}

const VALID_STATUSES = `'posted', 'paid'`;

export const useDashboardData = (period: Period) => {
    return useQuery({
        queryKey: dashboardKeys.byPeriod(period),
        queryFn: async (): Promise<DashboardData> => {
            const db = await getDb();
            const { currentStart, currentEnd, prevStart, prevEnd } = getPeriodBounds(period);

            const dateFormat = period === "week" || period === "month" ? "%d.%m" : "%Y-%m";

            const [
                currentSalesRows,
                prevSalesRows,
                stockValueRows,
                serviceRows,
                dynamicsRows,
                categoryRows,
                topProductsRows,
            ] = await Promise.all([
                db.select<SalesSummaryRow[]>(
                    `
                        SELECT
                            COALESCE(SUM(d.total_amount - d.discount_amount), 0) AS revenue
                            , COALESCE(SUM(di.quantity), 0) AS sold_qty
                            , COUNT(DISTINCT d.document_id) AS docs_count
                            , COALESCE(SUM(di.quantity * COALESCE(di.cost, p.purchase_price)), 0) AS cogs
                        FROM documents d
                        LEFT JOIN document_items di ON di.document_id = d.document_id
                        LEFT JOIN products p ON p.product_id = di.product_id
                        WHERE d.doc_type = 'sale'
                          AND d.status IN (${VALID_STATUSES})
                          AND d.doc_date >= $1
                          AND d.doc_date <= $2
                    `,
                    [currentStart, currentEnd],
                ),

                db.select<SalesSummaryRow[]>(
                    `
                        SELECT
                            COALESCE(SUM(d.total_amount - d.discount_amount), 0) AS revenue
                            , COALESCE(SUM(di.quantity), 0) AS sold_qty
                            , COUNT(DISTINCT d.document_id) AS docs_count
                            , COALESCE(SUM(di.quantity * COALESCE(di.cost, p.purchase_price)), 0) AS cogs
                        FROM documents d
                        LEFT JOIN document_items di ON di.document_id = d.document_id
                        LEFT JOIN products p ON p.product_id = di.product_id
                        WHERE d.doc_type = 'sale'
                          AND d.status IN (${VALID_STATUSES})
                          AND d.doc_date >= $1
                          AND d.doc_date < $2
                    `,
                    [prevStart, prevEnd],
                ),

                db.select<StockValueRow[]>(
                    `
                        SELECT
                            COALESCE(SUM(s.quantity * p.purchase_price), 0) AS total_stock_value
                        FROM stocks s
                        JOIN products p ON p.product_id = s.product_id
                    `,
                ),

                db.select<ServiceLevelRow[]>(
                    `
                        SELECT
                            COUNT(*) AS total_products
                            , COALESCE(SUM(CASE WHEN COALESCE(st.total_qty, 0) >= p.min_stock THEN 1 ELSE 0 END), 0) AS in_stock_products
                        FROM products p
                        LEFT JOIN (
                            SELECT product_id, SUM(quantity) AS total_qty
                            FROM stocks
                            GROUP BY product_id
                        ) st ON st.product_id = p.product_id
                    `,
                ),

                db.select<DynamicsRow[]>(
                    `
                        SELECT
                            strftime('${dateFormat}', d.doc_date / 1000, 'unixepoch', 'localtime') AS bucket
                            , COALESCE(SUM(d.total_amount - d.discount_amount), 0) AS revenue
                        FROM documents d
                        WHERE d.doc_type = 'sale'
                          AND d.status IN (${VALID_STATUSES})
                          AND d.doc_date >= $1
                          AND d.doc_date <= $2
                        GROUP BY bucket
                        ORDER BY MIN(d.doc_date) ASC
                    `,
                    [currentStart, currentEnd],
                ),

                db.select<CategoryRow[]>(
                    `
                        SELECT
                            COALESCE(c.category_name, 'Без категории') AS category_name
                            , COALESCE(SUM(di.total), 0) AS revenue
                        FROM document_items di
                        JOIN documents d ON d.document_id = di.document_id
                        JOIN products p ON p.product_id = di.product_id
                        LEFT JOIN categories c ON c.category_id = p.category_id
                        WHERE d.doc_type = 'sale'
                          AND d.status IN (${VALID_STATUSES})
                          AND d.doc_date >= $1
                          AND d.doc_date <= $2
                        GROUP BY c.category_id, category_name
                        ORDER BY revenue DESC
                    `,
                    [currentStart, currentEnd],
                ),

                db.select<TopProductRow[]>(
                    `
                        SELECT
                            p.product_id
                            , p.product_name
                            , COALESCE(SUM(di.quantity), 0) AS sold_qty
                            , COALESCE(SUM(di.total), 0) AS revenue
                        FROM document_items di
                        JOIN documents d ON d.document_id = di.document_id
                        JOIN products p ON p.product_id = di.product_id
                        WHERE d.doc_type = 'sale'
                          AND d.status IN (${VALID_STATUSES})
                          AND d.doc_date >= $1
                          AND d.doc_date <= $2
                        GROUP BY p.product_id, p.product_name
                        ORDER BY revenue DESC
                        LIMIT 5
                    `,
                    [currentStart, currentEnd],
                ),
            ]);

            const cur = currentSalesRows[0] ?? { revenue: 0, sold_qty: 0, docs_count: 0, cogs: 0 };
            const prev = prevSalesRows[0] ?? { revenue: 0, sold_qty: 0, docs_count: 0, cogs: 0 };
            const stockValue = stockValueRows[0]?.total_stock_value ?? 0;
            const service = serviceRows[0] ?? { total_products: 0, in_stock_products: 0 };

            const curAvgCheck = cur.docs_count > 0 ? cur.revenue / cur.docs_count : 0;
            const prevAvgCheck = prev.docs_count > 0 ? prev.revenue / prev.docs_count : 0;

            const curTurnover = stockValue > 0 ? cur.cogs / stockValue : 0;
            const prevTurnover = stockValue > 0 ? prev.cogs / stockValue : 0;

            const servicePercent =
                service.total_products > 0
                    ? (service.in_stock_products / service.total_products) * 100
                    : 100;

            const revDelta = formatDelta(cur.revenue, prev.revenue);
            const soldDelta = formatDelta(cur.sold_qty, prev.sold_qty);
            const checkDelta = formatDelta(curAvgCheck, prevAvgCheck);
            const turnoverDelta = formatDelta(curTurnover, prevTurnover, true);

            const kpi: DashboardData["kpi"] = [
                {
                    id: "revenue",
                    title: "Выручка",
                    value: `${Math.round(cur.revenue).toLocaleString("ru-RU")} ₽`,
                    ...revDelta,
                },
                {
                    id: "sold",
                    title: "Продано единиц",
                    value: `${Math.round(cur.sold_qty).toLocaleString("ru-RU")} шт.`,
                    ...soldDelta,
                },
                {
                    id: "avgCheck",
                    title: "Средний чек",
                    value: `${Math.round(curAvgCheck).toLocaleString("ru-RU")} ₽`,
                    ...checkDelta,
                },
                {
                    id: "turnover",
                    title: "Оборачиваемость",
                    value: curTurnover.toFixed(1),
                    ...turnoverDelta,
                },
                {
                    id: "service",
                    title: "Уровень сервиса",
                    value: `${servicePercent.toFixed(1)}%`,
                    delta: `${service.in_stock_products}/${service.total_products}`,
                    isPositive: servicePercent >= 90,
                },
            ];

            const maxRevenue = Math.max(...dynamicsRows.map((r) => r.revenue), 0);
            const dynamics: DashboardData["dynamics"] = dynamicsRows.map((row) => ({
                label: row.bucket,
                value: row.revenue,
                percent: maxRevenue > 0 ? Math.round((row.revenue / maxRevenue) * 100) : 0,
            }));

            const totalCatRevenue = categoryRows.reduce((acc, r) => acc + r.revenue, 0);
            const categoryShare: DashboardData["categoryShare"] = categoryRows.map((row) => ({
                name: row.category_name,
                share: totalCatRevenue > 0 ? Math.round((row.revenue / totalCatRevenue) * 100) : 0,
                amount: `${Math.round(row.revenue).toLocaleString("ru-RU")} ₽`,
            }));

            const topProducts: DashboardData["topProducts"] = topProductsRows.map((row) => ({
                id: row.product_id,
                name: row.product_name,
                sold: row.sold_qty,
                revenue: `${Math.round(row.revenue).toLocaleString("ru-RU")} ₽`,
            }));

            return {
                kpi,
                dynamics,
                categoryShare,
                topProducts,
            };
        },
    });
};
