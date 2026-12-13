export interface Category {
    category_id: number;
    category_name: string;
    description: string | null;
}

export interface NewCategory {
    category_name: string;
    description: string | null;
}

export interface UpdateCategory {
    category_name: string;
    description: string | null;
}
