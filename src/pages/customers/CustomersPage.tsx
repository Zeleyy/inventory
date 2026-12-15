import styles from "./CustomersPage.module.scss";
import { useCallback, useMemo, useState } from "react";
import { Button, Flex, Input, SpinnerLoader } from "@/shared/ui";
import { useCustomers, useDeleteCustomer, type Customer } from "@/entities/customer";
import { confirm, useModalStore } from "@/shared/lib/stores";
import { toast } from "sonner";

export const CustomersPage = () => {
    const [search, setSearch] = useState("");
    const { data: customers = [], isLoading } = useCustomers();
    const { mutateAsync: deleteCustomer } = useDeleteCustomer();
    const openModal = useModalStore((s) => s.openModal);

    const filteredCustomers = useMemo(() => {
        const query = search.trim().toLowerCase();
        return customers.filter(
            (c) =>
                c.customer_name.toLowerCase().includes(query) ||
                (c.contact_person ?? "").toLowerCase().includes(query) ||
                (c.phone ?? "").toLowerCase().includes(query) ||
                (c.email ?? "").toLowerCase().includes(query),
        );
    }, [customers, search]);

    const deleteHandle = useCallback(
        async (customer: Customer) => {
            const ok = await confirm({
                title: "Удалить клиента?",
                description: `Вы уверены, что хотите удалить клиента "${customer.customer_name}"?`,
                cancelLabel: "Отменить",
                confirmLabel: "Удалить",
                variant: "danger",
            });
            if (!ok) return;

            try {
                await deleteCustomer(customer.customer_id);
                toast.success("Клиент удалён");
            } catch (err) {
                toast.error(err instanceof Error ? err.message : "Ошибка при удалении");
            }
        },
        [deleteCustomer],
    );

    const updateHandle = useCallback(
        (customerId: number) => {
            openModal("updateCustomer", { customerId });
        },
        [openModal],
    );

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Клиенты</h1>
                <Button onClick={() => openModal("createCustomer", {})}>+ Добавить клиента</Button>
            </Flex>

            <Flex align="center" gap="md" className={styles.card}>
                <Input
                    placeholder="Поиск по названию, контакту, телефону или email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                {isLoading ? (
                    <SpinnerLoader />
                ) : (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Клиент</th>
                                <th>Контактное лицо</th>
                                <th>Телефон</th>
                                <th>Email</th>
                                <th>Действия</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredCustomers.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className={styles.muted}>
                                        Клиенты не найдены
                                    </td>
                                </tr>
                            ) : (
                                filteredCustomers.map((customer) => (
                                    <tr key={customer.customer_id}>
                                        <td className={styles.muted}>{customer.customer_id}</td>
                                        <td>{customer.customer_name}</td>
                                        <td className={styles.muted}>
                                            {customer.contact_person || "—"}
                                        </td>
                                        <td>{customer.phone || "—"}</td>
                                        <td className={styles.muted}>{customer.email || "—"}</td>
                                        <td>
                                            <Flex gap="xs">
                                                <Button
                                                    variant="secondary"
                                                    onClick={() =>
                                                        updateHandle(customer.customer_id)
                                                    }
                                                >
                                                    Изменить
                                                </Button>
                                                <Button
                                                    variant="secondary"
                                                    onClick={() => void deleteHandle(customer)}
                                                >
                                                    Удалить
                                                </Button>
                                            </Flex>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </Flex>
        </Flex>
    );
};
