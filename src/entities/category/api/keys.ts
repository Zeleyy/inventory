export const categoryKeys = {
    all: ["category"] as const,

    lists: () => [...categoryKeys.all, "list"] as const,

    details: () => [...categoryKeys.all, "detail"] as const,
    detail: (categoryId: number) => [...categoryKeys.details(), categoryId] as const,
};
