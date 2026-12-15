import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import type { ProductInput } from "./types";
import { productKeys, writeProductAudit } from "../api";

export const useCreateProduct = () => {
    return useMutation({
        mutationFn: async (data: ProductInput) => {
            const db = await getDb();

            const dup = await db.select<{ count: number }[]>(
                "SELECT COUNT(*) as count FROM products WHERE LOWER(sku) = LOWER($1)",
                [data.sku.trim()],
            );
            if ((dup[0]?.count ?? 0) > 0) {
                throw new Error(`Товар с артикулом "${data.sku}" уже существует`);
            }

            const result = await db.execute(
                `
                    INSERT INTO products (
                        sku,
                        product_name,
                        category_id,
                        supplier_id,
                        purchase_price,
                        sale_price,
                        unit,
                        min_stock,
                        min_order_qty
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                `,
                [
                    data.sku.trim(),
                    data.product_name.trim(),
                    data.category_id,
                    data.supplier_id,
                    data.purchase_price,
                    data.sale_price,
                    data.unit.trim() || "шт",
                    data.min_stock,
                    data.min_order_qty,
                ],
            );

            const insertedId = result.lastInsertId ?? 0;
            await writeProductAudit("create", insertedId, null, { ...data });
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: productKeys.lists() });
        },
    });
};
