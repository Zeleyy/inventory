export const warehouseKeys = {
    all: ["warehouses"] as const,
    list: () => [...warehouseKeys.all, "list"] as const,
    detail: (warehouseId: number) => [...warehouseKeys.all, "detail", warehouseId] as const,
};
