import { getDb, queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { documentKeys, recalculateDocumentTotal } from "../api";

export const useRemoveDocumentItem = () => {
    return useMutation({
        mutationFn: async ({
            documentId,
            documentItemId,
        }: {
            documentId: number;
            documentItemId: number;
        }) => {
            const db = await getDb();
            await db.execute("DELETE FROM document_items WHERE document_item_id = $1", [
                documentItemId,
            ]);
            await recalculateDocumentTotal(db, documentId);
        },
        onSuccess: async (_, { documentId }) => {
            await queryClient.invalidateQueries({ queryKey: documentKeys.detail(documentId) });
            await queryClient.invalidateQueries({ queryKey: documentKeys.lists() });
        },
    });
};
