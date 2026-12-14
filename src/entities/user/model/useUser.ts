import { getDb } from "@/shared/api";
import { userKeys } from "../api";
import { useQuery } from "@tanstack/react-query";
import type { User } from "./types";
import type { Role } from "@/entities/auth";

export const useUser = (userId: number) => {
    return useQuery({
        queryKey: userKeys.detail(userId),
        enabled: Number.isFinite(userId),
        queryFn: async (): Promise<User | null> => {
            const db = await getDb();
            const rows = await db.select<Omit<User, "roles">[]>(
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

            const user = rows[0];
            if (!user) return null;

            const roles = await db.select<Role[]>(
                `
                    SELECT r.role_id, r.role_name
                    FROM user_roles ur
                    JOIN roles r ON r.role_id = ur.role_id
                    WHERE ur.user_id = $1
                    ORDER BY r.role_id ASC
                `,
                [userId],
            );

            return { ...user, roles };
        },
    });
};
