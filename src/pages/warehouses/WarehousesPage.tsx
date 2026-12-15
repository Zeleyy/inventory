import styles from "./WarehousesPage.module.scss";
import { useCallback, useMemo, useState } from "react";
import { Button, Flex, Input } from "@/shared/ui";
import { useWarehouses, useDeleteWarehouse, type Warehouse } from "@/entities/warehouse";
import { confirm, useModalStore } from "@/shared/lib/stores";

export const WarehousesPage = () => {
    const [search, setSearch] = useState("");
    const { data: warehouses } = useWarehouses();
    const { mutateAsync: deleteWarehouse } = useDeleteWarehouse();
    const openModal = useModalStore((s) => s.openModal);

    const filteredWarehouses = useMemo(() => {
        const query = search.trim().toLowerCase();
        return warehouses === undefined
            ? []
            : warehouses.filter(
                  (w) =>
                      w.warehouse_name.toLowerCase().includes(query) ||
                      (w.address ?? "").toLowerCase().includes(query),
              );
    }, [warehouses, search]);

    const deleteHandle = useCallback(
        async (warehouse: Warehouse) => {
            const ok = await confirm({
                title: "Удалить склад?",
                description: `Вы уверены что хотите удалить склад "${warehouse.warehouse_name}"`,
                cancelLabel: "Отменить",
                confirmLabel: "Удалить",
                variant: "danger",
            });
            if (!ok) return;
            await deleteWarehouse(warehouse.warehouse_id);
        },
        [deleteWarehouse],
    );

    const updateHandle = useCallback(
        (warehouseId: number) => {
            openModal("updateWarehouse", { warehouseId });
        },
        [openModal],
    );

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Склады</h1>
                <Button onClick={() => openModal("createWarehouse", {})}>+ Добавить склад</Button>
            </Flex>

            <Flex align="center" gap="md" className={styles.card}>
                <Input
                    placeholder="Поиск по названию или адресу..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Название</th>
                            <th>Адрес</th>
                            <th>Площадь (м²)</th>
                            <th>Стоимость хранения (за м²)</th>
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredWarehouses.map((warehouse) => (
                            <tr key={warehouse.warehouse_id}>
                                <td className={styles.muted}>{warehouse.warehouse_id}</td>
                                <td>{warehouse.warehouse_name}</td>
                                <td className={styles.muted}>{warehouse.address || "—"}</td>
                                <td>{warehouse.area_m2 ?? "—"}</td>
                                <td>{warehouse.storage_cost_per_m2 ?? "—"}</td>
                                <td>
                                    <Flex gap="xs">
                                        <Button
                                            variant="secondary"
                                            onClick={() => updateHandle(warehouse.warehouse_id)}
                                        >
                                            Изменить
                                        </Button>
                                        <Button
                                            variant="secondary"
                                            onClick={() => void deleteHandle(warehouse)}
                                        >
                                            Удалить
                                        </Button>
                                    </Flex>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Flex>
        </Flex>
    );
};
