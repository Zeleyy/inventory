export const productKeys = {
    all: ["product"] as const,

    lists: () => [...productKeys.all, "list"] as const,
    details: () => [...productKeys.all, "detail"] as const,
    detail: (id: number) => [...productKeys.details(), id] as const,
    byBarcode: (barcode: string) => [...productKeys.details(), "barcode", barcode] as const,

    stocks: (id: number) => [...productKeys.detail(id), "stocks"] as const,
    history: (id: number) => [...productKeys.detail(id), "history"] as const,
};
