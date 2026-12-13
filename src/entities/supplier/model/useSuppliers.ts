import { useQuery } from "@tanstack/react-query";
import { supplierKeys } from "../api";
import { getDb } from "@/shared/api";
import type { Supplier } from "./types";

export const useSuppliers = () => {
    return useQuery({
        queryKey: supplierKeys.list(),
        queryFn: async () => {
            const db = await getDb();

            return await db.select<Supplier[]>(
                `
                    SELECT
                      supplier_id
                      , company_name
                      , contact_person
                      , phone
                      , email
                      , created_at
                    FROM suppliers
                    ORDER BY supplier_id ASC
                `,
            );
        },
    });
};
