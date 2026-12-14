import { useQuery } from "@tanstack/react-query";
import { customerKeys } from "../api";
import { getDb } from "@/shared/api";
import type { Customer } from "./types";

export const useCustomer = (customerId: number) => {
    return useQuery({
        queryKey: customerKeys.detail(customerId),
        enabled: Number.isFinite(customerId),
        queryFn: async () => {
            const db = await getDb();
            const rows = await db.select<Customer[]>(
                `
                    SELECT
                        customer_id,
                        customer_name,
                        contact_person,
                        phone,
                        email
                    FROM customers
                    WHERE customer_id = $1
                `,
                [customerId],
            );
            return rows[0] ?? null;
        },
    });
};
