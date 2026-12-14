export const ForecastMethod = {
    MovingAverage: "moving_average",
    ExponentialSmoothing: "exponential_smoothing",
} as const;
export type ForecastMethod = (typeof ForecastMethod)[keyof typeof ForecastMethod];

export interface DemandForecast {
    forecast_id: number;
    product_id: number;
    method: ForecastMethod;
    method_param: number;
    calculated_qty: number;
    adjusted_qty: number | null;
    correction_factor: number | null;
    is_manual: 0 | 1;
    adjustment_reason: string | null;
    recommended_order_qty: number;
    created_by: number | null;
    created_at: number;
}

export interface SaveForecastInput {
    product_id: number;
    method: ForecastMethod;
    method_param: number;
    calculated_qty: number;
    adjusted_qty: number | null;
    correction_factor: number | null;
    is_manual: 0 | 1;
    adjustment_reason: string | null;
    recommended_order_qty: number;
}

export interface WeeklySalesPoint {
    weekLabel: string;
    quantity: number;
}
