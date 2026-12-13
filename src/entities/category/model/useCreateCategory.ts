import { useMutation } from "@tanstack/react-query";
import type { NewCategory } from "./types";
import { getDb, queryClient } from "@/shared/api";
import { categoryKeys } from "../api";

export const useCreateCategory = () => {
    return useMutation({
        mutationFn: async (new_category: NewCategory) => {
            const db = await getDb();

            return await db.execute(
                `
                    INSERT INTO categories (category_name, description)
                    VALUES ($1, $2)
                `,
                [new_category.category_name, new_category.description],
            );
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: categoryKeys.all });
        },
    });
};
