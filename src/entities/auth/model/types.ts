import type { User } from "@/entities/user";

export const Role = {
    Admin: 0,
    Auditor: 1,
    Manager: 2,
    Storekeeper: 3,
    Accountant: 4,
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export interface RoleItem {
    role_id: number;
    role_name: string;
}

export interface UserWithHash extends User {
    password_hash: string;
}

export type AuthUser = Omit<User, "roles"> & {
    roles: Role[];
};
