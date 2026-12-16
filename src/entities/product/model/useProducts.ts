import { useQuery } from "@tanstack/react-query";
import { productKeys } from "../api";
import { getDb } from "@/shared/api";
import type { ProductListItem } from "./types";

export const useProducts = () => {
    return useQuery({
        queryKey: productKeys.lists(),
        queryFn: async () => {
            const db = await getDb();

            return await db.select<ProductListItem[]>(
                `
                    SELECT
                        p.product_id,
                        p.sku,
                        p.product_name,
                        p.category_id,
                        p.supplier_id,
                        p.purchase_price,
                        p.sale_price,
                        p.unit,
                        p.min_stock,
                        p.min_order_qty,
                        p.created_at,
                        p.barcode,
                        c.category_name,
                        s.company_name,
                        COALESCE(
                            (SELECT SUM(quantity) FROM stocks s_bal WHERE s_bal.product_id = p.product_id),
                            0
                        ) AS total_quantity
                    FROM products p
                    LEFT JOIN categories c ON c.category_id = p.category_id
                    LEFT JOIN suppliers s ON s.supplier_id = p.supplier_id
                    ORDER BY p.product_id DESC
                `,
            );
        },
    });
};
