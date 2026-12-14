export type Period = "week" | "month" | "quarter" | "year";

interface KpiMetric {
    id: "revenue" | "sold" | "avgCheck" | "turnover" | "service";
    title: string;
    value: string;
    delta: string;
    isPositive: boolean;
}

interface RevenuePoint {
    label: string;
    value: number;
    percent: number;
}

interface CategoryShareItem {
    name: string;
    share: number;
    amount: string;
}

interface TopProductItem {
    id: number;
    name: string;
    sold: number;
    revenue: string;
}

export interface DashboardData {
    kpi: KpiMetric[];
    dynamics: RevenuePoint[];
    categoryShare: CategoryShareItem[];
    topProducts: TopProductItem[];
}
