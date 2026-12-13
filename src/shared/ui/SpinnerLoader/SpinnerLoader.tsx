import styles from "./SpinnerLoader.module.scss";
import type { HTMLAttributes } from "react";
import clsx from "clsx";

type SpinnerLoaderSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface SpinnerLoaderProps extends HTMLAttributes<HTMLDivElement> {
    isLoading?: boolean;
    size?: SpinnerLoaderSize;
    className?: string;
}

export const SpinnerLoader = ({
    isLoading = true,
    size = "md",
    className,
    ...rest
}: SpinnerLoaderProps) => {
    if (!isLoading) return null;

    const classNames = clsx(styles.spinner, styles[`spinner--size-${size}`], className);

    return <div className={classNames} aria-label="Загрузка" role="status" {...rest} />;
};
