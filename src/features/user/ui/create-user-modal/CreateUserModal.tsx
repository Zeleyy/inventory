import { useState } from "react";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, Select } from "@/shared/ui";
import { useCreateUser, useRoles } from "@/entities/user";
import { toast } from "sonner";
import { invoke } from "@tauri-apps/api/core";

export const CreateUserModal = ({ onClose }: ModalComponentProps<"createUser">) => {
    const { mutate: createUser, isPending } = useCreateUser();
    const { data: roles = [] } = useRoles();

    const [draft, setDraft] = useState({
        login: "",
        password: "",
        fullName: "",
        email: "",
        telegramId: "",
        isBlocked: "0",
        roleIds: [] as number[],
    });

    const toggleRole = (roleId: number) => {
        setDraft((prev) => ({
            ...prev,
            roleIds: prev.roleIds.includes(roleId)
                ? prev.roleIds.filter((id) => id !== roleId)
                : [...prev.roleIds, roleId],
        }));
    };

    const handleCreate = async () => {
        if (!draft.login.trim()) {
            toast.error("Укажите логин");
            return;
        }
        if (!draft.password) {
            toast.error("Укажите пароль");
            return;
        }
        if (draft.roleIds.length === 0) {
            toast.error("Выберите хотя бы одну роль");
            return;
        }

        createUser(
            {
                login: draft.login.trim(),
                password_hash: await invoke<string>("hash_password", { password: draft.password }),
                full_name: draft.fullName.trim() || null,
                email: draft.email.trim() || null,
                telegram_id: draft.telegramId.trim() || null,
                is_blocked: Number(draft.isBlocked) === 1 ? 1 : 0,
                role_ids: draft.roleIds,
            },
            {
                onSuccess: () => {
                    toast.success("Пользователь добавлен");
                    onClose();
                },
                onError: (err) => {
                    toast.error(err instanceof Error ? err.message : "Ошибка при создании");
                },
            },
        );
    };

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title="Добавление пользователя"
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button onClick={() => void handleCreate()} disabled={isPending}>
                        Сохранить
                    </Button>
                </Flex>
            }
        >
            <Flex direction="column" gap="sm">
                <InputLabel
                    label="Логин"
                    placeholder="ivanov_s"
                    value={draft.login}
                    onChange={(e) => setDraft((p) => ({ ...p, login: e.target.value }))}
                    required
                />
                <InputLabel
                    label="Пароль"
                    type="password"
                    placeholder="••••••••"
                    value={draft.password}
                    onChange={(e) => setDraft((p) => ({ ...p, password: e.target.value }))}
                    required
                />
                <InputLabel
                    label="ФИО / Название"
                    placeholder="Иванов Сергей"
                    value={draft.fullName}
                    onChange={(e) => setDraft((p) => ({ ...p, fullName: e.target.value }))}
                />
                <InputLabel
                    label="Email"
                    type="email"
                    placeholder="user@example.ru"
                    value={draft.email}
                    onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
                />
                <InputLabel
                    label="Telegram ID"
                    placeholder="@username или 123456789"
                    value={draft.telegramId}
                    onChange={(e) => setDraft((p) => ({ ...p, telegramId: e.target.value }))}
                />

                <Flex direction="column" gap="xs">
                    <label style={{ fontSize: "0.875rem" }}>Роли *</label>
                    <Flex wrap="wrap" gap="md">
                        {roles.map((role) => (
                            <label
                                key={role.role_id}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    cursor: "pointer",
                                    fontSize: "0.875rem",
                                }}
                            >
                                <input
                                    type="checkbox"
                                    checked={draft.roleIds.includes(role.role_id)}
                                    onChange={() => toggleRole(role.role_id)}
                                />
                                {role.role_name}
                            </label>
                        ))}
                    </Flex>
                </Flex>

                <Flex direction="column" gap="xs">
                    <label style={{ fontSize: "0.875rem" }}>Статус</label>
                    <Select
                        value={draft.isBlocked}
                        onChange={(val) => setDraft((p) => ({ ...p, isBlocked: String(val) }))}
                        options={[
                            { value: "0", label: "Активен" },
                            { value: "1", label: "Заблокирован" },
                        ]}
                    />
                </Flex>
            </Flex>
        </Modal>
    );
};
