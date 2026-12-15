import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { customerKeys } from "../api";
import type { CustomerInput } from "./types";

export const useCreateCustomer = () => {
    return useMutation({
        mutationFn: async (data: CustomerInput) => {
            const db = await getDb();

            if (data.email) {
                const dupEmail = await db.select<{ count: number }[]>(
                    "SELECT COUNT(*) as count FROM customers WHERE LOWER(email) = LOWER($1)",
                    [data.email.trim()],
                );
                if ((dupEmail[0]?.count ?? 0) > 0) {
                    throw new Error(`Клиент с email "${data.email}" уже существует`);
                }
            }

            await db.execute(
                `
                    INSERT INTO customers (customer_name, contact_person, phone, email)
                    VALUES ($1, $2, $3, $4)
                `,
                [data.customer_name.trim(), data.contact_person, data.phone, data.email],
            );
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
        },
    });
};
