import { useState } from "react";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, InputLabel, Modal, Select } from "@/shared/ui";
import {
    useSaveNotificationRule,
    type NotificationChannel,
    type NotificationScopeType,
    type RuleEventType,
} from "@/entities/notification";
import { useCategories } from "@/entities/category";
import { useWarehouses } from "@/entities/warehouse";
import { useProducts } from "@/entities/product";
import { useUsers } from "@/entities/user";
import { toast } from "sonner";

const EVENT_TYPE_OPTIONS: { value: RuleEventType; label: string }[] = [
    { value: "low_stock", label: "Низкий остаток (Остаток < Мин. запас)" },
    { value: "expiring_batch", label: "Истекает срок годности партии" },
    { value: "overdue_document", label: "Просроченный документ / оплата" },
    { value: "large_document", label: "Крупный документ (Сумма >= порога)" },
];

const SCOPE_OPTIONS: { value: NotificationScopeType; label: string }[] = [
    { value: "all", label: "Все объекты" },
    { value: "warehouse", label: "Конкретный склад" },
    { value: "category", label: "Категория товаров" },
    { value: "product", label: "Конкретный товар" },
];

const CHANNEL_OPTIONS: { value: NotificationChannel; label: string }[] = [
    { value: "internal", label: "В системе" },
    { value: "email", label: "Email" },
    { value: "telegram", label: "Telegram" },
];

export const NotificationRuleModal = ({
    rule,
    onClose,
}: ModalComponentProps<"notificationRule">) => {
    const { mutate: saveRule, isPending } = useSaveNotificationRule();
    const { data: categories = [] } = useCategories();
    const { data: warehouses = [] } = useWarehouses();
    const { data: products = [] } = useProducts();
    const { data: users = [] } = useUsers();

    const initialDays = rule?.condition_json?.days ? String(rule.condition_json.days) : "7";
    const initialAmount = rule?.condition_json?.min_amount
        ? String(rule.condition_json.min_amount)
        : "100000";
    const firstRecipientId = rule?.recipients[0]?.recipient_id;

    const [draft, setDraft] = useState({
        ruleName: rule?.rule_name ?? "",
        eventType: (rule?.event_type ?? "low_stock") as RuleEventType,
        scopeType: (rule?.scope_type ?? "all") as NotificationScopeType,
        scopeId: rule?.scope_id ? String(rule.scope_id) : "",
        channel: (rule?.channel ?? "internal") as NotificationChannel,
        recipientId: firstRecipientId !== undefined ? String(rule.recipients[0].recipient_id) : "",
        days: initialDays,
        minAmount: initialAmount,
    });

    const handleSave = () => {
        if (!draft.ruleName.trim()) {
            toast.error("Введите название правила");
            return;
        }
        if (draft.scopeType !== "all" && !draft.scopeId) {
            toast.error("Выберите объект для выбранной области действия");
            return;
        }

        let conditionJson: Record<string, unknown> | null = null;
        if (draft.eventType === "expiring_batch") {
            const days = Number(draft.days);
            if (Number.isNaN(days) || days <= 0) {
                toast.error("Укажите корректное количество дней");
                return;
            }
            conditionJson = { days };
        } else if (draft.eventType === "large_document") {
            const minAmount = Number(draft.minAmount);
            if (Number.isNaN(minAmount) || minAmount <= 0) {
                toast.error("Укажите корректную пороговую сумму");
                return;
            }
            conditionJson = { min_amount: minAmount };
        }

        saveRule(
            {
                ruleId: rule?.rule_id,
                data: {
                    rule_name: draft.ruleName.trim(),
                    event_type: draft.eventType,
                    condition_json: conditionJson,
                    scope_type: draft.scopeType,
                    scope_id: draft.scopeType === "all" ? null : Number(draft.scopeId),
                    channel: draft.channel,
                    enabled: rule ? rule.enabled : 1,
                    recipient_user_ids: draft.recipientId ? [Number(draft.recipientId)] : [],
                },
            },
            {
                onSuccess: () => {
                    toast.success(rule ? "Правило обновлено" : "Правило создано");
                    onClose();
                },
                onError: (err) => {
                    toast.error(err instanceof Error ? err.message : "Ошибка сохранения правила");
                },
            },
        );
    };

    const scopeTargetOptions =
        draft.scopeType === "warehouse"
            ? warehouses.map((w) => ({ value: String(w.warehouse_id), label: w.warehouse_name }))
            : draft.scopeType === "category"
              ? categories.map((c) => ({ value: String(c.category_id), label: c.category_name }))
              : draft.scopeType === "product"
                ? products.map((p) => ({
                      value: String(p.product_id),
                      label: `${p.sku} — ${p.product_name}`,
                  }))
                : [];

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title={rule ? "Редактирование правила" : "Новое правило оповещений"}
            actions={
                <Flex justify="flex-end" gap="xs">
                    <Button variant="secondary" onClick={onClose}>
                        Отменить
                    </Button>
                    <Button onClick={handleSave} disabled={isPending}>
                        Сохранить
                    </Button>
                </Flex>
            }
        >
            <Flex direction="column" gap="sm">
                <InputLabel
                    label="Название правила"
                    placeholder="Например: Критический остаток на основном складе"
                    value={draft.ruleName}
                    onChange={(e) => setDraft((p) => ({ ...p, ruleName: e.target.value }))}
                    required
                />

                <Flex direction="column" gap="xs">
                    <label style={{ fontSize: "0.875rem" }}>Событие / Условие *</label>
                    <Select
                        value={draft.eventType}
                        onChange={(val) =>
                            setDraft((p) => ({ ...p, eventType: val as RuleEventType }))
                        }
                        options={EVENT_TYPE_OPTIONS}
                    />
                </Flex>

                {draft.eventType === "expiring_batch" && (
                    <InputLabel
                        label="Предупреждать за (дней до истечения)"
                        type="number"
                        min={1}
                        value={draft.days}
                        onChange={(e) => setDraft((p) => ({ ...p, days: e.target.value }))}
                        required
                    />
                )}

                {draft.eventType === "large_document" && (
                    <InputLabel
                        label="Пороговая сумма документа (₽)"
                        type="number"
                        min={1}
                        value={draft.minAmount}
                        onChange={(e) => setDraft((p) => ({ ...p, minAmount: e.target.value }))}
                        required
                    />
                )}

                <Flex gap="sm" wrap="wrap">
                    <Flex direction="column" gap="xs" style={{ flex: 1, minWidth: 160 }}>
                        <label style={{ fontSize: "0.875rem" }}>Область действия</label>
                        <Select
                            value={draft.scopeType}
                            onChange={(val) =>
                                setDraft((p) => ({
                                    ...p,
                                    scopeType: val as NotificationScopeType,
                                    scopeId: "",
                                }))
                            }
                            options={SCOPE_OPTIONS}
                        />
                    </Flex>

                    {draft.scopeType !== "all" && (
                        <Flex direction="column" gap="xs" style={{ flex: 1, minWidth: 180 }}>
                            <label style={{ fontSize: "0.875rem" }}>Объект *</label>
                            <Select
                                value={draft.scopeId}
                                onChange={(val) =>
                                    setDraft((p) => ({ ...p, scopeId: String(val) }))
                                }
                                options={[
                                    { value: "", label: "Выберите..." },
                                    ...scopeTargetOptions,
                                ]}
                            />
                        </Flex>
                    )}
                </Flex>

                <Flex gap="sm" wrap="wrap">
                    <Flex direction="column" gap="xs" style={{ flex: 1, minWidth: 160 }}>
                        <label style={{ fontSize: "0.875rem" }}>Канал доставки</label>
                        <Select
                            value={draft.channel}
                            onChange={(val) =>
                                setDraft((p) => ({ ...p, channel: val as NotificationChannel }))
                            }
                            options={CHANNEL_OPTIONS}
                        />
                    </Flex>

                    <Flex direction="column" gap="xs" style={{ flex: 1, minWidth: 180 }}>
                        <label style={{ fontSize: "0.875rem" }}>Получатель</label>
                        <Select
                            value={draft.recipientId}
                            onChange={(val) =>
                                setDraft((p) => ({ ...p, recipientId: String(val) }))
                            }
                            options={[
                                { value: "", label: "Автор правила (по умолчанию)" },
                                ...users.map((u) => ({
                                    value: String(u.user_id),
                                    label: u.full_name || u.login,
                                })),
                            ]}
                        />
                    </Flex>
                </Flex>
            </Flex>
        </Modal>
    );
};
