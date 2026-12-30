import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { getErrorCode } from "@/shared/api/error-code";
import styles from "./Form.module.scss";

type FormProps = Omit<ComponentProps<"form">, "className" | "noValidate"> & {
  error: Error | null;
  networkErrorHint?: string;
};

export function Form({
  error,
  networkErrorHint,
  children,
  ...props
}: FormProps) {
  const t = useTranslations("errors");
  const errorCode = error && getErrorCode(error);

  return (
    <form noValidate className={styles.form} {...props}>
      {children}
      {errorCode && (
        <p role="alert" className={styles.error}>
          {t(errorCode)}
          {errorCode === "NETWORK_ERROR" &&
            networkErrorHint &&
            ` ${networkErrorHint}`}
        </p>
      )}
    </form>
  );
}
