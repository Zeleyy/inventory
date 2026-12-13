export const stockKeys = {
    all: ["stocks"] as const,
    lists: () => [...stockKeys.all, "list"] as const,
};
