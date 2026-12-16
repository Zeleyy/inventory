import { getDb } from "@/shared/api";
import type { User } from "./types";
import { userKeys } from "../api";
import { useQuery } from "@tanstack/react-query";

export const useUsers = () => {
    return useQuery({
        queryKey: userKeys.lists(),
        queryFn: async (): Promise<User[]> => {
            const db = await getDb();

            const users = await db.select<Omit<User, "roles">[]>(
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

            const userRoles = await db.select<
                { user_id: number; role_id: number; role_name: string }[]
            >(
                `
                    SELECT ur.user_id, r.role_id, r.role_name
                    FROM user_roles ur
                    JOIN roles r ON r.role_id = ur.role_id
                    ORDER BY r.role_id ASC
                `,
            );

            return users.map((u) =>
                Object.assign(u, {
                    roles: userRoles
                        .filter((ur) => ur.user_id === u.user_id)
                        .map(({ role_id, role_name }) => ({ role_id, role_name })),
                }),
            );
        },
    });
};
