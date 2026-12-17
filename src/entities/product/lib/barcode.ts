export const validateBarcode = (value: string): boolean => {
    if (!value) return true;
    if (!/^\d{12,13}$/.test(value)) return false;

    if (value.length === 12) return true;

    const expected = calculateEan13CheckDigit(value.slice(0, 12));
    return expected === value[12];
};

export const calculateEan13CheckDigit = (first12: string): string | null => {
    if (!/^\d{12}$/.test(first12)) return null;
    let sum = 0;
    for (let i = 0; i < 12; i++) {
        const digit = parseInt(first12[i], 10);
        sum += i % 2 === 0 ? digit * 1 : digit * 3;
    }
    return String((10 - (sum % 10)) % 10);
};

export const normalizeBarcode = (value: string | null | undefined): string | null => {
    if (!value) return null;
    if (!validateBarcode(value)) {
        throw new Error(
            "Некорректный штрих-код: проверьте контрольную сумму (13-я цифра) или оставьте поле пустым - код сгенерируется автоматически",
        );
    }
    if (value.length === 12) {
        const check = calculateEan13CheckDigit(value);
        if (!check) throw new Error("Не удалось вычислить контрольную цифру штрих-кода");
        return value + check;
    }
    return value;
};
