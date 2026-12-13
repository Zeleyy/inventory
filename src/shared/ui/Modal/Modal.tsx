import styles from "./Modal.module.scss";
import { type CSSProperties, type ReactNode } from "react";
import { Dialog } from "@base-ui/react/dialog";
import clsx from "clsx";

export interface ModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title?: ReactNode;
    children?: ReactNode;
    actions?: ReactNode;
    containerId?: string;
    className?: string;
    maxWidth?: number | string;
}

export const Modal = ({
    open,
    onOpenChange,
    title,
    children,
    actions,
    className,
    maxWidth,
}: ModalProps) => {
    const cssMaxWidth = typeof maxWidth === "number" ? `${maxWidth}px` : maxWidth;

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Portal container={document.getElementById("modal-root")}>
                <Dialog.Backdrop className={styles.backdrop} />

                <div className={styles.scroll} data-scrollbar>
                    <Dialog.Popup
                        className={clsx(styles.popup, className)}
                        style={{ "--max-width": cssMaxWidth } as CSSProperties}
                    >
                        {title && <Dialog.Title className={styles.title}>{title}</Dialog.Title>}

                        {children}

                        {actions}
                    </Dialog.Popup>
                </div>
            </Dialog.Portal>
        </Dialog.Root>
    );
};
