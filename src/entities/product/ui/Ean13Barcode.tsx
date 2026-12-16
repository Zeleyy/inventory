import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

interface Ean13BarcodeProps {
    value: string;
    width?: number;
    height?: number;
}

const isValidEan13 = (code: string): boolean => {
    if (!/^\d{12,13}$/.test(code)) return false;
    if (code.length === 12) return true;

    const digits = code.split("").map(Number);
    const checkDigit = digits.pop()!;
    const sum = digits.reduce((acc, digit, idx) => acc + digit * (idx % 2 === 0 ? 1 : 3), 0);
    const calculatedCheck = (10 - (sum % 10)) % 10;

    return checkDigit === calculatedCheck;
};

export const Ean13Barcode = ({ value, width = 2, height = 80 }: Ean13BarcodeProps) => {
    const svgRef = useRef<SVGSVGElement | null>(null);
    const trimmedValue = value.trim();

    const isValid = trimmedValue === "" || isValidEan13(trimmedValue);

    useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;

        if (!trimmedValue || !isValid) {
            svg.innerHTML = "";
            return;
        }

        JsBarcode(svg, trimmedValue, {
            format: "EAN13",
            width,
            height,
            displayValue: true,
            margin: 10,
        });

        svg.removeAttribute("width");
        svg.removeAttribute("height");
    }, [trimmedValue, isValid, width, height]);

    return (
        <>
            <svg
                ref={svgRef}
                style={{
                    display: trimmedValue && isValid ? "block" : "none",
                    width: "100%",
                    height: "auto",
                    maxWidth: "400px",
                }}
            />

            {trimmedValue && !isValid && (
                <span style={{ color: "red", fontSize: "14px" }}>
                    Введите 12 или 13 корректных цифр для EAN-13
                </span>
            )}
        </>
    );
};
