import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { supplierKeys } from "../api";

export const useDeleteSupplier = () => {
    return useMutation({
        mutationFn: async (supplierId: number) => {
            const db = await getDb();
            await db.execute("DELETE FROM suppliers WHERE supplier_id = $1", [supplierId]);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: supplierKeys.list() });
        },
    });
};
