import { type ComponentProps, type ReactNode, useId } from "react";
import styles from "./TextField.module.scss";

type TextFieldProps = Omit<ComponentProps<"input">, "className" | "id"> & {
  label: string;
  error?: string;
  action?: ReactNode;
};

export function TextField({ label, error, action, ...props }: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className={styles.field}>
      <div className={styles.heading}>
        <label htmlFor={id}>{label}</label>
        {action}
      </div>
      <input
        id={id}
        className={styles.input}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
