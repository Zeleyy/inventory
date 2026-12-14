export interface Customer {
    customer_id: number;
    customer_name: string;
    contact_person: string | null;
    phone: string | null;
    email: string | null;
}

export interface CustomerInput {
    customer_name: string;
    contact_person: string | null;
    phone: string | null;
    email: string | null;
}
