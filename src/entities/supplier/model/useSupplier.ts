import { useQuery } from "@tanstack/react-query";
import { supplierKeys } from "../api";
import { getDb } from "@/shared/api";
import type { Supplier } from "./types";

export const useSupplier = (supplierId: number) => {
    return useQuery({
        queryKey: supplierKeys.detail(supplierId),
        queryFn: async () => {
            const db = await getDb();
            const rows = await db.select<Supplier[]>(
                `
                    SELECT
                      supplier_id
                      , company_name
                      , contact_person
                      , phone
                      , email
                      , created_at
                    FROM suppliers
                    WHERE supplier_id = $1
                `,
                [supplierId],
            );
            return rows[0] ?? null;
        },
    });
};
