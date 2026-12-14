export const DocumentType = {
    Receipt: "receipt",
    Issue: "issue",
    Sale: "sale",
    Return: "return",
    Order: "order",
} as const;
export type DocumentType = (typeof DocumentType)[keyof typeof DocumentType];

export const DocumentStatus = {
    Draft: "draft",
    Posted: "posted",
    Paid: "paid",
    Overdue: "overdue",
    Cancelled: "cancelled",
} as const;
export type DocumentStatus = (typeof DocumentStatus)[keyof typeof DocumentStatus];

export interface DocumentListItem {
    document_id: number;
    doc_type: DocumentType;
    status: DocumentStatus;
    doc_date: number;
    warehouse_id: number | null;
    warehouse_name: string | null;
    supplier_id: number | null;
    company_name: string | null;
    total_amount: number;
    discount_amount: number;
    manager_id: number | null;
    due_date: number | null;
    created_by: number;
}

export interface DocumentItemInput {
    product_id: number;
    quantity: number;
    price: number;
    cost: number | null;
    discount: number;
}

export interface CreateDocumentInput {
    doc_type: DocumentType;
    status: DocumentStatus;
    warehouse_id: number | null;
    supplier_id: number | null;
    discount_amount: number;
    manager_id: number | null;
    due_date: number | null;
    created_by?: number;
    items: DocumentItemInput[];
}

export interface UpdateDocumentInput {
    doc_type: DocumentType;
    status: DocumentStatus;
    warehouse_id: number | null;
    supplier_id: number | null;
    discount_amount: number;
    manager_id: number | null;
    due_date: number | null;
}

export interface DocumentItemDetail {
    document_item_id: number;
    document_id: number;
    product_id: number;
    sku: string;
    product_name: string;
    unit: string;
    quantity: number;
    price: number;
    cost: number | null;
    discount: number;
    total: number;
}

export interface DocumentDetail extends DocumentListItem {
    manager_name: string | null;
    items: DocumentItemDetail[];
}
