import styles from "./AppShellLayout.module.scss";
import { useMemo } from "react";
import { Outlet, useNavigate } from "react-router";
import { AppToaster, Flex, type DropdownProps } from "@/shared/ui";
import { useSettingsStore } from "@/shared/lib/stores";
import { useAuthStore, type AuthUser } from "@/entities/auth";
import { Sidebar, type NavItem } from "@/widgets/sidebar";
import { ConfirmHost, ModalHost } from "@/app/overlays";
import { useAutoBackup } from "@/entities/backup";

type DropdownItems = NonNullable<DropdownProps["items"]>;

interface AppShellLayoutProps {
    navLabel: string;
    links: Pick<NavItem, "path" | "label">[];
    getExtraUserMenuItems?: (
        user: AuthUser,
        navigate: ReturnType<typeof useNavigate>,
    ) => DropdownItems;
}

export const AppShellLayout = ({ navLabel, links, getExtraUserMenuItems }: AppShellLayoutProps) => {
    const navigate = useNavigate();
    const toggleTheme = useSettingsStore((s) => s.toggleTheme);
    const user = useAuthStore((s) => s.user);
    const logout = useAuthStore((s) => s.logout);
    useAutoBackup();

    const navItems = useMemo<NavItem[]>(() => {
        if (!user) return [];

        const extraItems = getExtraUserMenuItems?.(user, navigate) ?? [];

        return [
            {
                label: navLabel,
                shrink: false,
                children: links,
            },
            {
                label: "bottom-nav",
                children: [
                    {
                        label: "Тема",
                        action: toggleTheme,
                    },
                    {
                        label: user.full_name ?? user.login,
                        dropdown: {
                            items: [
                                ...extraItems,
                                {
                                    label: "Выйти",
                                    onClick: logout,
                                    variant: "danger",
                                },
                            ],
                        },
                    },
                ],
            },
        ];
    }, [navLabel, links, getExtraUserMenuItems, user, navigate, toggleTheme, logout]);

    if (!user) return null;

    return (
        <div className={styles.body}>
            <Sidebar navItems={navItems} />

            <main className={styles.main} data-scrollbar>
                <Flex direction="column" gap="lg" size="page-md" container fullWidth>
                    <Outlet />
                </Flex>
            </main>

            <div id="modal-root" className={styles.modalRoot}>
                <ModalHost />

                <ConfirmHost />
            </div>

            <AppToaster />
        </div>
    );
};
