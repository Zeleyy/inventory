import { useMutation } from "@tanstack/react-query";
import type { SupplierInput } from "./types";
import { getDb, queryClient } from "@/shared/api";
import { supplierKeys } from "../api";

export const useUpdateSupplier = () => {
    return useMutation({
        mutationFn: async ({
            supplierId,
            update,
        }: {
            supplierId: number;
            update: SupplierInput;
        }) => {
            const db = await getDb();
            await db.execute(
                `
                    UPDATE suppliers
                    SET company_name = $1,
                        contact_person = $2,
                        phone = $3,
                        email = $4
                    WHERE supplier_id = $5
                `,
                [
                    update.company_name,
                    update.contact_person,
                    update.phone,
                    update.email,
                    supplierId,
                ],
            );
        },
        onSuccess: async (_, { supplierId }) => {
            await queryClient.invalidateQueries({ queryKey: supplierKeys.list() });
            await queryClient.invalidateQueries({ queryKey: supplierKeys.detail(supplierId) });
        },
    });
};
