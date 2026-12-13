import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { userKeys } from "../api";

export const useDeleteUser = () => {
    return useMutation({
        mutationFn: async (userId: number) => {
            const db = await getDb();
            try {
                await db.execute("DELETE FROM users WHERE user_id = $1", [userId]);
            } catch (err) {
                if (String(err).includes("FOREIGN KEY constraint failed")) {
                    throw new Error(
                        "Невозможно удалить пользователя: есть связанные записи или документы",
                    );
                }
                throw err;
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: userKeys.lists() });
        },
    });
};
