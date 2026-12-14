export type ReportType = "stocks" | "salesByCategory" | "abc" | "turnover" | "deficit";

export interface ReportFilters {
    dateFrom: string;
    dateTo: string;
    warehouseId: string;
    categoryId: string;
}

export interface StockReportRow {
    sku: string;
    name: string;
    warehouse: string;
    qty: number;
    unit: string;
}

export interface SalesByCategoryRow {
    category: string;
    sold: number;
    revenue: number;
    avgCheck: number;
    share: number;
    growth: string;
}

export interface AbcReportRow {
    sku: string;
    name: string;
    revenue: number;
    share: number;
    group: "A" | "B" | "C";
}

export interface TurnoverReportRow {
    sku: string;
    name: string;
    avgStock: number;
    cogs: number;
    ratio: number;
    status: string;
}

export interface DeficitReportRow {
    sku: string;
    name: string;
    stock: number;
    dailySales: number;
    daysLeft: number;
}
