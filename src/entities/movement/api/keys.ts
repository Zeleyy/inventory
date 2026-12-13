export const movementsKeys = {
    all: ["movement"] as const,
    lists: () => [...movementsKeys.all, "list"] as const,
    filtered: (filters: object) => [...movementsKeys.lists(), filters] as const,
};
