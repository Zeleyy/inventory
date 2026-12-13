import { useQuery } from "@tanstack/react-query";
import { warehouseKeys } from "../api";
import { getDb } from "@/shared/api";
import type { Warehouse } from "./types";

export const useWarehouse = (warehouseId: number) => {
    return useQuery({
        queryKey: warehouseKeys.detail(warehouseId),
        queryFn: async () => {
            const db = await getDb();
            const rows = await db.select<Warehouse[]>(
                `
                    SELECT
                      warehouse_id
                      , warehouse_name
                      , address
                      , area_m2
                      , storage_cost_per_m2
                    FROM warehouses
                    WHERE warehouse_id = $1
                `,
                [warehouseId],
            );
            return rows[0] ?? null;
        },
    });
};
