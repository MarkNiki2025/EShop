import { PasswordField as SharedPasswordField } from "@eshop/shared/frontend";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";

type PasswordFieldProps = Omit<
  ComponentProps<typeof SharedPasswordField>,
  "showLabel" | "hideLabel"
>;

export function PasswordField(props: PasswordFieldProps) {
  const t = useTranslations("common");

  return (
    <SharedPasswordField
      showLabel={t("showPassword")}
      hideLabel={t("hidePassword")}
      {...props}
    />
  );
}
