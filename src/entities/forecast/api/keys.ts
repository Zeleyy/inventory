export const forecastKeys = {
    all: ["demand_forecasts"] as const,
    byProduct: (productId: number) => [...forecastKeys.all, "product", productId] as const,
    sales: (productId: number) => [...forecastKeys.all, "sales", productId] as const,
};
