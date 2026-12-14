export type NotificationChannel = "internal" | "email" | "telegram";
export type NotificationScopeType = "all" | "category" | "warehouse" | "product";
export type NotificationSeverity = "info" | "warning" | "critical";
export type RuleEventType = "low_stock" | "expiring_batch" | "overdue_document" | "large_document";

export interface NotificationRule {
    rule_id: number;
    rule_name: string;
    event_type: RuleEventType;
    condition_json: Record<string, unknown> | null;
    scope_type: NotificationScopeType | null;
    scope_id: number | null;
    scope_label: string;
    channel: NotificationChannel;
    enabled: 0 | 1;
    created_by: number;
    created_at: number;
    recipients: {
        recipient_type: "user" | "role";
        recipient_id: number;
        label: string;
    }[];
}

export interface SaveNotificationRuleInput {
    rule_name: string;
    event_type: RuleEventType;
    condition_json: Record<string, unknown> | null;
    scope_type: NotificationScopeType;
    scope_id: number | null;
    channel: NotificationChannel;
    enabled: 0 | 1;
    recipient_user_ids: number[];
}

export interface NotificationItem {
    notification_id: number;
    rule_id: number | null;
    type: string;
    severity: NotificationSeverity | null;
    title: string;
    message: string | null;
    entity_type: string | null;
    entity_id: string | null;
    user_id: number | null;
    created_at: number;
    read_at: number | null;
}
