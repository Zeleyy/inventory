import { useQuery } from "@tanstack/react-query";
import { forecastKeys } from "../api";
import { getDb } from "@/shared/api";
import type { DemandForecast } from "./types";

export const useProductForecasts = (productId: number) => {
    return useQuery({
        queryKey: forecastKeys.byProduct(productId),
        enabled: Number.isFinite(productId) && productId > 0,
        queryFn: async () => {
            const db = await getDb();
            return await db.select<DemandForecast[]>(
                `
                    SELECT
                        forecast_id,
                        product_id,
                        method,
                        method_param,
                        calculated_qty,
                        adjusted_qty,
                        correction_factor,
                        is_manual,
                        adjustment_reason,
                        recommended_order_qty,
                        created_by,
                        created_at
                    FROM demand_forecasts
                    WHERE product_id = $1
                    ORDER BY created_at DESC
                    LIMIT 20
                `,
                [productId],
            );
        },
    });
};
