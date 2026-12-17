import { useState } from "react";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, Select, SpinnerLoader } from "@/shared/ui";
import { useProduct, useUpdateProduct, validateBarcode } from "@/entities/product";
import { useCategories } from "@/entities/category";
import { useSuppliers } from "@/entities/supplier";
import { toast } from "sonner";

export const UpdateProductModal = ({
    productId,
    onClose,
}: ModalComponentProps<"updateProduct">) => {
    const { data: product, isLoading } = useProduct(productId);
    const { mutate: updateProduct, isPending } = useUpdateProduct();
    const { data: categories = [] } = useCategories();
    const { data: suppliers = [] } = useSuppliers();

    const [draft, setDraft] = useState({
        sku: "",
        productName: "",
        categoryId: "",
        supplierId: "",
        purchasePrice: "",
        salePrice: "",
        unit: "шт",
        minStock: "0",
        minOrderQty: "1",
        barcode: "",
    });

    const [filledFor, setFilledFor] = useState<number | null>(null);

    if (product && filledFor !== productId) {
        setFilledFor(productId);
        setDraft({
            sku: product.sku,
            productName: product.product_name,
            categoryId: product.category_id !== null ? String(product.category_id) : "",
            supplierId: product.supplier_id !== null ? String(product.supplier_id) : "",
            purchasePrice: String(product.purchase_price),
            salePrice: String(product.sale_price),
            unit: product.unit,
            minStock: String(product.min_stock),
            minOrderQty: String(product.min_order_qty),
            barcode: product.barcode,
        });
    }

    const handleUpdate = () => {
        if (!product) return;

        if (!draft.sku.trim() || !draft.productName.trim()) {
            toast.error("Заполните артикул и название товара");
            return;
        }
        if (draft.purchasePrice.trim() === "" || draft.salePrice.trim() === "") {
            toast.error("Укажите цену закупа и цену продажи");
            return;
        }

        const purchasePrice = Number(draft.purchasePrice);
        const salePrice = Number(draft.salePrice);
        const minStock = Number(draft.minStock);
        const minOrderQty = Number(draft.minOrderQty);

        if (Number.isNaN(purchasePrice) || purchasePrice < 0) {
            toast.error("Цена закупа не может быть отрицательной");
            return;
        }
        if (Number.isNaN(salePrice) || salePrice < 0) {
            toast.error("Цена продажи не может быть отрицательной");
            return;
        }
        if (Number.isNaN(minStock) || minStock < 0) {
            toast.error("Минимальный остаток не может быть отрицательным");
            return;
        }
        if (Number.isNaN(minOrderQty) || minOrderQty <= 0) {
            toast.error("Минимальная партия заказа должна быть больше 0");
            return;
        }

        updateProduct(
            {
                productId,
                update: {
                    sku: draft.sku.trim(),
                    product_name: draft.productName.trim(),
                    category_id: draft.categoryId ? Number(draft.categoryId) : null,
                    supplier_id: draft.supplierId ? Number(draft.supplierId) : null,
                    purchase_price: purchasePrice,
                    sale_price: salePrice,
                    unit: draft.unit.trim() || "шт",
                    min_stock: minStock,
                    min_order_qty: minOrderQty,
                    barcode: draft.barcode && validateBarcode(draft.barcode) ? draft.barcode : null,
                },
            },
            {
                onSuccess: () => {
                    toast.success("Товар обновлён");
                    onClose();
                },
            },
        );
    };

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title="Редактирование товара"
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button onClick={handleUpdate} disabled={isPending || isLoading || !product}>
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
                        label="Артикул (SKU)"
                        value={draft.sku}
                        onChange={(e) => setDraft((p) => ({ ...p, sku: e.target.value }))}
                        required
                    />
                    <InputLabel
                        label="Название товара"
                        value={draft.productName}
                        onChange={(e) => setDraft((p) => ({ ...p, productName: e.target.value }))}
                        required
                    />

                    <Flex direction="column" gap="xs">
                        <label style={{ fontSize: "0.875rem" }}>Категория</label>
                        <Select
                            value={draft.categoryId}
                            onChange={(val) => setDraft((p) => ({ ...p, categoryId: val }))}
                            options={[
                                { value: "", label: "Без категории" },
                                ...categories.map((c) => ({
                                    value: String(c.category_id),
                                    label: c.category_name,
                                })),
                            ]}
                        />
                    </Flex>

                    <Flex direction="column" gap="xs">
                        <label style={{ fontSize: "0.875rem" }}>Поставщик</label>
                        <Select
                            value={draft.supplierId}
                            onChange={(val) => setDraft((p) => ({ ...p, supplierId: val }))}
                            options={[
                                { value: "", label: "Не выбран" },
                                ...suppliers.map((s) => ({
                                    value: String(s.supplier_id),
                                    label: s.company_name,
                                })),
                            ]}
                        />
                    </Flex>

                    <Flex gap="sm">
                        <InputLabel
                            label="Цена закупа"
                            type="number"
                            min={0}
                            step="any"
                            value={draft.purchasePrice}
                            onChange={(e) =>
                                setDraft((p) => ({ ...p, purchasePrice: e.target.value }))
                            }
                            required
                        />
                        <InputLabel
                            label="Цена продажи"
                            type="number"
                            min={0}
                            step="any"
                            value={draft.salePrice}
                            onChange={(e) => setDraft((p) => ({ ...p, salePrice: e.target.value }))}
                            required
                        />
                    </Flex>

                    <Flex gap="sm">
                        <InputLabel
                            label="Ед. изм."
                            value={draft.unit}
                            onChange={(e) => setDraft((p) => ({ ...p, unit: e.target.value }))}
                        />
                        <InputLabel
                            label="Мин. остаток"
                            type="number"
                            min={0}
                            step="any"
                            value={draft.minStock}
                            onChange={(e) => setDraft((p) => ({ ...p, minStock: e.target.value }))}
                        />
                        <InputLabel
                            label="Мин. заказ"
                            type="number"
                            min={0.01}
                            step="any"
                            value={draft.minOrderQty}
                            onChange={(e) =>
                                setDraft((p) => ({ ...p, minOrderQty: e.target.value }))
                            }
                        />
                    </Flex>

                    <InputLabel
                        label="Штрих-код"
                        placeholder="0000000000000 (Сгенерируется автоматически если оставить пустым)"
                        value={draft.barcode}
                        onChange={(e) =>
                            setDraft((p) => ({
                                ...p,
                                barcode: e.target.value.replace(/\D/g, "").slice(0, 13),
                            }))
                        }
                        error={
                            validateBarcode(draft.barcode)
                                ? undefined
                                : "Неверный формат штрих-кода он не сохраниться"
                        }
                        maxLength={13}
                    />
                </Flex>
            )}
        </Modal>
    );
};
