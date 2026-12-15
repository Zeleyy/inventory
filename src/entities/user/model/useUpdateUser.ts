import { getDb, queryClient } from "@/shared/api";
import { userKeys } from "../api";
import type { UserInput } from "./types";
import { useMutation } from "@tanstack/react-query";

export const useUpdateUser = () => {
    return useMutation({
        mutationFn: async ({ userId, update }: { userId: number; update: UserInput }) => {
            const db = await getDb();

            const dupLogin = await db.select<{ count: number }[]>(
                "SELECT COUNT(*) as count FROM users WHERE LOWER(login) = LOWER($1) AND user_id != $2",
                [update.login.trim(), userId],
            );
            if ((dupLogin[0]?.count ?? 0) > 0) {
                throw new Error(`Логин "${update.login}" уже занят`);
            }

            if (update.email) {
                const dupEmail = await db.select<{ count: number }[]>(
                    "SELECT COUNT(*) as count FROM users WHERE LOWER(email) = LOWER($1) AND user_id != $2",
                    [update.email.trim(), userId],
                );
                if ((dupEmail[0]?.count ?? 0) > 0) {
                    throw new Error(`Email "${update.email}" уже используется`);
                }
            }

            if (update.password_hash) {
                await db.execute(
                    `
                        UPDATE users
                        SET login = $1,
                            full_name = $2,
                            email = $3,
                            telegram_id = $4,
                            is_blocked = $5,
                            password_hash = $6
                        WHERE user_id = $7
                    `,
                    [
                        update.login.trim(),
                        update.full_name,
                        update.email,
                        update.telegram_id,
                        update.is_blocked,
                        update.password_hash,
                        userId,
                    ],
                );
            } else {
                await db.execute(
                    `
                        UPDATE users
                        SET login = $1,
                            full_name = $2,
                            email = $3,
                            telegram_id = $4,
                            is_blocked = $5
                        WHERE user_id = $6
                    `,
                    [
                        update.login.trim(),
                        update.full_name,
                        update.email,
                        update.telegram_id,
                        update.is_blocked,
                        userId,
                    ],
                );
            }

            await db.execute("DELETE FROM user_roles WHERE user_id = $1", [userId]);
            await Promise.all(
                update.role_ids.map((roleId) =>
                    db.execute("INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)", [
                        userId,
                        roleId,
                    ]),
                ),
            );
        },
        onSuccess: async (_, { userId }) => {
            await queryClient.invalidateQueries({ queryKey: userKeys.lists() });
            await queryClient.invalidateQueries({ queryKey: userKeys.detail(userId) });
        },
    });
};
