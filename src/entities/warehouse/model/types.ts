export interface Warehouse {
    warehouse_id: number;
    warehouse_name: string;
    address: string | null;
    area_m2: number | null;
    storage_cost_per_m2: number | null;
}

export type WarehouseInput = Omit<Warehouse, "warehouse_id">;
