import { useState } from "react";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, Select } from "@/shared/ui";
import { useCreateUser } from "@/entities/user";
import { toast } from "sonner";
import { invoke } from "@tauri-apps/api/core";

export const CreateUserModal = ({ onClose }: ModalComponentProps<"createUser">) => {
    const { mutate: createUser, isPending } = useCreateUser();

    const [draft, setDraft] = useState({
        login: "",
        password: "",
        fullName: "",
        email: "",
        telegramId: "",
        isBlocked: "0",
    });

    const handleCreate = async () => {
        if (!draft.login.trim()) {
            toast.error("Укажите логин");
            return;
        }
        if (!draft.password) {
            toast.error("Укажите пароль");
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
                    <Button onClick={handleCreate} disabled={isPending}>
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
