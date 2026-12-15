import styles from "./Select.module.scss";
import { useRef, useState } from "react";
import clsx from "clsx";
import { useClickOutside } from "./useClickOutside";

export interface Option<T extends string | number = string | number> {
    value: T;
    label: string;
    disabled?: boolean;
}

export interface SelectProps<T extends string | number = string | number> {
    options: Option<T>[];
    value?: T;
    onChange?: (value: T) => void;
    placeholder?: string;
    isMulti?: boolean;
    disabled?: boolean;
    isSearchable?: boolean;
    isClearable?: boolean;
    className?: string;
    name?: string;
    error?: boolean;
}

export const Select = <T extends string | number = string | number>({
    options,
    value,
    onChange,
    placeholder = "Выберите...",
    disabled = false,
    error = false,
}: SelectProps<T>) => {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useClickOutside(ref, () => setIsOpen(false), isOpen);

    const selected = options.find((o) => o.value === value);

    const handleSelect = (option: Option<T>) => {
        if (option.disabled) return;
        if (option.value !== value) {
            onChange?.(option.value);
        }
        setIsOpen(false);
    };

    return (
        <div
            ref={ref}
            className={clsx(styles.select, {
                [styles.selectOpen]: isOpen,
                [styles.error]: error,
                [styles.placeholder]: !selected,
            })}
        >
            <button type="button" disabled={disabled} onClick={() => setIsOpen((p) => !p)}>
                {selected ? selected.label : placeholder}
            </button>

            <ul
                role="listbox"
                className={clsx(styles.options, { [styles["options--show"]]: isOpen })}
                data-scrollbar
            >
                {options.length === 0 && <li className={styles.noOptions}>Нет вариантов</li>}

                {options.map((option) => (
                    <li
                        key={option.value}
                        onClick={() => handleSelect(option)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                handleSelect(option);
                            }
                        }}
                        tabIndex={option.disabled ? -1 : 0}
                        role="option"
                        aria-selected={option.value === value}
                        aria-disabled={option.disabled}
                        className={clsx(styles.option, {
                            [styles["option--selected"]]: option.value === value,
                            [styles["option--disabled"]]: option.disabled,
                        })}
                    >
                        {option.label}
                    </li>
                ))}
            </ul>
        </div>
    );
};
