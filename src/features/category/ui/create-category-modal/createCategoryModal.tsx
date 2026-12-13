import { useState } from "react";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal } from "@/shared/ui";
import { useCreateCategory } from "@/entities/category";

export const createCategoryModal = ({ onClose }: ModalComponentProps<"createCategory">) => {
    const { mutate: createCategory, isPending } = useCreateCategory();

    const [draft, setDraft] = useState({ categoryName: "", description: "" });

    const handleCreate = () => {
        createCategory(
            {
                category_name: draft.categoryName,
                description: draft.description,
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
            title={"Добавление категории"}
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button onClick={handleCreate} disabled={isPending}>
                        Сохранить
                    </Button>
                </Flex>
            }
        >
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
        </Modal>
    );
};
