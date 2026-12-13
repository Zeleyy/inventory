import { useQuery } from "@tanstack/react-query";
import { categoryKeys } from "../api";
import { getDb } from "@/shared/api";
import type { Category } from "./types";

export const useCategory = (categoryId: number | null) => {
    return useQuery({
        queryKey: categoryKeys.detail(categoryId!),
        queryFn: async () => {
            const db = await getDb();

            const rows = await db.select<Category | null>(
                `
                    SELECT
                        category_id
                        , category_name
                        , description
                    FROM categories
                    WHERE category_id = $1
                `,
                [categoryId],
            );

            return rows[0] ?? null;
        },
        enabled: categoryId !== null,
    });
};
