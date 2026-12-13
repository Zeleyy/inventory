import type { Period } from "../model/types";

export const dashboardKeys = {
    all: ["dashboard"] as const,
    byPeriod: (period: Period) => [...dashboardKeys.all, period] as const,
};
