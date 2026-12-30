import type { ComponentProps } from "react";
import styles from "./Form.module.scss";

type FormProps = Omit<ComponentProps<"form">, "className" | "noValidate"> & {
  errorMessage: string | null;
};

export function Form({ errorMessage, children, ...props }: FormProps) {
  return (
    <form noValidate className={styles.form} {...props}>
      {children}
      {errorMessage && (
        <p role="alert" className={styles.error}>
          {errorMessage}
        </p>
      )}
    </form>
  );
}
