"use client";

import { useTranslations } from "next-intl";
import { type ComponentProps, useState } from "react";
import { TextField } from "@/components/ui/TextField/TextField";
import styles from "./PasswordField.module.scss";

type PasswordFieldProps = Omit<
  ComponentProps<typeof TextField>,
  "type" | "action"
>;

export function PasswordField(props: PasswordFieldProps) {
  const t = useTranslations("common");
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextField
      {...props}
      type={isVisible ? "text" : "password"}
      action={
        <button
          type="button"
          className={styles.toggle}
          onClick={() => setIsVisible(!isVisible)}
        >
          {isVisible ? t("hidePassword") : t("showPassword")}
        </button>
      }
    />
  );
}
