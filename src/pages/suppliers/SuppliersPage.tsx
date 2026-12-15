import styles from "./SuppliersPage.module.scss";
import { useCallback, useMemo, useState } from "react";
import { Button, Flex, Input } from "@/shared/ui";
import { useSuppliers, useDeleteSupplier, type Supplier } from "@/entities/supplier";
import { confirm, useModalStore } from "@/shared/lib/stores";

export const SuppliersPage = () => {
    const [search, setSearch] = useState("");
    const { data: suppliers } = useSuppliers();
    const { mutateAsync: deleteSupplier } = useDeleteSupplier();
    const openModal = useModalStore((s) => s.openModal);

    const filteredSuppliers = useMemo(() => {
        const query = search.trim().toLowerCase();
        return suppliers === undefined
            ? []
            : suppliers.filter(
                  (s) =>
                      s.company_name.toLowerCase().includes(query) ||
                      (s.contact_person ?? "").toLowerCase().includes(query) ||
                      (s.phone ?? "").toLowerCase().includes(query) ||
                      (s.email ?? "").toLowerCase().includes(query),
              );
    }, [suppliers, search]);

    const deleteHandle = useCallback(
        async (supplier: Supplier) => {
            const ok = await confirm({
                title: "Удалить поставщика?",
                description: `Вы уверены что хотите удалить поставщика "${supplier.company_name}"`,
                cancelLabel: "Отменить",
                confirmLabel: "Удалить",
                variant: "danger",
            });
            if (!ok) return;
            await deleteSupplier(supplier.supplier_id);
        },
        [deleteSupplier],
    );

    const updateHandle = useCallback(
        (supplierId: number) => {
            openModal("updateSupplier", { supplierId });
        },
        [openModal],
    );

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Поставщики</h1>
                <Button onClick={() => openModal("createSupplier", {})}>
                    + Добавить поставщика
                </Button>
            </Flex>

            <Flex align="center" gap="md" className={styles.card}>
                <Input
                    placeholder="Поиск по компании, контакту, телефону или email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Компания</th>
                            <th>Контактное лицо</th>
                            <th>Телефон</th>
                            <th>Email</th>
                            <th>Добавлен</th>
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredSuppliers.map((supplier) => (
                            <tr key={supplier.supplier_id}>
                                <td className={styles.muted}>{supplier.supplier_id}</td>
                                <td>{supplier.company_name}</td>
                                <td className={styles.muted}>{supplier.contact_person || "—"}</td>
                                <td>{supplier.phone || "—"}</td>
                                <td>{supplier.email || "—"}</td>
                                <td className={styles.muted}>
                                    {new Date(supplier.created_at).toLocaleDateString("ru-RU")}
                                </td>
                                <td>
                                    <Flex gap="xs">
                                        <Button
                                            variant="secondary"
                                            onClick={() => updateHandle(supplier.supplier_id)}
                                        >
                                            Изменить
                                        </Button>
                                        <Button
                                            variant="secondary"
                                            onClick={() => void deleteHandle(supplier)}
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
