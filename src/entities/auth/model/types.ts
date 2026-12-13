import type { User } from "@/entities/user";

export const Role = {
    Admin: 0,
    Auditor: 1,
    Manager: 2,
    Storekeeper: 3,
    Accountant: 4,
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export interface UserWithHash extends User {
    password_hash: string;
}

export interface AuthUser extends User {
    roles: Role[];
}
