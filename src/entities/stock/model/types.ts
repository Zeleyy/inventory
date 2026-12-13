export interface StockListItem {
    product_id: number;
    sku: string;
    product_name: string;
    category_name: string | null;
    warehouse_id: number;
    warehouse_name: string;
    quantity: number;
    unit: string;
    min_stock: number;
}
