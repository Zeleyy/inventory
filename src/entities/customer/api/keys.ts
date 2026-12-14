export const customerKeys = {
    all: ["customer"] as const,
    lists: () => [...customerKeys.all, "list"] as const,
    details: () => [...customerKeys.all, "detail"] as const,
    detail: (id: number) => [...customerKeys.details(), id] as const,
};
