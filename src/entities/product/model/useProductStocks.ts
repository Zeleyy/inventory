import { useQuery } from "@tanstack/react-query";
import { productKeys } from "../api";
import { getDb } from "@/shared/api";
import type { ProductWarehouseStock } from "./types";

export const useProductStocks = (productId: number) => {
    return useQuery({
        queryKey: productKeys.stocks(productId),
        enabled: Number.isFinite(productId),
        queryFn: async () => {
            const db = await getDb();
            return await db.select<ProductWarehouseStock[]>(
                `
                    SELECT
                        w.warehouse_id,
                        w.warehouse_name,
                        COALESCE(st.quantity, 0) AS quantity
                    FROM warehouses w
                    LEFT JOIN stocks st
                        ON st.warehouse_id = w.warehouse_id AND st.product_id = $1
                    ORDER BY w.warehouse_id ASC
                `,
                [productId],
            );
        },
    });
};
