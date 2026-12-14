import { useQuery } from "@tanstack/react-query";
import { customerKeys } from "../api";
import { getDb } from "@/shared/api";
import type { Customer } from "./types";

export const useCustomers = () => {
    return useQuery({
        queryKey: customerKeys.lists(),
        queryFn: async () => {
            const db = await getDb();
            return await db.select<Customer[]>(
                `
                    SELECT
                        customer_id,
                        customer_name,
                        contact_person,
                        phone,
                        email
                    FROM customers
                    ORDER BY customer_id ASC
                `,
            );
        },
    });
};
