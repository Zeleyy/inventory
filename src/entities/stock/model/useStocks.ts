import { useQuery } from "@tanstack/react-query";
import { stockKeys } from "../api";
import { getDb } from "@/shared/api";
import type { StockListItem } from "./types";

export const useStocks = () => {
    return useQuery({
        queryKey: stockKeys.lists(),
        queryFn: async () => {
            const db = await getDb();

            return await db.select<StockListItem[]>(
                `
                    SELECT
                        p.product_id,
                        p.sku,
                        p.product_name,
                        c.category_name,
                        w.warehouse_id,
                        w.warehouse_name,
                        COALESCE(st.quantity, 0) AS quantity,
                        p.unit,
                        p.min_stock
                    FROM products p
                    CROSS JOIN warehouses w
                    LEFT JOIN categories c ON c.category_id = p.category_id
                    LEFT JOIN stocks st
                        ON st.product_id = p.product_id AND st.warehouse_id = w.warehouse_id
                    ORDER BY p.product_name ASC, w.warehouse_id ASC
                `,
            );
        },
    });
};
