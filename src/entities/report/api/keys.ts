import type { ReportFilters } from "../model";

export const reportKeys = {
    all: ["reports"] as const,
    stocks: (f: ReportFilters) => [...reportKeys.all, "stocks", f] as const,
    salesByCategory: (f: ReportFilters) => [...reportKeys.all, "salesByCategory", f] as const,
    abc: (f: ReportFilters) => [...reportKeys.all, "abc", f] as const,
    turnover: (f: ReportFilters) => [...reportKeys.all, "turnover", f] as const,
    deficit: (f: ReportFilters) => [...reportKeys.all, "deficit", f] as const,
};
