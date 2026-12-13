import type { ModalComponentProps } from "@/shared/lib/stores";
import { Modal } from "@/shared/ui";

export const createMovementModal = ({ onClose }: ModalComponentProps<"createMovement">) => {
    return (
        <Modal open onOpenChange={(open) => !open && onClose()} title={"Новая операция"}></Modal>
    );
};
