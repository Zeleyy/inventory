import { useQuery } from "@tanstack/react-query";
import { forecastKeys } from "../api";
import type { WeeklySalesPoint } from "./types";
import { getDb } from "@/shared/api";

export const useProductWeeklySales = (productId: number, weeksCount = 10) => {
    return useQuery({
        queryKey: forecastKeys.sales(productId),
        enabled: Number.isFinite(productId) && productId > 0,
        queryFn: async (): Promise<WeeklySalesPoint[]> => {
            const db = await getDb();
            const now = Date.now();
            const weekMs = 7 * 24 * 60 * 60 * 1000;
            const startMs = now - weeksCount * weekMs;

            const rows = await db.select<{ movement_date: number; quantity: number }[]>(
                `
                    SELECT movement_date, quantity
                    FROM stock_movements
                    WHERE product_id = $1
                      AND operation_type = 'issue'
                      AND movement_date >= $2
                    ORDER BY movement_date ASC
                `,
                [productId, startMs],
            );

            const buckets = Array.from({ length: weeksCount }, (_, idx) => ({
                weekLabel: `Неделя -${weeksCount - idx}`,
                quantity: 0,
            }));

            for (const row of rows) {
                const offsetFromStart = row.movement_date - startMs;
                const bucketIdx = Math.min(
                    weeksCount - 1,
                    Math.max(0, Math.floor(offsetFromStart / weekMs)),
                );
                buckets[bucketIdx].quantity += row.quantity;
            }

            return buckets;
        },
    });
};
