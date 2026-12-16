import { useQuery } from "@tanstack/react-query";
import { productKeys } from "../api";
import { getDb } from "@/shared/api";
import type { ProductDetail } from "./types";

export const useProduct = (productId: number) => {
    return useQuery({
        queryKey: productKeys.detail(productId),
        enabled: Number.isFinite(productId),
        queryFn: async () => {
            const db = await getDb();
            const rows = await db.select<ProductDetail[]>(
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
                        s.company_name
                    FROM products p
                    LEFT JOIN categories c ON c.category_id = p.category_id
                    LEFT JOIN suppliers s ON s.supplier_id = p.supplier_id
                    WHERE p.product_id = $1
                `,
                [productId],
            );
            return rows[0] ?? null;
        },
    });
};
