import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { documentKeys } from "../api";

export const useDeleteDocument = () => {
    return useMutation({
        mutationFn: async (documentId: number) => {
            const db = await getDb();
            await db.execute("DELETE FROM documents WHERE document_id = $1", [documentId]);

            await db.execute(
                `
                    INSERT INTO audit_log (event_type, entity_type, entity_id, action)
                    VALUES ('document_delete', 'document', $1, 'delete')
                `,
                [String(documentId)],
            );
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: documentKeys.lists() });
        },
    });
};
