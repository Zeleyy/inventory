import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { warehouseKeys } from "../api";
import type { WarehouseInput } from "./types";

export const useCreateWarehouse = () => {
    return useMutation({
        mutationFn: async (data: WarehouseInput) => {
            const db = await getDb();
            await db.execute(
                `
                    INSERT INTO warehouses (warehouse_name, address, area_m2, storage_cost_per_m2)
                    VALUES ($1, $2, $3, $4)
                `,
                [data.warehouse_name, data.address, data.area_m2, data.storage_cost_per_m2],
            );
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: warehouseKeys.list() });
        },
    });
};
