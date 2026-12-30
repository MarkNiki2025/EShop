import type { ComponentProps } from "react";
import styles from "./Button.module.scss";

type ButtonProps = Omit<ComponentProps<"button">, "className"> & {
  variant?: "primary" | "soft";
};

export function Button({
  type = "button",
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={styles.button}
      data-variant={variant}
      {...props}
    />
  );
}
