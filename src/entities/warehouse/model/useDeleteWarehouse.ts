import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { warehouseKeys } from "../api";

export const useDeleteWarehouse = () => {
    return useMutation({
        mutationFn: async (warehouseId: number) => {
            const db = await getDb();
            await db.execute("DELETE FROM warehouses WHERE warehouse_id = $1", [warehouseId]);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: warehouseKeys.list() });
        },
    });
};
