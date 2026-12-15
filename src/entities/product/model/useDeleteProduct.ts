import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import type { Product } from "./types";
import { productKeys, writeProductAudit } from "../api";

export const useDeleteProduct = () => {
    return useMutation({
        mutationFn: async (productId: number) => {
            const db = await getDb();

            const stockCheck = await db.select<{ qty: number }[]>(
                "SELECT COALESCE(SUM(quantity), 0) as qty FROM stocks WHERE product_id = $1",
                [productId],
            );
            if ((stockCheck[0]?.qty ?? 0) > 0) {
                throw new Error("Невозможно удалить товар: на складах числятся ненулевые остатки");
            }

            const movementsCheck = await db.select<{ count: number }[]>(
                "SELECT COUNT(*) as count FROM stock_movements WHERE product_id = $1",
                [productId],
            );
            if ((movementsCheck[0]?.count ?? 0) > 0) {
                throw new Error("Невозможно удалить товар: по нему уже есть складские операции");
            }

            const oldRows = await db.select<Product[]>(
                "SELECT * FROM products WHERE product_id = $1",
                [productId],
            );
            const oldProduct = oldRows[0];

            try {
                await db.execute("DELETE FROM products WHERE product_id = $1", [productId]);
            } catch (err) {
                if (String(err).includes("FOREIGN KEY constraint failed")) {
                    throw new Error(
                        "Невозможно удалить товар: он используется в документах или остатках",
                        { cause: err },
                    );
                }
                throw err;
            }

            await writeProductAudit(
                "delete",
                productId,
                oldProduct ? { ...oldProduct } : null,
                null,
            );
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: productKeys.lists() });
        },
    });
};
