import styles from "./UsersPage.module.scss";
import { useCallback, useMemo, useState } from "react";
import { Button, Flex, Input, Select } from "@/shared/ui";
import { useUsers, useDeleteUser, useRoles, type User } from "@/entities/user";
import { confirm, useModalStore } from "@/shared/lib/stores";
import { toast } from "sonner";

export const UsersPage = () => {
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("all");

    const { data: users = [] } = useUsers();
    const { data: roles = [] } = useRoles();
    const { mutateAsync: deleteUser } = useDeleteUser();
    const openModal = useModalStore((s) => s.openModal);

    const filteredUsers = useMemo(() => {
        const query = search.trim().toLowerCase();
        return users.filter((u) => {
            const matchesRole =
                roleFilter === "all" || u.roles.some((r) => String(r.role_id) === roleFilter);
            const matchesSearch =
                !query ||
                u.login.toLowerCase().includes(query) ||
                (u.full_name ?? "").toLowerCase().includes(query) ||
                (u.email ?? "").toLowerCase().includes(query) ||
                (u.telegram_id ?? "").toLowerCase().includes(query) ||
                u.roles.some((r) => r.role_name.toLowerCase().includes(query));

            return matchesRole && matchesSearch;
        });
    }, [users, search, roleFilter]);

    const deleteHandle = useCallback(
        async (user: User) => {
            const ok = await confirm({
                title: "Удалить пользователя?",
                description: `Вы уверены, что хотите удалить пользователя "${user.full_name || user.login}"?`,
                cancelLabel: "Отменить",
                confirmLabel: "Удалить",
                variant: "danger",
            });
            if (!ok) return;

            try {
                await deleteUser(user.user_id);
                toast.success("Пользователь удалён");
            } catch (err) {
                toast.error(err instanceof Error ? err.message : "Ошибка при удалении");
            }
        },
        [deleteUser],
    );

    const updateHandle = useCallback(
        (userId: number) => {
            openModal("updateUser", { userId });
        },
        [openModal],
    );

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Пользователи</h1>
                <Button onClick={() => openModal("createUser", {})}>+ Добавить</Button>
            </Flex>

            <Flex align="center" wrap="wrap" gap="md" className={styles.card}>
                <Input
                    placeholder="Поиск по логину, ФИО, email, роли или Telegram..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

                <Select
                    value={roleFilter}
                    onChange={(val) => setRoleFilter(String(val))}
                    options={[
                        { value: "all", label: "Все роли" },
                        ...roles.map((r) => ({
                            value: String(r.role_id),
                            label: r.role_name,
                        })),
                    ]}
                />
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Логин</th>
                            <th>ФИО / Название</th>
                            <th>Роли</th>
                            <th>Email</th>
                            <th>Telegram</th>
                            <th>Статус</th>
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.map((user) => (
                            <tr key={user.user_id}>
                                <td className={styles.muted}>{user.user_id}</td>
                                <td>{user.login}</td>
                                <td>{user.full_name || "—"}</td>
                                <td>
                                    {user.roles.length > 0
                                        ? user.roles.map((r) => r.role_name).join(", ")
                                        : "—"}
                                </td>
                                <td className={styles.muted}>{user.email || "—"}</td>
                                <td className={styles.muted}>{user.telegram_id || "—"}</td>
                                <td className={user.is_blocked === 1 ? styles.debt : ""}>
                                    {user.is_blocked === 1 ? "Заблокирован" : "Активен"}
                                </td>
                                <td>
                                    <Flex gap="xs">
                                        <Button
                                            variant="secondary"
                                            onClick={() => updateHandle(user.user_id)}
                                        >
                                            Изменить
                                        </Button>
                                        <Button
                                            variant="secondary"
                                            onClick={() => void deleteHandle(user)}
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
