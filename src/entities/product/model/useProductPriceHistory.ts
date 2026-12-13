import { useQuery } from "@tanstack/react-query";
import { productKeys } from "../api";
import { getDb } from "@/shared/api";
import type { ProductPriceHistoryItem } from "./types";

export const useProductPriceHistory = (productId: number) => {
    return useQuery({
        queryKey: productKeys.history(productId),
        enabled: Number.isFinite(productId),
        queryFn: async () => {
            const db = await getDb();
            return await db.select<ProductPriceHistoryItem[]>(
                `
                    SELECT
                        log_id,
                        timestamp,
                        json_extract(old_values, '$.sale_price') AS old_sale_price,
                        json_extract(new_values, '$.sale_price') AS new_sale_price,
                        user_id
                    FROM audit_log
                    WHERE entity_type = 'product'
                      AND entity_id = $1
                      AND action = 'update'
                      AND json_extract(old_values, '$.sale_price') IS NOT NULL
                      AND json_extract(old_values, '$.sale_price') != json_extract(new_values, '$.sale_price')
                    ORDER BY timestamp DESC
                `,
                [String(productId)],
            );
        },
    });
};
