import { useMutation } from "@tanstack/react-query";
import type { Product, ProductInput } from "./types";
import { getDb, queryClient } from "@/shared/api";
import { productKeys, writeProductAudit } from "../api";
import { useAuthStore } from "@/entities/auth";
import { normalizeBarcode } from "../lib";

export const useUpdateProduct = () => {
    const user = useAuthStore((s) => s.user);

    return useMutation({
        mutationFn: async ({ productId, update }: { productId: number; update: ProductInput }) => {
            const db = await getDb();

            const dup = await db.select<{ count: number }[]>(
                "SELECT COUNT(*) as count FROM products WHERE LOWER(sku) = LOWER($1) AND product_id != $2",
                [update.sku.trim(), productId],
            );
            if ((dup[0]?.count ?? 0) > 0) {
                throw new Error(`Артикул "${update.sku}" уже занят другим товаром`);
            }
            let barcode = normalizeBarcode(update.barcode);

            const oldRows = await db.select<Product[]>(
                "SELECT * FROM products WHERE product_id = $1",
                [productId],
            );
            const oldProduct = oldRows[0];

            await db.execute(
                `
                    UPDATE products
                    SET sku = $1,
                        product_name = $2,
                        category_id = $3,
                        supplier_id = $4,
                        purchase_price = $5,
                        sale_price = $6,
                        unit = $7,
                        min_stock = $8,
                        min_order_qty = $9,
                        barcode = COALESCE($10, barcode)
                    WHERE product_id = $11
                `,
                [
                    update.sku.trim(),
                    update.product_name.trim(),
                    update.category_id,
                    update.supplier_id,
                    update.purchase_price,
                    update.sale_price,
                    update.unit.trim() || "шт",
                    update.min_stock,
                    update.min_order_qty,
                    barcode,
                    productId,
                ],
            );

            const priceChanged =
                oldProduct &&
                (oldProduct.purchase_price !== update.purchase_price ||
                    oldProduct.sale_price !== update.sale_price);

            await writeProductAudit(
                "update",
                productId,
                oldProduct ? { ...oldProduct } : null,
                { ...update },
                priceChanged ? { reason: "price_change" } : undefined,
                user.user_id,
            );
        },
        onSuccess: async (_, { productId }) => {
            await queryClient.invalidateQueries({ queryKey: productKeys.lists() });
            await queryClient.invalidateQueries({ queryKey: productKeys.detail(productId) });
        },
    });
};
