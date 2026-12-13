export interface Supplier {
    supplier_id: number;
    company_name: string;
    contact_person: string | null;
    phone: string | null;
    email: string | null;
    created_at: number;
}

export type SupplierInput = Omit<Supplier, "supplier_id" | "created_at">;
