export interface User {
    user_id: number;
    login: string;
    full_name: string | null;
    email: string | null;
    telegram_id: string | null;
    is_blocked: 0 | 1;
    created_at: number;
}

export interface CreateUserInput {
    login: string;
    password_hash: string;
    full_name: string | null;
    email: string | null;
    telegram_id: string | null;
    is_blocked: 0 | 1;
    passwordHash?: string;
}

export type UpdateUserInput = CreateUserInput;
