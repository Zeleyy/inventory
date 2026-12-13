export const MovementType = {
    Receipt: "receipt",
    Issue: "issue",
    Transfer: "transfer",
    Writeoff: "writeoff",
    Inventory: "inventory",
} as const;

export type MovementType = (typeof MovementType)[keyof typeof MovementType];

export interface Movement {
    stock_movement_id: number;
    product_id: number;
    sku: string;
    product_name: string;
    warehouse_name: string;
    supplier_name: string | null;
    operation_type: MovementType;
    quantity: number;
    movement_date: string;
    document_id: number | null;
    document_number: string | null;
    reason: string | null;
}
