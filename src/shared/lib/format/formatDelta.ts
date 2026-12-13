export const formatDelta = (current: number, previous: number, isDiff = false) => {
    if (isDiff) {
        const diff = current - previous;
        const sign = diff >= 0 ? "+" : "";
        return {
            delta: `${sign}${diff.toFixed(1)}`,
            isPositive: diff >= 0,
        };
    }

    if (previous === 0) {
        return {
            delta: current > 0 ? "+100%" : "0.0%",
            isPositive: current >= 0,
        };
    }

    const percent = ((current - previous) / previous) * 100;
    const sign = percent >= 0 ? "+" : "";
    return {
        delta: `${sign}${percent.toFixed(1)}%`,
        isPositive: percent >= 0,
    };
};
