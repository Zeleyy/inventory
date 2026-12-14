export const documentKeys = {
    all: ["document"] as const,

    lists: () => [...documentKeys.all, "list"] as const,
    details: () => [...documentKeys.all, "detail"] as const,
    detail: (id: number) => [...documentKeys.details(), id] as const,
};
