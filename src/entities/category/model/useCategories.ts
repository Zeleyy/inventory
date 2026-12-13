import { useQuery } from "@tanstack/react-query";
import { categoryKeys } from "../api";
import type { Category } from "./types";
import { getDb } from "@/shared/api";

export const useCategories = () => {
    return useQuery({
        queryKey: categoryKeys.lists(),
        queryFn: async () => {
            const db = await getDb();

            return await db.select<Category[]>(
                `
                    SELECT
                        category_id
                        , category_name
                        , description
                    FROM categories
                `,
            );
        },
    });
};
