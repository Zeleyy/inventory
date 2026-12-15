import { useMutation } from "@tanstack/react-query";
import type { SupplierInput } from "./types";
import { getDb, queryClient } from "@/shared/api";
import { supplierKeys } from "../api";

export const useCreateSupplier = () => {
    return useMutation({
        mutationFn: async (data: SupplierInput) => {
            const db = await getDb();
            await db.execute(
                `
                    INSERT INTO suppliers (company_name, contact_person, phone, email)
                    VALUES ($1, $2, $3, $4)
                `,
                [data.company_name, data.contact_person, data.phone, data.email],
            );
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: supplierKeys.list() });
        },
    });
};
