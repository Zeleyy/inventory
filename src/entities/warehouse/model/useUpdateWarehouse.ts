import { useMutation } from "@tanstack/react-query";
import type { WarehouseInput } from "./types";
import { getDb, queryClient } from "@/shared/api";
import { warehouseKeys } from "../api";

export const useUpdateWarehouse = () => {
    return useMutation({
        mutationFn: async ({
            warehouseId,
            update,
        }: {
            warehouseId: number;
            update: WarehouseInput;
        }) => {
            const db = await getDb();
            await db.execute(
                `
                    UPDATE warehouses
                    SET warehouse_name = $1,
                        address = $2,
                        area_m2 = $3,
                        storage_cost_per_m2 = $4
                    WHERE warehouse_id = $5
                `,
                [
                    update.warehouse_name,
                    update.address,
                    update.area_m2,
                    update.storage_cost_per_m2,
                    warehouseId,
                ],
            );
        },
        onSuccess: async (_, { warehouseId }) => {
            await queryClient.invalidateQueries({ queryKey: warehouseKeys.list() });
            await queryClient.invalidateQueries({ queryKey: warehouseKeys.detail(warehouseId) });
        },
    });
};
