import { getDb } from "@/shared/api";
import type { User } from "./types";
import { userKeys } from "../api";
import { useQuery } from "@tanstack/react-query";

export const useUsers = () => {
    return useQuery({
        queryKey: userKeys.lists(),
        queryFn: async () => {
            const db = await getDb();
            return await db.select<User[]>(
                `
                    SELECT
                        user_id,
                        login,
                        full_name,
                        email,
                        telegram_id,
                        is_blocked,
                        created_at
                    FROM users
                    ORDER BY user_id ASC
                `,
            );
        },
    });
};
