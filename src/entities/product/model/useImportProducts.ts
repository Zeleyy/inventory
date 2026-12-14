import { importProductsWithDialog } from "@/features/product";
import { queryClient } from "@/shared/api";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { productKeys } from "../api";
import { stockKeys } from "@/entities/stock";
import { categoryKeys } from "@/entities/category";
import { supplierKeys } from "@/entities/supplier";

export const useImportProducts = () => {
    return useMutation({
        mutationFn: importProductsWithDialog,
        onSuccess: async (report) => {
            if (report.cancelled) return;

            if (report.errors.length > 0) {
                toast.error(`Ошибка импорта:\n${report.errors.slice(0, 3).join("\n")}`);
                return;
            }

            await Promise.all([
                queryClient.invalidateQueries({ queryKey: productKeys.all }),
                queryClient.invalidateQueries({ queryKey: stockKeys.all }),
                queryClient.invalidateQueries({ queryKey: categoryKeys.all }),
                queryClient.invalidateQueries({ queryKey: supplierKeys.all }),
            ]);

            toast.success(
                `Импорт завершён: добавлено ${report.added}, обновлено ${report.updated}`,
            );
        },
        onError: (err) => {
            toast.error(`Не удалось выполнить импорт: ${err.message}`);
        },
    });
};
