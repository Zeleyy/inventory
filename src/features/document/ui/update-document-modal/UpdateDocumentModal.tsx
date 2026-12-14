import { DocumentStatus, DocumentType, useDocument, useUpdateDocument } from "@/entities/document";
import { useSuppliers } from "@/entities/supplier";
import { useUsers } from "@/entities/user";
import { useWarehouses } from "@/entities/warehouse";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, Select, SpinnerLoader } from "@/shared/ui";
import { useState } from "react";
import { toast } from "sonner";

const DOC_TYPE_OPTIONS: { value: DocumentType; label: string }[] = [
    { value: DocumentType.Receipt, label: "Приходная накладная" },
    { value: DocumentType.Issue, label: "Расходная накладная" },
    { value: DocumentType.Sale, label: "Реализация (продажа)" },
    { value: DocumentType.Return, label: "Возврат" },
    { value: DocumentType.Order, label: "Заказ поставщику" },
];

export const UpdateDocumentModal = ({
    documentId,
    onClose,
}: ModalComponentProps<"updateDocument">) => {
    const { mutate: updateDocument, isPending } = useUpdateDocument();
    const { data: document, isLoading } = useDocument(documentId);
    const { data: warehouses = [] } = useWarehouses();
    const { data: suppliers = [] } = useSuppliers();
    const { data: users = [] } = useUsers();

    const [draft, setDraft] = useState<{
        docType: DocumentType;
        status: DocumentStatus;
        warehouseId: string;
        supplierId: string;
        managerId: string;
        dueDate: string;
        discountAmount: string;
    }>({
        docType: DocumentType.Receipt,
        status: DocumentStatus.Draft,
        warehouseId: "",
        supplierId: "",
        managerId: "",
        dueDate: "",
        discountAmount: "0",
    });

    const [filledFor, setFilledFor] = useState<number | null>(null);

    if (document && filledFor !== documentId) {
        setFilledFor(documentId ?? null);
        setDraft({
            docType: document.doc_type,
            status: document.status,
            warehouseId: document.warehouse_id !== null ? String(document.warehouse_id) : "",
            supplierId: document.supplier_id !== null ? String(document.supplier_id) : "",
            managerId: document.manager_id !== null ? String(document.manager_id) : "",
            dueDate: document.due_date
                ? new Date(document.due_date).toISOString().slice(0, 10)
                : "",
            discountAmount: String(document.discount_amount ?? 0),
        });
    }

    const handleUpdate = () => {
        if (!document) return;

        const discountAmount = Number(draft.discountAmount) || 0;
        if (discountAmount < 0) {
            toast.error("Общая скидка не может быть отрицательной");
            return;
        }

        updateDocument(
            {
                documentId,
                update: {
                    doc_type: draft.docType,
                    status: draft.status,
                    warehouse_id: draft.warehouseId ? Number(draft.warehouseId) : null,
                    supplier_id: draft.supplierId ? Number(draft.supplierId) : null,
                    manager_id: draft.managerId ? Number(draft.managerId) : null,
                    due_date: draft.dueDate ? new Date(draft.dueDate).getTime() : null,
                    discount_amount: discountAmount,
                },
            },
            {
                onSuccess: () => {
                    toast.success("Черновик обновлён");
                    onClose();
                },
                onError: (err) => {
                    toast.error(err instanceof Error ? err.message : "Ошибка обновления документа");
                },
            },
        );
    };

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title="Редактирование черновика"
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button onClick={handleUpdate} disabled={isPending || isLoading || !document}>
                        Сохранить
                    </Button>
                </Flex>
            }
        >
            {isLoading ? (
                <SpinnerLoader />
            ) : (
                <Flex direction="column" gap="md">
                    <Flex direction="column" gap="xs">
                        <label style={{ fontSize: "0.875rem" }}>Тип документа *</label>
                        <Select
                            value={draft.docType}
                            onChange={(val) =>
                                setDraft((p) => ({ ...p, docType: val as DocumentType }))
                            }
                            options={DOC_TYPE_OPTIONS}
                        />
                    </Flex>

                    <Flex gap="sm" wrap="wrap">
                        <Flex direction="column" gap="xs" style={{ flex: 1, minWidth: 180 }}>
                            <label style={{ fontSize: "0.875rem" }}>Склад</label>
                            <Select
                                value={draft.warehouseId}
                                onChange={(val) =>
                                    setDraft((p) => ({ ...p, warehouseId: String(val) }))
                                }
                                options={[
                                    { value: "", label: "Не выбран" },
                                    ...warehouses.map((w) => ({
                                        value: String(w.warehouse_id),
                                        label: w.warehouse_name,
                                    })),
                                ]}
                            />
                        </Flex>

                        <Flex direction="column" gap="xs" style={{ flex: 1, minWidth: 180 }}>
                            <label style={{ fontSize: "0.875rem" }}>Поставщик / Контрагент</label>
                            <Select
                                value={draft.supplierId}
                                onChange={(val) =>
                                    setDraft((p) => ({ ...p, supplierId: String(val) }))
                                }
                                options={[
                                    { value: "", label: "Не выбран" },
                                    ...suppliers.map((s) => ({
                                        value: String(s.supplier_id),
                                        label: s.company_name,
                                    })),
                                ]}
                            />
                        </Flex>
                    </Flex>

                    <Flex gap="sm" align="flex-end" wrap="wrap">
                        <Flex direction="column" gap="xs" style={{ flex: 1, minWidth: 160 }}>
                            <label style={{ fontSize: "0.875rem" }}>Ответственный</label>
                            <Select
                                value={draft.managerId}
                                onChange={(val) =>
                                    setDraft((p) => ({ ...p, managerId: String(val) }))
                                }
                                options={[
                                    { value: "", label: "Не назначен" },
                                    ...users.map((u) => ({
                                        value: String(u.user_id),
                                        label: u.full_name || u.login,
                                    })),
                                ]}
                            />
                        </Flex>

                        <InputLabel
                            label="Срок оплаты (до)"
                            type="date"
                            value={draft.dueDate}
                            onChange={(e) => setDraft((p) => ({ ...p, dueDate: e.target.value }))}
                        />

                        <InputLabel
                            label="Общая скидка (₽)"
                            type="number"
                            min={0}
                            step="any"
                            value={draft.discountAmount}
                            onChange={(e) =>
                                setDraft((p) => ({ ...p, discountAmount: e.target.value }))
                            }
                        />
                    </Flex>
                </Flex>
            )}
        </Modal>
    );
};
