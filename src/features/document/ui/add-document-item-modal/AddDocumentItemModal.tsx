import { useState } from "react";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, Select } from "@/shared/ui";
import { useAddDocumentItem, DocumentType } from "@/entities/document";
import { useProducts } from "@/entities/product";
import { toast } from "sonner";

export const AddDocumentItemModal = ({
    documentId,
    docType,
    onClose,
}: ModalComponentProps<"addDocumentItem">) => {
    const { mutate: addItem, isPending } = useAddDocumentItem();
    const { data: products = [] } = useProducts();

    const [draft, setDraft] = useState({
        productId: "",
        quantity: "1",
        price: "",
        discount: "0",
    });

    const selectedProduct = products.find((p) => String(p.product_id) === draft.productId);

    const handleProductChange = (val: string) => {
        const found = products.find((p) => String(p.product_id) === val);
        const autoPrice = found
            ? docType === DocumentType.Receipt || docType === DocumentType.Order
                ? found.purchase_price
                : found.sale_price
            : "";

        setDraft((p) => ({
            ...p,
            productId: val,
            price: autoPrice !== "" ? String(autoPrice) : "",
        }));
    };

    const handleAdd = () => {
        if (!draft.productId) {
            toast.error("Выберите товар");
            return;
        }
        const quantity = Number(draft.quantity);
        const price = Number(draft.price);
        const discount = Number(draft.discount) || 0;

        if (Number.isNaN(quantity) || quantity <= 0) {
            toast.error("Количество должно быть больше 0");
            return;
        }
        if (draft.price.trim() === "" || Number.isNaN(price) || price < 0) {
            toast.error("Укажите корректную цену");
            return;
        }
        if (discount < 0) {
            toast.error("Скидка не может быть отрицательной");
            return;
        }

        addItem(
            {
                documentId,
                item: {
                    product_id: Number(draft.productId),
                    quantity,
                    price,
                    cost: selectedProduct ? selectedProduct.purchase_price : null,
                    discount,
                },
            },
            {
                onSuccess: () => {
                    toast.success("Товар добавлен в документ");
                    onClose();
                },
                onError: (err) => {
                    toast.error(err instanceof Error ? err.message : "Ошибка добавления товара");
                },
            },
        );
    };

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title="Добавить товар в документ"
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button onClick={handleAdd} disabled={isPending}>
                        Добавить
                    </Button>
                </Flex>
            }
        >
            <Flex direction="column" gap="sm">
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

                <Flex gap="sm">
                    <InputLabel
                        label={`Количество (${selectedProduct?.unit ?? "шт"}) *`}
                        type="number"
                        min={0.01}
                        step="any"
                        value={draft.quantity}
                        onChange={(e) => setDraft((p) => ({ ...p, quantity: e.target.value }))}
                        required
                    />
                    <InputLabel
                        label="Цена (₽) *"
                        type="number"
                        min={0}
                        step="any"
                        value={draft.price}
                        onChange={(e) => setDraft((p) => ({ ...p, price: e.target.value }))}
                        required
                    />
                    <InputLabel
                        label="Скидка (₽)"
                        type="number"
                        min={0}
                        step="any"
                        value={draft.discount}
                        onChange={(e) => setDraft((p) => ({ ...p, discount: e.target.value }))}
                    />
                </Flex>
            </Flex>
        </Modal>
    );
};
