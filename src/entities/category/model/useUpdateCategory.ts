import { useMutation } from "@tanstack/react-query";
import Database from "@tauri-apps/plugin-sql";
import type { UpdateCategory } from "./types";
import { queryClient } from "@/shared/api";
import { categoryKeys } from "../api";

export const useUpdateCategory = () => {
    return useMutation({
        mutationFn: async ({
            categoryId,
            update,
        }: {
            categoryId: number;
            update: UpdateCategory;
        }) => {
            const db = await Database.load("sqlite:app.db");

            return await db.execute(
                `
                    UPDATE categories
                    SET category_name = $2, description = $3
                    WHERE category_id = $1
                `,
                [categoryId, update.category_name, update.description],
            );
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: categoryKeys.all });
        },
    });
};
