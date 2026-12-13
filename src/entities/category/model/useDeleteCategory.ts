import { useMutation } from "@tanstack/react-query";
import { getDb, queryClient } from "@/shared/api";
import { categoryKeys } from "../api";

export const useDeleteCategory = () => {
    return useMutation({
        mutationFn: async (categoryId: number) => {
            const db = await getDb();

            return await db.execute(`DELETE FROM categories WHERE category_id = $1`, [categoryId]);
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: categoryKeys.all });
        },
    });
};
