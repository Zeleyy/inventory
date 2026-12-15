import { useState } from "react";
import { toast } from "sonner";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, Select } from "@/shared/ui";
import { MovementType, useCreateMovement } from "@/entities/movement";
import { useProducts } from "@/entities/product";
import { useWarehouses } from "@/entities/warehouse";
import { useSuppliers } from "@/entities/supplier";

const OPERATION_OPTIONS: { value: MovementType; label: string }[] = [
    { value: MovementType.Receipt, label: "Приход (поступление)" },
    { value: MovementType.Issue, label: "Расход (отгрузка)" },
    { value: MovementType.Transfer, label: "Перемещение между складами" },
    { value: MovementType.Writeoff, label: "Списание" },
    { value: MovementType.Inventory, label: "Инвентаризация (факт)" },
];

export const CreateMovementModal = ({ onClose }: ModalComponentProps<"createMovement">) => {
    const { mutate: createMovement, isPending } = useCreateMovement();
    const { data: products = [] } = useProducts();
    const { data: warehouses = [] } = useWarehouses();
    const { data: suppliers = [] } = useSuppliers();

    const [draft, setDraft] = useState<{
        operationType: MovementType;
        productId: string;
        warehouseId: string;
        targetWarehouseId: string;
        quantity: string;
        documentNumber: string;
        supplierId: string;
        reason: string;
    }>({
        operationType: MovementType.Receipt,
        productId: "",
        warehouseId: "",
        targetWarehouseId: "",
        quantity: "",
        documentNumber: "",
        supplierId: "",
        reason: "",
    });

    const selectedProduct = products.find((p) => String(p.product_id) === draft.productId);

    const handleProductChange = (val: string) => {
        const found = products.find((p) => String(p.product_id) === val);
        setDraft((p) => ({
            ...p,
            productId: val,
            supplierId: found?.supplier_id ? String(found.supplier_id) : p.supplierId,
        }));
    };

    const handleCreate = () => {
        if (!draft.productId) {
            toast.error("Выберите товар");
            return;
        }
        if (!draft.warehouseId) {
            toast.error("Выберите склад");
            return;
        }
        if (draft.operationType === MovementType.Transfer && !draft.targetWarehouseId) {
            toast.error("Выберите склад-получатель");
            return;
        }

        const qty = Number(draft.quantity);
        if (draft.quantity.trim() === "" || Number.isNaN(qty) || qty <= 0) {
            toast.error("Количество должно быть больше 0");
            return;
        }

        createMovement(
            {
                product_id: Number(draft.productId),
                warehouse_id: Number(draft.warehouseId),
                target_warehouse_id:
                    draft.operationType === MovementType.Transfer && draft.targetWarehouseId
                        ? Number(draft.targetWarehouseId)
                        : null,
                operation_type: draft.operationType,
                quantity: qty,
                document_number: draft.documentNumber.trim() || null,
                supplier_id:
                    draft.operationType === MovementType.Receipt && draft.supplierId
                        ? Number(draft.supplierId)
                        : null,
                reason: draft.reason.trim() || null,
            },
            {
                onSuccess: () => {
                    toast.success("Операция успешно проведена");
                    onClose();
                },
                onError: (err) => {
                    toast.error(err instanceof Error ? err.message : "Ошибка проведения операции");
                },
            },
        );
    };

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title="Новая операция"
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button onClick={handleCreate} disabled={isPending}>
                        Провести
                    </Button>
                </Flex>
            }
        >
            <Flex direction="column" gap="sm">
                <Flex direction="column" gap="xs">
                    <label style={{ fontSize: "0.875rem" }}>Тип операции *</label>
                    <Select<MovementType>
                        value={draft.operationType}
                        onChange={(val) => setDraft((p) => ({ ...p, operationType: val }))}
                        options={OPERATION_OPTIONS}
                    />
                </Flex>

                <Flex direction="column" gap="xs">
                    <label style={{ fontSize: "0.875rem" }}>Товар *</label>
                    <Select
                        value={draft.productId}
                        onChange={(val) => handleProductChange(String(val))}
                        options={[
                            { value: "", label: "Выберите товар..." },
                            ...products.map((p) => ({
                                value: String(p.product_id),
                                label: `${p.sku} — ${p.product_name} (ост: ${p.total_quantity} ${p.unit})`,
                            })),
                        ]}
                    />
                </Flex>

                <Flex direction="column" gap="xs">
                    <label style={{ fontSize: "0.875rem" }}>
                        {draft.operationType === MovementType.Transfer
                            ? "Склад-отправитель *"
                            : "Склад *"}
                    </label>
                    <Select
                        value={draft.warehouseId}
                        onChange={(val) => setDraft((p) => ({ ...p, warehouseId: String(val) }))}
                        options={[
                            { value: "", label: "Выберите склад..." },
                            ...warehouses.map((w) => ({
                                value: String(w.warehouse_id),
                                label: w.warehouse_name,
                            })),
                        ]}
                    />
                </Flex>

                {draft.operationType === MovementType.Transfer && (
                    <Flex direction="column" gap="xs">
                        <label style={{ fontSize: "0.875rem" }}>Склад-получатель *</label>
                        <Select
                            value={draft.targetWarehouseId}
                            onChange={(val) =>
                                setDraft((p) => ({ ...p, targetWarehouseId: String(val) }))
                            }
                            options={[
                                { value: "", label: "Выберите склад-получатель..." },
                                ...warehouses
                                    .filter((w) => String(w.warehouse_id) !== draft.warehouseId)
                                    .map((w) => ({
                                        value: String(w.warehouse_id),
                                        label: w.warehouse_name,
                                    })),
                            ]}
                        />
                    </Flex>
                )}

                <Flex gap="sm">
                    <InputLabel
                        label={
                            draft.operationType === MovementType.Inventory
                                ? `Фактический остаток (${selectedProduct?.unit ?? "шт"}) *`
                                : `Количество (${selectedProduct?.unit ?? "шт"}) *`
                        }
                        type="number"
                        min={0.01}
                        step="any"
                        placeholder="0"
                        value={draft.quantity}
                        onChange={(e) => setDraft((p) => ({ ...p, quantity: e.target.value }))}
                        required
                    />
                    <InputLabel
                        label="Номер документа"
                        placeholder="ПН-0001 / РН-0001"
                        value={draft.documentNumber}
                        onChange={(e) =>
                            setDraft((p) => ({ ...p, documentNumber: e.target.value }))
                        }
                    />
                </Flex>

                {draft.operationType === MovementType.Receipt && (
                    <Flex direction="column" gap="xs">
                        <label style={{ fontSize: "0.875rem" }}>Поставщик</label>
                        <Select
                            value={draft.supplierId}
                            onChange={(val) => setDraft((p) => ({ ...p, supplierId: String(val) }))}
                            options={[
                                { value: "", label: "Не указан" },
                                ...suppliers.map((s) => ({
                                    value: String(s.supplier_id),
                                    label: s.company_name,
                                })),
                            ]}
                        />
                    </Flex>
                )}

                <InputLabel
                    label="Причина / Комментарий"
                    placeholder="Например: Поставка по договору, инвентаризация..."
                    value={draft.reason}
                    onChange={(e) => setDraft((p) => ({ ...p, reason: e.target.value }))}
                />
            </Flex>
        </Modal>
    );
};
