import { getDb } from "@/shared/api";
import { userKeys } from "../api";
import { useQuery } from "@tanstack/react-query";
import type { User } from "./types";

export const useUser = (userId: number) => {
    return useQuery({
        queryKey: userKeys.detail(userId),
        enabled: Number.isFinite(userId),
        queryFn: async () => {
            const db = await getDb();
            const rows = await db.select<User[]>(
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
                    WHERE user_id = $1
                `,
                [userId],
            );
            return rows[0] ?? null;
        },
    });
};
