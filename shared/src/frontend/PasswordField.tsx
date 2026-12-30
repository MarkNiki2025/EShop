"use client";

import { type ComponentProps, useState } from "react";
import styles from "./PasswordField.module.scss";
import { TextField } from "./TextField";

type PasswordFieldProps = Omit<
  ComponentProps<typeof TextField>,
  "type" | "action"
> & {
  showLabel: string;
  hideLabel: string;
};

export function PasswordField({
  showLabel,
  hideLabel,
  ...props
}: PasswordFieldProps) {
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
          {isVisible ? hideLabel : showLabel}
        </button>
      }
    />
  );
}
