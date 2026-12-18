import { create } from "zustand";

type BarcodeState = {
    barcode: string;
    setBarcode: (v: string) => void;
};

export const useBarcodeStore = create<BarcodeState>((set) => ({
    barcode: "",
    setBarcode: (barcode) => set({ barcode }),
}));
