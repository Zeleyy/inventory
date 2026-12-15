import { useMutation } from "@tanstack/react-query";
import type { SaveForecastInput } from "./types";
import { getDb, queryClient } from "@/shared/api";
import { forecastKeys } from "../api";

export const useSaveForecast = () => {
    return useMutation({
        mutationFn: async (data: SaveForecastInput) => {
            const db = await getDb();

            const users = await db.select<{ user_id: number }[]>(
                "SELECT user_id FROM users ORDER BY user_id ASC LIMIT 1",
            );
            const authorId = users[0]?.user_id ?? null;

            const res = await db.execute(
                `
                    INSERT INTO demand_forecasts (
                        product_id,
                        method,
                        method_param,
                        calculated_qty,
                        adjusted_qty,
                        correction_factor,
                        is_manual,
                        adjustment_reason,
                        recommended_order_qty,
                        created_by
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                `,
                [
                    data.product_id,
                    data.method,
                    data.method_param,
                    data.calculated_qty,
                    data.adjusted_qty,
                    data.correction_factor,
                    data.is_manual,
                    data.adjustment_reason,
                    data.recommended_order_qty,
                    authorId,
                ],
            );

            await db.execute(
                `
                    INSERT INTO audit_log (
                        event_type,
                        user_id,
                        entity_type,
                        entity_id,
                        action,
                        new_values
                    )
                    VALUES ('forecast_create', $1, 'demand_forecast', $2, 'create', jsonb($3))
                `,
                [
                    authorId ? String(authorId) : null,
                    String(res.lastInsertId ?? 0),
                    JSON.stringify(data),
                ],
            );

            return res.lastInsertId;
        },
        onSuccess: async (_, variables) => {
            await queryClient.invalidateQueries({
                queryKey: forecastKeys.byProduct(variables.product_id),
            });
        },
    });
};
