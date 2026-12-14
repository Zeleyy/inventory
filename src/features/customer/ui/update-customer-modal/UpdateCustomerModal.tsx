import { useState } from "react";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, SpinnerLoader } from "@/shared/ui";
import { useCustomer, useUpdateCustomer } from "@/entities/customer";
import { toast } from "sonner";

export const UpdateCustomerModal = ({
    customerId,
    onClose,
}: ModalComponentProps<"updateCustomer">) => {
    const { data: customer, isLoading } = useCustomer(customerId);
    const { mutate: updateCustomer, isPending } = useUpdateCustomer();

    const [draft, setDraft] = useState({
        customerName: "",
        contactPerson: "",
        phone: "",
        email: "",
    });

    const [filledFor, setFilledFor] = useState<number | null>(null);

    if (customer && filledFor !== customerId) {
        setFilledFor(customerId);
        setDraft({
            customerName: customer.customer_name ?? "",
            contactPerson: customer.contact_person ?? "",
            phone: customer.phone ?? "",
            email: customer.email ?? "",
        });
    }

    const handleUpdate = () => {
        if (!customer) return;

        if (!draft.customerName.trim()) {
            toast.error("Укажите название компании или ФИО клиента");
            return;
        }

        updateCustomer(
            {
                customerId,
                update: {
                    customer_name: draft.customerName.trim(),
                    contact_person: draft.contactPerson.trim() || null,
                    phone: draft.phone.trim() || null,
                    email: draft.email.trim() || null,
                },
            },
            {
                onSuccess: () => {
                    toast.success("Данные клиента обновлены");
                    onClose();
                },
                onError: (err) => {
                    toast.error(err instanceof Error ? err.message : "Ошибка при обновлении");
                },
            },
        );
    };

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title="Редактирование клиента"
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button onClick={handleUpdate} disabled={isPending || isLoading || !customer}>
                        Сохранить
                    </Button>
                </Flex>
            }
        >
            {isLoading ? (
                <SpinnerLoader />
            ) : (
                <Flex direction="column" gap="sm">
                    <InputLabel
                        label="Название / ФИО"
                        value={draft.customerName}
                        onChange={(e) => setDraft((p) => ({ ...p, customerName: e.target.value }))}
                        required
                    />
                    <InputLabel
                        label="Контактное лицо"
                        value={draft.contactPerson}
                        onChange={(e) => setDraft((p) => ({ ...p, contactPerson: e.target.value }))}
                    />
                    <InputLabel
                        label="Телефон"
                        type="tel"
                        value={draft.phone}
                        onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                    />
                    <InputLabel
                        label="Email"
                        type="email"
                        value={draft.email}
                        onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
                    />
                </Flex>
            )}
        </Modal>
    );
};
