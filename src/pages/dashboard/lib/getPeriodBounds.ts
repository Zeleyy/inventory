import type { Period } from "../model";

const DAY_MS = 24 * 60 * 60 * 1000;

export const getPeriodBounds = (period: Period) => {
    const now = Date.now();
    const durationMap: Record<Period, number> = {
        week: 7 * DAY_MS,
        month: 30 * DAY_MS,
        quarter: 90 * DAY_MS,
        year: 365 * DAY_MS,
    };

    const duration = durationMap[period];
    const currentStart = now - duration;
    const prevStart = currentStart - duration;

    return {
        currentStart,
        currentEnd: now,
        prevStart,
        prevEnd: currentStart,
    };
};
