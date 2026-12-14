export const backupKeys = {
    all: ["backup"] as const,

    lists: () => [...backupKeys.all, "list"] as const,
    list: (dir: string) => [...backupKeys.lists(), dir] as const,
};
