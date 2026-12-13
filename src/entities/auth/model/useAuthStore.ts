import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import Database from "@tauri-apps/plugin-sql";
import { Role, type AuthUser, type UserWithHash } from "./types";

interface RoleRow {
    role_id: Role;
}

interface AuthState {
    user: AuthUser | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;

    login: (login: string, password: string) => Promise<void>;
    logout: () => void;
    clearError: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
    user: null,
    isAuthenticated: false,
    isLoading: false,
    error: null,

    login: async (login, password) => {
        set({ isLoading: true, error: null });
        try {
            const db = await Database.load("sqlite:app.db");

            const userRows = (await db.select(
                "SELECT user_id, login, password_hash, full_name, email, telegram_id, is_blocked, created_at FROM users WHERE login = $1",
                [login],
            )) as UserWithHash[];

            if (userRows.length === 0) {
                throw new Error("Неверный логин или пароль");
            }

            const user = userRows[0]!;

            const isValid = await invoke<boolean>("verify_password", {
                password: password,
                hash: user.password_hash,
            });

            if (!isValid) {
                throw new Error("Неверный логин или пароль");
            }

            if (user.is_blocked) {
                throw new Error("Аккаунт заблокирован");
            }

            const rolesRows = (await db.select(
                "SELECT role_id FROM user_roles WHERE user_id = $1",
                [user.user_id],
            )) as RoleRow[];

            set({
                user: {
                    ...user,
                    roles:
                        rolesRows.length > 0 ? rolesRows.map((r) => r.role_id) : [Role.Accountant],
                },
                isAuthenticated: true,
                isLoading: false,
            });
        } catch (e) {
            set({
                user: null,
                isAuthenticated: false,
                isLoading: false,
                error: e instanceof Error ? e.message : e,
            });
            throw e;
        }
    },

    logout: () => {
        set({ user: null, isAuthenticated: false, error: null });
    },

    clearError: () => set({ error: null }),
}));
