import { useMutation } from "@tanstack/react-query";
import type { CreateUserInput } from "./types";
import { getDb, queryClient } from "@/shared/api";
import { userKeys } from "../api";

export const useCreateUser = () => {
    return useMutation({
        mutationFn: async (data: CreateUserInput) => {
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

            await db.execute(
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
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: userKeys.lists() });
        },
    });
};
