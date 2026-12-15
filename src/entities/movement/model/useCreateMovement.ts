import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getDb } from "@/shared/api/db";
import { stockKeys } from "@/entities/stock";
import { productKeys } from "@/entities/product";
import type { CreateMovementInput } from "../model/types";
import { movementsKeys } from "../api";

export const useCreateMovement = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: CreateMovementInput) => {
            const db = await getDb();

            if (data.quantity <= 0) {
                throw new Error("Количество должно быть больше 0");
            }

            const stockRows = await db.select<{ quantity: number }[]>(
                "SELECT quantity FROM stocks WHERE product_id = $1 AND warehouse_id = $2",
                [data.product_id, data.warehouse_id],
            );
            const currentQty = stockRows[0]?.quantity ?? 0;

            if (
                (data.operation_type === "issue" ||
                    data.operation_type === "writeoff" ||
                    data.operation_type === "transfer") &&
                currentQty < data.quantity
            ) {
                throw new Error(`Недостаточно товара на складе (доступно: ${currentQty})`);
            }

            if (data.operation_type === "transfer") {
                if (!data.target_warehouse_id) {
                    throw new Error("Выберите склад-получатель для перемещения");
                }
                if (data.target_warehouse_id === data.warehouse_id) {
                    throw new Error("Склад-отправитель и склад-получатель не могут совпадать");
                }
            }

            const res = await db.execute(
                `
                    INSERT INTO stock_movements (
                        product_id,
                        warehouse_id,
                        batch_id,
                        operation_type,
                        quantity,
                        document_number,
                        supplier_id,
                        reason
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                `,
                [
                    data.product_id,
                    data.warehouse_id,
                    data.batch_id ?? null,
                    data.operation_type,
                    data.quantity,
                    data.document_number,
                    data.operation_type === "receipt" ? data.supplier_id : null,
                    data.reason,
                ],
            );

            if (data.operation_type === "receipt") {
                await db.execute(
                    `
                        INSERT INTO stocks (product_id, warehouse_id, quantity)
                        VALUES ($1, $2, $3)
                        ON CONFLICT(product_id, warehouse_id)
                        DO UPDATE SET quantity = quantity + excluded.quantity
                    `,
                    [data.product_id, data.warehouse_id, data.quantity],
                );
            } else if (data.operation_type === "issue" || data.operation_type === "writeoff") {
                await db.execute(
                    `
                        UPDATE stocks
                        SET quantity = quantity - $1
                        WHERE product_id = $2 AND warehouse_id = $3
                    `,
                    [data.quantity, data.product_id, data.warehouse_id],
                );
            } else if (data.operation_type === "transfer" && data.target_warehouse_id) {
                await db.execute(
                    `
                        UPDATE stocks
                        SET quantity = quantity - $1
                        WHERE product_id = $2 AND warehouse_id = $3
                    `,
                    [data.quantity, data.product_id, data.warehouse_id],
                );
                await db.execute(
                    `
                        INSERT INTO stocks (product_id, warehouse_id, quantity)
                        VALUES ($1, $2, $3)
                        ON CONFLICT(product_id, warehouse_id)
                        DO UPDATE SET quantity = quantity + excluded.quantity
                    `,
                    [data.product_id, data.target_warehouse_id, data.quantity],
                );
            } else if (data.operation_type === "inventory") {
                await db.execute(
                    `
                        INSERT INTO stocks (product_id, warehouse_id, quantity)
                        VALUES ($1, $2, $3)
                        ON CONFLICT(product_id, warehouse_id)
                        DO UPDATE SET quantity = excluded.quantity
                    `,
                    [data.product_id, data.warehouse_id, data.quantity],
                );
            }

            await db.execute(
                `
                    INSERT INTO audit_log (
                        event_type,
                        entity_type,
                        entity_id,
                        action,
                        new_values,
                        additional_info
                    )
                    VALUES ($1, 'stock_movement', $2, 'create', jsonb($3), jsonb($4))
                `,
                [
                    `stock_${data.operation_type}`,
                    String(res.lastInsertId ?? 0),
                    JSON.stringify({
                        product_id: data.product_id,
                        warehouse_id: data.warehouse_id,
                        operation_type: data.operation_type,
                        quantity: data.quantity,
                        document_number: data.document_number,
                    }),
                    JSON.stringify({
                        target_warehouse_id: data.target_warehouse_id ?? null,
                        reason: data.reason,
                    }),
                ],
            );
        },
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: movementsKeys.all }),
                queryClient.invalidateQueries({ queryKey: stockKeys.all }),
                queryClient.invalidateQueries({ queryKey: productKeys.all }),
            ]);
        },
    });
};
