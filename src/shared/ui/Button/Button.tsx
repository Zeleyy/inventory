import styles from "./Button.module.scss";
import {
    forwardRef,
    type ComponentPropsWithRef,
    type ComponentRef,
    type CSSProperties,
    type ElementType,
    type ForwardedRef,
    type ReactElement,
} from "react";
import clsx from "clsx";

type ButtonVariant = "primary" | "accent" | "secondary" | "outline" | "ghost";
type ButtonSize = "small" | "medium" | "large";
type ButtonRadius = "none" | "xs" | "sm" | "md" | "lg" | "xl" | "full";

interface ColorScheme {
    color?: string;
    colorHover?: string;
    bgColor?: string;
    bgColorHover?: string;
}

interface BaseButtonProps {
    variant?: ButtonVariant;
    size?: ButtonSize;
    colorScheme?: ColorScheme;
    fullWidth?: boolean;
    disabled?: boolean;
    square?: boolean;
    noPadding?: boolean;
    radius?: ButtonRadius;
}

export type ButtonProps<T extends ElementType = "button"> = BaseButtonProps & {
    as?: T;
} & Omit<ComponentPropsWithRef<T>, keyof BaseButtonProps | "as">;

type ClassNameProp<T extends ElementType> = ComponentPropsWithRef<T>["className"];

type ClassNameRenderProps<T extends ElementType> =
    Extract<ClassNameProp<T>, (...args: never[]) => unknown> extends (
        arg: infer P,
        ...args: never[]
    ) => unknown
        ? P
        : never;

const ButtonInner = <T extends ElementType = "button">(
    {
        children,
        variant = "primary",
        size = "medium",
        colorScheme,
        className,
        fullWidth = false,
        disabled = false,
        square = false,
        noPadding = false,
        as,
        style,
        radius = "md",
        ...rest
    }: ButtonProps<T>,
    ref: ForwardedRef<ComponentRef<T>>,
) => {
    const Component: ElementType = as ?? "button";

    const baseClassNames = clsx(
        styles.button,
        styles[`button--${variant}`],
        styles[`button--${size}`],
        styles[`button--radius-${radius}`],
        {
            [styles["button--full-width"]]: fullWidth,
            [styles["button--disabled"]]: disabled,
            [styles["button--square"]]: square,
            [styles["button--no-padding"]]: noPadding,
        },
        typeof className === "string" ? className : undefined,
    );

    const resolvedClassName =
        typeof className === "function"
            ? (renderProps: ClassNameRenderProps<T>) => clsx(baseClassNames, className(renderProps))
            : baseClassNames;

    const customStyle = colorScheme
        ? ({
              ...style,
              "--btn-color": colorScheme.color,
              "--btn-color-hover": colorScheme.colorHover,
              "--btn-bg-color": colorScheme.bgColor,
              "--btn-bg-color-hover": colorScheme.bgColorHover,
          } as CSSProperties)
        : style;

    return (
        <Component
            ref={ref}
            className={resolvedClassName}
            style={customStyle}
            disabled={Component === "button" ? disabled : undefined}
            aria-disabled={Component !== "button" && disabled ? true : undefined}
            {...rest}
        >
            {children}
        </Component>
    );
};

export const Button = forwardRef(ButtonInner) as <T extends ElementType = "button">(
    props: ButtonProps<T> & { ref?: ForwardedRef<ComponentRef<T>> },
) => ReactElement;
