import { useState } from "react";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal } from "@/shared/ui";
import { useCreateWarehouse } from "@/entities/warehouse";

export const CreateWarehouseModal = ({ onClose }: ModalComponentProps<"createWarehouse">) => {
    const { mutate: createWarehouse, isPending } = useCreateWarehouse();

    const [draft, setDraft] = useState({
        warehouseName: "",
        address: "",
        areaM2: "",
        storageCostPerM2: "",
    });

    const handleCreate = () => {
        createWarehouse(
            {
                warehouse_name: draft.warehouseName.trim(),
                address: draft.address.trim() || null,
                area_m2: draft.areaM2 === "" ? null : Number(draft.areaM2),
                storage_cost_per_m2:
                    draft.storageCostPerM2 === "" ? null : Number(draft.storageCostPerM2),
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
            title={"Добавление склада"}
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button
                        onClick={handleCreate}
                        disabled={isPending || !draft.warehouseName.trim()}
                    >
                        Сохранить
                    </Button>
                </Flex>
            }
        >
            <InputLabel
                label="Название"
                placeholder="Название"
                value={draft.warehouseName}
                onChange={(e) => setDraft((p) => ({ ...p, warehouseName: e.target.value }))}
            />
            <InputLabel
                label="Адрес"
                placeholder="Адрес"
                value={draft.address}
                onChange={(e) => setDraft((p) => ({ ...p, address: e.target.value }))}
            />
            <InputLabel
                label="Площадь (м²)"
                type="number"
                min={0}
                step="any"
                placeholder="0"
                value={draft.areaM2}
                onChange={(e) => setDraft((p) => ({ ...p, areaM2: e.target.value }))}
            />
            <InputLabel
                label="Стоимость хранения за м²"
                type="number"
                min={0}
                step="any"
                placeholder="0"
                value={draft.storageCostPerM2}
                onChange={(e) => setDraft((p) => ({ ...p, storageCostPerM2: e.target.value }))}
            />
        </Modal>
    );
};
