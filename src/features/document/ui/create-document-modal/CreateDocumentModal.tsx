import { useState } from "react";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, Select } from "@/shared/ui";
import { useCreateDocument, DocumentType, DocumentStatus } from "@/entities/document";
import { useWarehouses } from "@/entities/warehouse";
import { useSuppliers } from "@/entities/supplier";
import { useProducts } from "@/entities/product";
import { useUsers } from "@/entities/user";
import { toast } from "sonner";

const DOC_TYPE_OPTIONS: { value: DocumentType; label: string }[] = [
    { value: DocumentType.Receipt, label: "Приходная накладная" },
    { value: DocumentType.Issue, label: "Расходная накладная" },
    { value: DocumentType.Sale, label: "Реализация (продажа)" },
    { value: DocumentType.Return, label: "Возврат" },
    { value: DocumentType.Order, label: "Заказ поставщику" },
];

const DOC_STATUS_OPTIONS: { value: DocumentStatus; label: string }[] = [
    { value: DocumentStatus.Draft, label: "Черновик" },
    { value: DocumentStatus.Posted, label: "Проведён" },
    { value: DocumentStatus.Paid, label: "Оплачен" },
];

interface DraftItemRow {
    key: number;
    productId: string;
    quantity: string;
    price: string;
    discount: string;
}

export const CreateDocumentModal = ({ onClose }: ModalComponentProps<"createDocument">) => {
    const { mutate: createDocument, isPending } = useCreateDocument();
    const { data: warehouses = [] } = useWarehouses();
    const { data: suppliers = [] } = useSuppliers();
    const { data: products = [] } = useProducts();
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

    const [items, setItems] = useState<DraftItemRow[]>([
        { key: 1, productId: "", quantity: "1", price: "0", discount: "0" },
    ]);

    const addItemRow = () => {
        setItems((prev) => [
            ...prev,
            { key: Date.now(), productId: "", quantity: "1", price: "0", discount: "0" },
        ]);
    };

    const removeItemRow = (key: number) => {
        setItems((prev) => prev.filter((row) => row.key !== key));
    };

    const handleItemProductChange = (key: number, productId: string) => {
        const product = products.find((p) => String(p.product_id) === productId);
        const defaultPrice = product
            ? draft.docType === DocumentType.Receipt || draft.docType === DocumentType.Order
                ? product.purchase_price
                : product.sale_price
            : 0;

        setItems((prev) =>
            prev.map((row) =>
                row.key === key ? { ...row, productId, price: String(defaultPrice) } : row,
            ),
        );
    };

    const updateItemField = (
        key: number,
        field: "quantity" | "price" | "discount",
        value: string,
    ) => {
        setItems((prev) => prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)));
    };

    const itemsSubtotal = items.reduce((sum, row) => {
        const q = Number(row.quantity) || 0;
        const p = Number(row.price) || 0;
        const d = Number(row.discount) || 0;
        return sum + Math.max(0, q * p - d);
    }, 0);

    const docDiscount = Math.max(0, Number(draft.discountAmount) || 0);
    const grandTotal = Math.max(0, itemsSubtotal - docDiscount);

    const handleCreate = () => {
        if (items.length === 0) {
            toast.error("Добавьте хотя бы одну позицию");
            return;
        }

        const parsedItems = [];
        for (const row of items) {
            if (!row.productId) {
                toast.error("Выберите товар во всех строках");
                return;
            }
            const quantity = Number(row.quantity);
            const price = Number(row.price);
            const discount = Number(row.discount) || 0;

            if (Number.isNaN(quantity) || quantity <= 0) {
                toast.error("Количество в позиции должно быть больше 0");
                return;
            }
            if (Number.isNaN(price) || price < 0) {
                toast.error("Цена не может быть отрицательной");
                return;
            }
            if (discount < 0) {
                toast.error("Скидка не может быть отрицательной");
                return;
            }

            const prod = products.find((p) => String(p.product_id) === row.productId);
            parsedItems.push({
                product_id: Number(row.productId),
                quantity,
                price,
                cost: prod ? prod.purchase_price : null,
                discount,
            });
        }

        createDocument(
            {
                doc_type: draft.docType,
                status: draft.status,
                warehouse_id: draft.warehouseId ? Number(draft.warehouseId) : null,
                supplier_id: draft.supplierId ? Number(draft.supplierId) : null,
                manager_id: draft.managerId ? Number(draft.managerId) : null,
                due_date: draft.dueDate ? new Date(draft.dueDate).getTime() : null,
                discount_amount: docDiscount,
                items: parsedItems,
            },
            {
                onSuccess: () => {
                    toast.success("Документ создан");
                    onClose();
                },
                onError: (err) => {
                    toast.error(err instanceof Error ? err.message : "Ошибка создания документа");
                },
            },
        );
    };

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title="Новый документ"
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button onClick={handleCreate} disabled={isPending}>
                        Создать ({grandTotal.toLocaleString()} ₽)
                    </Button>
                </Flex>
            }
        >
            <Flex direction="column" gap="md">
                <Flex gap="sm" wrap="wrap">
                    <Flex direction="column" gap="xs" style={{ flex: 1, minWidth: 180 }}>
                        <label style={{ fontSize: "0.875rem" }}>Тип документа *</label>
                        <Select
                            value={draft.docType}
                            onChange={(val) =>
                                setDraft((p) => ({ ...p, docType: val as DocumentType }))
                            }
                            options={DOC_TYPE_OPTIONS}
                        />
                    </Flex>

                    <Flex direction="column" gap="xs" style={{ flex: 1, minWidth: 160 }}>
                        <label style={{ fontSize: "0.875rem" }}>Статус</label>
                        <Select
                            value={draft.status}
                            onChange={(val) =>
                                setDraft((p) => ({ ...p, status: val as DocumentStatus }))
                            }
                            options={DOC_STATUS_OPTIONS}
                        />
                    </Flex>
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
                            onChange={(val) => setDraft((p) => ({ ...p, supplierId: String(val) }))}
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

                <Flex gap="sm" align="flex-end">
                    <Flex direction="column" gap="xs" style={{ flex: 1 }}>
                        <label style={{ fontSize: "0.875rem" }}>Ответственный</label>
                        <Select
                            value={draft.managerId}
                            onChange={(val) => setDraft((p) => ({ ...p, managerId: String(val) }))}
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

                <Flex direction="column" gap="xs">
                    <Flex justify="space-between" align="center">
                        <strong style={{ fontSize: "0.875rem" }}>Позиции документа</strong>
                        <Button variant="secondary" onClick={addItemRow}>
                            + Добавить строку
                        </Button>
                    </Flex>

                    {items.map((row) => (
                        <Flex key={row.key} gap="xs" align="flex-end">
                            <Select
                                value={row.productId}
                                onChange={(val) => handleItemProductChange(row.key, String(val))}
                                options={[
                                    { value: "", label: "Товар..." },
                                    ...products.map((p) => ({
                                        value: String(p.product_id),
                                        label: `${p.sku} — ${p.product_name}`,
                                    })),
                                ]}
                            />
                            <InputLabel
                                label="Кол-во"
                                type="number"
                                min={0.01}
                                step="any"
                                placeholder="Кол-во"
                                style={{ minWidth: 80 }}
                                value={row.quantity}
                                onChange={(e) =>
                                    updateItemField(row.key, "quantity", e.target.value)
                                }
                            />
                            <InputLabel
                                label="Цена"
                                type="number"
                                min={0}
                                step="any"
                                placeholder="Цена"
                                style={{ minWidth: 100 }}
                                value={row.price}
                                onChange={(e) => updateItemField(row.key, "price", e.target.value)}
                            />
                            <InputLabel
                                label="Скидка"
                                type="number"
                                min={0}
                                step="any"
                                placeholder="Скидка"
                                style={{ minWidth: 85 }}
                                value={row.discount}
                                onChange={(e) =>
                                    updateItemField(row.key, "discount", e.target.value)
                                }
                            />
                            {items.length > 1 && (
                                <Button variant="secondary" onClick={() => removeItemRow(row.key)}>
                                    ✕
                                </Button>
                            )}
                        </Flex>
                    ))}
                </Flex>
            </Flex>
        </Modal>
    );
};
