import { useState } from "react";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, Select, SpinnerLoader } from "@/shared/ui";
import { useUser, useUpdateUser, useRoles } from "@/entities/user";
import { toast } from "sonner";
import { useAuthStore } from "@/entities/auth";
import { invoke } from "@tauri-apps/api/core";

export const UpdateUserModal = ({ userId, onClose }: ModalComponentProps<"updateUser">) => {
    const currentUser = useAuthStore((s) => s.user);

    const { data: user, isLoading } = useUser(userId);
    const { data: roles = [] } = useRoles();
    const { mutate: updateUser, isPending } = useUpdateUser();

    const [filledFor, setFilledFor] = useState<number | null>(null);
    const [draft, setDraft] = useState({
        login: "",
        fullName: "",
        email: "",
        telegramId: "",
        isBlocked: "0",
        password: "",
        roleIds: [] as number[],
    });

    if (user && filledFor !== userId) {
        setFilledFor(userId);
        setDraft({
            login: user.login,
            fullName: user.full_name ?? "",
            email: user.email ?? "",
            telegramId: user.telegram_id ?? "",
            isBlocked: String(user.is_blocked),
            password: "",
            roleIds: user.roles.map((r) => r.role_id),
        });
    }

    const toggleRole = (roleId: number) => {
        setDraft((prev) => ({
            ...prev,
            roleIds: prev.roleIds.includes(roleId)
                ? prev.roleIds.filter((id) => id !== roleId)
                : [...prev.roleIds, roleId],
        }));
    };

    const isSelf = Boolean(currentUser && user && currentUser.user_id === user.user_id);

    const handleUpdate = async () => {
        if (!user) return;

        if (!draft.login.trim()) {
            toast.error("Укажите логин");
            return;
        }
        if (draft.roleIds.length === 0) {
            toast.error("Выберите хотя бы одну роль");
            return;
        }

        const passwordHash =
            isSelf && draft.password.trim().length > 0
                ? await invoke<string>("hash_password", { password: draft.password })
                : undefined;

        updateUser(
            {
                userId,
                update: {
                    login: draft.login.trim(),
                    full_name: draft.fullName.trim() || null,
                    email: draft.email.trim() || null,
                    telegram_id: draft.telegramId.trim() || null,
                    is_blocked: Number(draft.isBlocked) === 1 ? 1 : 0,
                    password_hash: passwordHash,
                    role_ids: draft.roleIds,
                },
            },
            {
                onSuccess: () => {
                    toast.success("Данные обновлены");
                    onClose();
                },
                onError: (err) => {
                    toast.error(err instanceof Error ? err.message : "Ошибка при обновлении");
                },
            },
        );
    };

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title="Редактирование пользователя"
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button
                        onClick={() => void handleUpdate()}
                        disabled={isPending || isLoading || !user}
                    >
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
                        label="Логин"
                        value={draft.login}
                        onChange={(e) => setDraft((p) => ({ ...p, login: e.target.value }))}
                        required
                    />
                    <InputLabel
                        label="ФИО / Название"
                        value={draft.fullName}
                        onChange={(e) => setDraft((p) => ({ ...p, fullName: e.target.value }))}
                    />
                    {isSelf && (
                        <InputLabel
                            label="Новый пароль (оставьте пустым, чтобы не менять)"
                            type="password"
                            placeholder="••••••••"
                            value={draft.password}
                            onChange={(e) => setDraft((p) => ({ ...p, password: e.target.value }))}
                        />
                    )}
                    <InputLabel
                        label="Email"
                        type="email"
                        value={draft.email}
                        onChange={(e) => setDraft((p) => ({ ...p, email: e.target.value }))}
                    />
                    <InputLabel
                        label="Telegram ID"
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
            )}
        </Modal>
    );
};
