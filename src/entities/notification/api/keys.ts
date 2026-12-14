export const notificationKeys = {
    all: ["notifications"] as const,
    list: () => [...notificationKeys.all, "list"] as const,
    rules: () => [...notificationKeys.all, "rules"] as const,
    ruleDetail: (id: number) => [...notificationKeys.all, "rule", id] as const,
};
