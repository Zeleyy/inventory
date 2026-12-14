import { useEffect, useState } from "react";
import { useCategory, useUpdateCategory } from "@/entities/category";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, SpinnerLoader } from "@/shared/ui";

export const updateCategoryModal = ({
    categoryId,
    onClose,
}: ModalComponentProps<"updateCategory">) => {
    const { data: category, isLoading } = useCategory(categoryId);
    const { mutate: updateCategory, isPending } = useUpdateCategory();

    const [draft, setDraft] = useState({ categoryName: "", description: "" });

    useEffect(() => {
        console.log("effect fired, category =", category);
        if (category) {
            setDraft({
                categoryName: category.category_name ?? "",
                description: category.description ?? "",
            });
        }
    }, [category]);

    const handleUpdate = () => {
        if (!category) return;

        updateCategory(
            {
                categoryId,
                update: {
                    category_name: draft.categoryName,
                    description: draft.description,
                },
            },
            {
                onSuccess: () => {
                    onClose();
                },
            },
        );
    };

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title={"Редактирование категории"}
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button onClick={handleUpdate} disabled={isPending || isLoading || !category}>
                        Сохранить
                    </Button>
                </Flex>
            }
        >
            {isLoading ? (
                <SpinnerLoader />
            ) : (
                <>
                    <InputLabel
                        label="Название"
                        placeholder="Название"
                        value={draft.categoryName}
                        onChange={(e) => setDraft((p) => ({ ...p, categoryName: e.target.value }))}
                    />
                    <InputLabel
                        label="Описание"
                        placeholder="Описание"
                        value={draft.description}
                        onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                    />
                </>
            )}
        </Modal>
    );
};
