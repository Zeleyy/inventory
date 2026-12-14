import { useState } from "react";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal } from "@/shared/ui";
import { useCreateCustomer } from "@/entities/customer";
import { toast } from "sonner";

export const CreateCustomerModal = ({ onClose }: ModalComponentProps<"createCustomer">) => {
    const { mutate: createCustomer, isPending } = useCreateCustomer();

    const [draft, setDraft] = useState({
        customerName: "",
        contactPerson: "",
        phone: "",
        email: "",
    });

    const handleCreate = () => {
        if (!draft.customerName.trim()) {
            toast.error("Укажите название компании или ФИО клиента");
            return;
        }

        createCustomer(
            {
                customer_name: draft.customerName.trim(),
                contact_person: draft.contactPerson.trim() || null,
                phone: draft.phone.trim() || null,
                email: draft.email.trim() || null,
            },
            {
                onSuccess: () => {
                    toast.success("Клиент добавлен");
                    onClose();
                },
                onError: (err) => {
                    toast.error(err instanceof Error ? err.message : "Ошибка при создании клиента");
                },
            },
        );
    };

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title="Добавление клиента"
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
            <Flex direction="column" gap="sm">
                <InputLabel
                    label="Название / ФИО *"
                    placeholder="ООО «Вектор»"
                    value={draft.customerName}
                    onChange={(e) => setDraft((p) => ({ ...p, customerName: e.target.value }))}
                    required
                />
                <InputLabel
                    label="Контактное лицо"
                    placeholder="Иванов Сергей"
                    value={draft.contactPerson}
                    onChange={(e) => setDraft((p) => ({ ...p, contactPerson: e.target.value }))}
                />
                <InputLabel
                    label="Телефон"
                    type="tel"
                    placeholder="+7 (900) 111-22-33"
                    value={draft.phone}
                    onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                />
                <InputLabel
                    label="Email"
                    type="email"
                    placeholder="zakaz@vektor.ru"
                    value={draft.email}
                    onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
                />
            </Flex>
        </Modal>
    );
};
