import type { AuthUser } from "@/entities/auth";
import { AppShellLayout } from "../app";

const ADMIN_LINKS = [
    { path: "/admin/logs", label: "Логи" },
    { path: "/admin/users", label: "Пользователи" },
    { path: "/admin/backups", label: "Бекапы" },
    { path: "/admin/notifications", label: "Уведомления" },
];

const getAdminUserMenu = (_user: AuthUser, navigate: (to: string) => void | Promise<void>) => [
    { label: "Назад", onClick: () => void navigate("/") },
];

export const AdminLayout = () => (
    <AppShellLayout
        navLabel="admin-nav-top"
        links={ADMIN_LINKS}
        getExtraUserMenuItems={getAdminUserMenu}
    />
);
