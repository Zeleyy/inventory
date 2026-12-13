import { useQuery } from "@tanstack/react-query";
import { warehouseKeys } from "../api";
import type { Warehouse } from "./types";
import { getDb } from "@/shared/api";

export const useWarehouses = () => {
    return useQuery({
        queryKey: warehouseKeys.list(),
        queryFn: async () => {
            const db = await getDb();

            return await db.select<Warehouse[]>(
                `
                    SELECT
                      warehouse_id
                      , warehouse_name
                      , address
                      , area_m2
                      , storage_cost_per_m2
                    FROM warehouses
                    ORDER BY warehouse_id ASC
                `,
            );
        },
    });
};
