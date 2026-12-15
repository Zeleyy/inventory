import { Link } from "react-router";
import { Button, Flex, SpinnerLoader } from "@/shared/ui";
import {
    useNotifications,
    useNotificationRules,
    useMarkNotificationRead,
    useMarkAllNotificationsRead,
    useToggleNotificationRule,
    useDeleteNotificationRule,
    useRunNotificationRulesCheck,
    type NotificationChannel,
    type NotificationItem,
    type NotificationRule,
} from "@/entities/notification";
import { confirm, useModalStore } from "@/shared/lib/stores";
import { toast } from "sonner";
import styles from "./NotificationsPage.module.scss";

const CHANNEL_LABEL: Record<NotificationChannel, string> = {
    internal: "В системе",
    email: "Email",
    telegram: "Telegram",
};

const formatConditionLabel = (rule: NotificationRule): string => {
    const cond = rule.condition_json ?? {};
    switch (rule.event_type) {
        case "low_stock":
            return "Остаток < Минимальный запас";
        case "expiring_batch":
            return `Срок годности <= ${typeof cond.days === "number" ? cond.days : 7} дн.`;
        case "overdue_document":
            return "Просрочен срок оплаты / статус";
        case "large_document":
            return `Сумма документа >= ${Number(cond.min_amount ?? 100000).toLocaleString()} ₽`;
        default:
            return rule.event_type;
    }
};

const getEntityLink = (item: NotificationItem): string | null => {
    if (!item.entity_type || !item.entity_id) return null;
    if (item.entity_type === "product") return `/product/${item.entity_id}`;
    if (item.entity_type === "document") return `/document/${item.entity_id}`;
    return null;
};

export const NotificationsPage = () => {
    const openModal = useModalStore((s) => s.openModal);

    const { data: notifications = [], isLoading: isNotifsLoading } = useNotifications();
    const { data: rules = [], isLoading: isRulesLoading } = useNotificationRules();

    const { mutate: markRead } = useMarkNotificationRead();
    const { mutate: markAllRead } = useMarkAllNotificationsRead();
    const { mutate: toggleRule } = useToggleNotificationRule();
    const { mutateAsync: deleteRule } = useDeleteNotificationRule();
    const { mutateAsync: checkRules, isPending: isChecking } = useRunNotificationRulesCheck();

    const unreadCount = notifications.filter((n) => n.read_at === null).length;

    const handleCheckRules = async () => {
        try {
            const count = await checkRules();
            if (count > 0) {
                toast.success(`Создано новых уведомлений: ${count}`);
            } else {
                toast.info("Новых срабатываний по активным правилам нет");
            }
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Ошибка проверки правил");
        }
    };

    const handleDeleteRule = async (rule: NotificationRule) => {
        const ok = await confirm({
            title: "Удалить правило?",
            description: `Удалить правило «${rule.rule_name}»?`,
            cancelLabel: "Отменить",
            confirmLabel: "Удалить",
            variant: "danger",
        });
        if (!ok) return;

        try {
            await deleteRule(rule.rule_id);
            toast.success("Правило удалено");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Ошибка удаления правила");
        }
    };

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Оповещения (непрочитанных: {unreadCount})</h1>
                <Flex gap="sm" wrap="wrap">
                    {unreadCount > 0 && (
                        <Button variant="secondary" onClick={() => markAllRead()}>
                            Прочитать все
                        </Button>
                    )}
                    <Button
                        variant="secondary"
                        onClick={() => void handleCheckRules()}
                        disabled={isChecking}
                    >
                        {isChecking ? "Проверка..." : "Проверить правила"}
                    </Button>
                    <Button onClick={() => openModal("notificationRule", {})}>
                        + Новое правило
                    </Button>
                </Flex>
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                <h3>Центр уведомлений</h3>
                {isNotifsLoading ? (
                    <SpinnerLoader />
                ) : (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Время</th>
                                <th>Тип</th>
                                <th>Сообщение</th>
                                <th>Статус</th>
                                <th>Действие</th>
                            </tr>
                        </thead>
                        <tbody>
                            {notifications.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className={styles.muted}>
                                        Уведомлений пока нет
                                    </td>
                                </tr>
                            ) : (
                                notifications.map((item) => {
                                    const isUnread = item.read_at === null;
                                    const link = getEntityLink(item);
                                    const text = item.message || item.title;

                                    return (
                                        <tr key={item.notification_id}>
                                            <td className={styles.muted}>
                                                {new Date(item.created_at).toLocaleString("ru-RU", {
                                                    dateStyle: "short",
                                                    timeStyle: "short",
                                                })}
                                            </td>
                                            <td>{item.type}</td>
                                            <td>
                                                {link ? (
                                                    <Link to={link} className="link">
                                                        {text}
                                                    </Link>
                                                ) : (
                                                    text
                                                )}
                                            </td>
                                            <td>
                                                <span
                                                    className={styles.status}
                                                    data-unread={isUnread}
                                                >
                                                    {isUnread ? "Новое" : "Прочитано"}
                                                </span>
                                            </td>
                                            <td>
                                                {isUnread && (
                                                    <Button
                                                        variant="secondary"
                                                        size="small"
                                                        onClick={() =>
                                                            markRead(item.notification_id)
                                                        }
                                                    >
                                                        Прочитано
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                )}
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                <h3>Правила оповещений</h3>
                {isRulesLoading ? (
                    <SpinnerLoader />
                ) : (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Название</th>
                                <th>Условие</th>
                                <th>Область</th>
                                <th>Получатели</th>
                                <th>Канал</th>
                                <th>Статус</th>
                                <th>Действия</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rules.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className={styles.muted}>
                                        Правила оповещений не настроены
                                    </td>
                                </tr>
                            ) : (
                                rules.map((rule) => (
                                    <tr key={rule.rule_id}>
                                        <td>{rule.rule_name}</td>
                                        <td className={styles.muted}>
                                            {formatConditionLabel(rule)}
                                        </td>
                                        <td>{rule.scope_label}</td>
                                        <td>
                                            {rule.recipients.length > 0
                                                ? rule.recipients.map((r) => r.label).join(", ")
                                                : "—"}
                                        </td>
                                        <td>{CHANNEL_LABEL[rule.channel]}</td>
                                        <td>{rule.enabled === 1 ? "Включено" : "Отключено"}</td>
                                        <td>
                                            <Flex gap="xs">
                                                <Button
                                                    variant="secondary"
                                                    size="small"
                                                    onClick={() =>
                                                        toggleRule({
                                                            ruleId: rule.rule_id,
                                                            enabled: rule.enabled === 1 ? 0 : 1,
                                                        })
                                                    }
                                                >
                                                    {rule.enabled === 1 ? "Отключить" : "Включить"}
                                                </Button>
                                                <Button
                                                    variant="secondary"
                                                    size="small"
                                                    onClick={() =>
                                                        openModal("notificationRule", { rule })
                                                    }
                                                >
                                                    Изменить
                                                </Button>
                                                <Button
                                                    variant="secondary"
                                                    size="small"
                                                    onClick={() => void handleDeleteRule(rule)}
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
