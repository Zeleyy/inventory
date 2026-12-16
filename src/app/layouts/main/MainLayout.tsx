import { Role, type AuthUser } from "@/entities/auth";
import { AppShellLayout } from "../app";

const MAIN_LINKS = [
    { path: "/dashboard", label: "Панель" },
    { path: "/products", label: "Товары" },
    { path: "/categories", label: "Категории" },
    { path: "/suppliers", label: "Поставщики" },
    { path: "/customers", label: "Клиенты" },
    { path: "/warehouses", label: "Склады" },
    { path: "/stocks", label: "Остатки" },
    { path: "/movements", label: "Движение" },
    { path: "/documents", label: "Документы" },
    { path: "/procurement", label: "Закупки" },
    { path: "/reports", label: "Отчёты" },
    { path: "/barcode", label: "Штрих код" },
];

const ADMIN_ROLES = new Set<Role>([Role.Admin, Role.Auditor]);

const getMainUserMenu = (user: AuthUser, navigate: (to: string) => void | Promise<void>) =>
    (user.roles ?? []).some((role) => ADMIN_ROLES.has(role))
        ? [
              {
                  label: "Админ панель",
                  onClick: () => void navigate("/admin"),
              },
          ]
        : [];

export const MainLayout = () => {
    return (
        <AppShellLayout
            navLabel="main-top-nav"
            links={MAIN_LINKS}
            getExtraUserMenuItems={getMainUserMenu}
        />
    );
};
