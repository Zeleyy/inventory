export interface Product {
    product_id: number;
    sku: string;
    product_name: string;
    category_id: number | null;
    supplier_id: number | null;
    purchase_price: number;
    sale_price: number;
    unit: string;
    min_stock: number;
    min_order_qty: number;
    created_at: number;
    barcode: string;
}

export interface ProductListItem extends Product {
    category_name: string | null;
    company_name: string | null;
    total_quantity: number;
}

export type ProductInput = Omit<Product, "product_id" | "created_at" | "barcode"> & {
    barcode: string | null;
};

export interface ProductDetail extends Product {
    category_name: string | null;
    company_name: string | null;
}

export interface ProductWarehouseStock {
    warehouse_id: number;
    warehouse_name: string;
    quantity: number;
}

export interface ProductPriceHistoryItem {
    log_id: number;
    timestamp: number;
    old_sale_price: number | null;
    new_sale_price: number | null;
    user_id: string | null;
}
