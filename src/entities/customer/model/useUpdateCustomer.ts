import { useMutation } from "@tanstack/react-query";
import type { CustomerInput } from "./types";
import { getDb, queryClient } from "@/shared/api";
import { customerKeys } from "../api";

export const useUpdateCustomer = () => {
    return useMutation({
        mutationFn: async ({
            customerId,
            update,
        }: {
            customerId: number;
            update: CustomerInput;
        }) => {
            const db = await getDb();

            if (update.email) {
                const dupEmail = await db.select<{ count: number }[]>(
                    "SELECT COUNT(*) as count FROM customers WHERE LOWER(email) = LOWER($1) AND customer_id != $2",
                    [update.email.trim(), customerId],
                );
                if ((dupEmail[0]?.count ?? 0) > 0) {
                    throw new Error(`Email "${update.email}" уже используется другим клиентом`);
                }
            }

            await db.execute(
                `
                    UPDATE customers
                    SET customer_name = $1,
                        contact_person = $2,
                        phone = $3,
                        email = $4
                    WHERE customer_id = $5
                `,
                [
                    update.customer_name.trim(),
                    update.contact_person,
                    update.phone,
                    update.email,
                    customerId,
                ],
            );
        },
        onSuccess: async (_, { customerId }) => {
            await queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
            await queryClient.invalidateQueries({ queryKey: customerKeys.detail(customerId) });
        },
    });
};
