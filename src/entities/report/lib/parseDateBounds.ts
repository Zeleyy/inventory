export const parseDateBounds = (dateFrom: string, dateTo: string) => {
    const startMs = new Date(`${dateFrom}T00:00:00.000`).getTime();
    const endMs = new Date(`${dateTo}T23:59:59.999`).getTime();
    const safeStart = Number.isNaN(startMs) ? 0 : startMs;
    const safeEnd = Number.isNaN(endMs) ? Date.now() : endMs;
    const duration = Math.max(24 * 60 * 60 * 1000, safeEnd - safeStart);
    return {
        startMs: safeStart,
        endMs: safeEnd,
        prevStartMs: safeStart - duration,
        prevEndMs: safeStart - 1,
        daysCount: Math.max(1, Math.round(duration / (24 * 60 * 60 * 1000))),
    };
};
