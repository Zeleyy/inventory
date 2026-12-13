import { useEffect, useState } from "react";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, Select, SpinnerLoader } from "@/shared/ui";
import { useUser, useUpdateUser } from "@/entities/user";
import { toast } from "sonner";
import { useAuthStore } from "@/entities/auth";
import { invoke } from "@tauri-apps/api/core";

export const UpdateUserModal = ({ userId, onClose }: ModalComponentProps<"updateUser">) => {
    const currentUser = useAuthStore((s) => s.user);

    const { data: user, isLoading } = useUser(userId);
    const { mutate: updateUser, isPending } = useUpdateUser();

    const [draft, setDraft] = useState({
        login: "",
        fullName: "",
        email: "",
        telegramId: "",
        isBlocked: "0",
        password: undefined,
    });

    useEffect(() => {
        if (user) {
            setDraft({
                login: user.login,
                fullName: user.full_name ?? "",
                email: user.email ?? "",
                telegramId: user.telegram_id ?? "",
                isBlocked: String(user.is_blocked),
                password: currentUser.user_id === user.user_id ? "" : undefined,
            });
        }
    }, [user]);

    const handleUpdate = async () => {
        if (!user) return;

        if (!draft.login.trim()) {
            toast.error("Укажите логин");
            return;
        }

        updateUser(
            {
                userId,
                update: {
                    login: draft.login.trim(),
                    full_name: draft.fullName.trim() || null,
                    email: draft.email.trim() || null,
                    telegram_id: draft.telegramId.trim() || null,
                    is_blocked: Number(draft.isBlocked) === 1 ? 1 : 0,
                    password_hash:
                        currentUser.user_id === user.user_id
                            ? await invoke<string>("hash_password", { password: draft.password })
                            : undefined,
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
                    <Button onClick={handleUpdate} disabled={isPending || isLoading || !user}>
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
                    {currentUser.user_id === user.user_id && (
                        <InputLabel
                            label="Пароль"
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
