import { getErrorCode, Form as SharedForm } from "@eshop/shared/frontend";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";

type FormProps = Omit<ComponentProps<typeof SharedForm>, "errorMessage"> & {
  error: Error | null;
  networkErrorHint?: string;
};

export function Form({ error, networkErrorHint, ...props }: FormProps) {
  const t = useTranslations("errors");

  const getErrorMessage = (failure: Error): string => {
    const errorCode = getErrorCode(failure);
    return errorCode === "NETWORK_ERROR" && networkErrorHint
      ? `${t(errorCode)} ${networkErrorHint}`
      : t(errorCode);
  };

  return (
    <SharedForm errorMessage={error && getErrorMessage(error)} {...props} />
  );
}
