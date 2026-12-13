import styles from "./Sidebar.module.scss";
import { NavLink } from "react-router";
import clsx from "clsx";
import { Button, Dropdown, Flex, type DropdownProps } from "@/shared/ui";

export interface NavItem {
    label: string;
    path?: string;
    action?: () => void;
    dropdown?: Pick<DropdownProps, "items" | "children">;
    children?: NavItem[];
    shrink?: boolean;
}

interface SidebarProps {
    navItems: NavItem[];
}

export const Sidebar = ({ navItems }: SidebarProps) => {
    const getNavClass = ({ isActive }: { isActive: boolean }) =>
        clsx(styles.navButton, {
            [styles["navButton--active"]]: isActive,
        });

    return (
        <Flex
            as={"aside"}
            direction="column"
            justify="space-between"
            className={styles.sidebar}
        >
            {navItems.map((item) => render(item, getNavClass))}
        </Flex>
    );
};

const render = (
    navItem: NavItem,
    getNavClass: ({ isActive }: { isActive: boolean }) => string,
    level: number = 0,
) => {
    if (navItem.path !== undefined) {
        return (
            <Button
                key={navItem.path}
                as={NavLink}
                to={navItem.path}
                size="small"
                variant="ghost"
                className={getNavClass}
            >
                {navItem.label}
            </Button>
        );
    }

    if (navItem.action !== undefined) {
        return (
            <Button
                key={navItem.label}
                size="small"
                variant="ghost"
                onClick={navItem.action}
                className={styles.navButton}
            >
                {navItem.label}
            </Button>
        );
    }

    if (navItem.dropdown !== undefined) {
        return (
            <Dropdown
                key={navItem.label}
                trigger={
                    <Button
                        key={navItem.label}
                        size="small"
                        variant="ghost"
                        onClick={navItem.action}
                        className={styles.navButton}
                    >
                        {navItem.label}
                    </Button>
                }
                items={navItem.dropdown.items}
                children={navItem.dropdown.children}
            />
        );
    }

    if (navItem.children !== undefined && navItem.children.length > 0) {
        level += 1;
        return (
            <Flex
                key={navItem.label}
                as="nav"
                direction="column"
                gap="2xs"
                className={clsx(styles[`nav--${level}`], {
                    [styles["nav--shrink"]]:
                        navItem.shrink !== undefined && navItem.shrink,
                })}
                data-scrollbar
            >
                {navItem.children.map((item) =>
                    render(item, getNavClass, level),
                )}
            </Flex>
        );
    }
};
