import { useState } from "react";
import { useSupplier, useUpdateSupplier } from "@/entities/supplier";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, SpinnerLoader } from "@/shared/ui";

export const UpdateSupplierModal = ({
    supplierId,
    onClose,
}: ModalComponentProps<"updateSupplier">) => {
    const { data: supplier, isLoading } = useSupplier(supplierId);
    const { mutate: updateSupplier, isPending } = useUpdateSupplier();

    const [draft, setDraft] = useState({
        companyName: "",
        contactPerson: "",
        phone: "",
        email: "",
    });

    const [filledFor, setFilledFor] = useState<number | null>(null);

    if (supplier && filledFor !== supplierId) {
        setFilledFor(supplierId);
        setDraft({
            companyName: supplier.company_name ?? "",
            contactPerson: supplier.contact_person ?? "",
            phone: supplier.phone ?? "",
            email: supplier.email ?? "",
        });
    }

    const handleUpdate = () => {
        if (!supplier) return;

        updateSupplier(
            {
                supplierId,
                update: {
                    company_name: draft.companyName.trim(),
                    contact_person: draft.contactPerson.trim() || null,
                    phone: draft.phone.trim() || null,
                    email: draft.email.trim() || null,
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
            title={"Редактирование поставщика"}
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button
                        onClick={handleUpdate}
                        disabled={isPending || isLoading || !supplier || !draft.companyName.trim()}
                    >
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
                        label="Название компании"
                        placeholder="ООО «Ромашка»"
                        value={draft.companyName}
                        onChange={(e) => setDraft((p) => ({ ...p, companyName: e.target.value }))}
                    />
                    <InputLabel
                        label="Контактное лицо"
                        placeholder="Иванов Иван"
                        value={draft.contactPerson}
                        onChange={(e) => setDraft((p) => ({ ...p, contactPerson: e.target.value }))}
                    />
                    <InputLabel
                        label="Телефон"
                        type="tel"
                        placeholder="+7 (999) 000-00-00"
                        value={draft.phone}
                        onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                    />
                    <InputLabel
                        label="Email"
                        type="email"
                        placeholder="info@company.ru"
                        value={draft.email}
                        onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
                    />
                </>
            )}
        </Modal>
    );
};
