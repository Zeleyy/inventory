import { useQuery } from "@tanstack/react-query";
import { userKeys } from "../api";
import { getDb } from "@/shared/api";
import type { RoleItem } from "@/entities/auth";

export const useRoles = () => {
    return useQuery({
        queryKey: userKeys.roles(),
        queryFn: async () => {
            const db = await getDb();
            return await db.select<RoleItem[]>(
                "SELECT role_id, role_name FROM roles ORDER BY role_id ASC",
            );
        },
    });
};
