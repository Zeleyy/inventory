import { getDb, queryClient } from "@/shared/api";
import { userKeys } from "../api";
import type { UpdateUserInput } from "./types";
import { useMutation } from "@tanstack/react-query";

export const useUpdateUser = () => {
    return useMutation({
        mutationFn: async ({ userId, update }: { userId: number; update: UpdateUserInput }) => {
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

            const fields: string[] = [
                "login = $1",
                "full_name = $2",
                "email = $3",
                "telegram_id = $4",
                "is_blocked = $5",
            ];
            const params: any[] = [
                update.login.trim(),
                update.full_name,
                update.email,
                update.telegram_id,
                update.is_blocked,
            ];

            if (update.passwordHash !== undefined) {
                params.push(update.passwordHash);
                fields.push(`password_hash = $${params.length}`);
            }

            params.push(userId);
            const userIdParam = `$${params.length}`;

            await db.execute(
                `UPDATE users SET ${fields.join(", ")} WHERE user_id = ${userIdParam}`,
                params,
            );
        },
        onSuccess: (_, { userId }) => {
            queryClient.invalidateQueries({ queryKey: userKeys.lists() });
            queryClient.invalidateQueries({ queryKey: userKeys.detail(userId) });
        },
    });
};
