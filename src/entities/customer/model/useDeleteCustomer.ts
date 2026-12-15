import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { customerKeys } from "../api";

export const useDeleteCustomer = () => {
    return useMutation({
        mutationFn: async (customerId: number) => {
            const db = await getDb();
            try {
                await db.execute("DELETE FROM customers WHERE customer_id = $1", [customerId]);
            } catch (err) {
                if (String(err).includes("FOREIGN KEY constraint failed")) {
                    throw new Error(
                        "Невозможно удалить клиента: по нему есть связанные документы",
                        { cause: err },
                    );
                }
                throw err;
            }
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
        },
    });
};
