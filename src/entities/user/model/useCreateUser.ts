import { useMutation } from "@tanstack/react-query";
import type { UserInput } from "./types";
import { getDb, queryClient } from "@/shared/api";
import { userKeys } from "../api";

export const useCreateUser = () => {
    return useMutation({
        mutationFn: async (data: UserInput) => {
            const db = await getDb();

            const dupLogin = await db.select<{ count: number }[]>(
                "SELECT COUNT(*) as count FROM users WHERE LOWER(login) = LOWER($1)",
                [data.login.trim()],
            );
            if ((dupLogin[0]?.count ?? 0) > 0) {
                throw new Error(`Логин "${data.login}" уже занят`);
            }

            if (data.email) {
                const dupEmail = await db.select<{ count: number }[]>(
                    "SELECT COUNT(*) as count FROM users WHERE LOWER(email) = LOWER($1)",
                    [data.email.trim()],
                );
                if ((dupEmail[0]?.count ?? 0) > 0) {
                    throw new Error(`Email "${data.email}" уже используется`);
                }
            }

            const res = await db.execute(
                `
                    INSERT INTO users (login, password_hash, full_name, email, telegram_id, is_blocked)
                    VALUES ($1, $2, $3, $4, $5, $6)
                `,
                [
                    data.login.trim(),
                    data.password_hash,
                    data.full_name,
                    data.email,
                    data.telegram_id,
                    data.is_blocked,
                ],
            );

            const newUserId = res.lastInsertId;
            if (newUserId && data.role_ids.length > 0) {
                await Promise.all(
                    data.role_ids.map((roleId) =>
                        db.execute("INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)", [
                            newUserId,
                            roleId,
                        ]),
                    ),
                );
            }
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: userKeys.lists() });
        },
    });
};
