import styles from "./AuthForm.module.scss";
import { useCallback, type ReactNode } from "react";
import { Flex } from "@/shared/ui";
import clsx from "clsx";

interface AuthFormProps {
    children?: ReactNode;
    actions?: ReactNode;
    title?: ReactNode;
    error?: ReactNode;
    onSubmit?: () => void;
}

export const AuthForm = ({
    title,
    actions,
    children,
    error,
    onSubmit,
}: AuthFormProps) => {
    const handleSubmit = useCallback(
        (e: React.SubmitEvent<HTMLElement>) => {
            e.preventDefault();
            onSubmit?.();
        },
        [onSubmit],
    );

    return (
        <Flex
            as="form"
            direction="column"
            gap="md"
            size="form-sm"
            className={styles.container}
            fullWidth
            onSubmit={handleSubmit}
        >
            {title && <h1 className={styles.title}>{title}</h1>}

            <div
                className={clsx(styles.error, {
                    [styles["error--show"]]: error,
                })}
            >
                <div className={styles.error__inner}>
                    <div className={styles.error__content}>{error}</div>
                </div>
            </div>

            <Flex direction="column" gap="sm">
                {children}
            </Flex>

            {actions}
        </Flex>
    );
};
