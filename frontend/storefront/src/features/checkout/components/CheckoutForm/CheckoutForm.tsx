"use client";

import {
  type Customer,
  type CustomerInput,
  customerSchema,
} from "@eshop/shared/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button/Button";
import { TextField } from "@/components/ui/TextField/TextField";
import { getErrorCode } from "@/shared/api/error-code";
import styles from "./CheckoutForm.module.scss";

const EMPTY_CUSTOMER: CustomerInput = {
  name: "",
  email: "",
  phone: "",
  address: "",
};

const FIELDS = [
  { name: "name", type: "text", autoComplete: "name" },
  { name: "email", type: "email", autoComplete: "email" },
  { name: "phone", type: "tel", autoComplete: "tel" },
  { name: "address", type: "text", autoComplete: "street-address" },
] as const;

type CheckoutFormProps = {
  profile: Customer | undefined;
  error: Error | null;
  onSubmit: (customer: Customer) => Promise<void>;
};

export function CheckoutForm({ profile, error, onSubmit }: CheckoutFormProps) {
  const t = useTranslations();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CustomerInput, unknown, Customer>({
    resolver: zodResolver(customerSchema),
    defaultValues: profile ?? EMPTY_CUSTOMER,
  });
  const errorCode = error && getErrorCode(error);

  return (
    <form
      noValidate
      className={styles.form}
      onSubmit={handleSubmit((customer) => onSubmit(customer))}
    >
      {FIELDS.map(({ name, type, autoComplete }) => (
        <TextField
          key={name}
          type={type}
          autoComplete={autoComplete}
          label={t(`checkout.fields.${name}`)}
          error={errors[name] && t(`checkout.invalid.${name}`)}
          {...register(name)}
        />
      ))}

      {errorCode && (
        <p role="alert" className={styles.error}>
          {t(`errors.${errorCode}`)}
          {errorCode === "NETWORK_ERROR" && ` ${t("checkout.safeRetry")}`}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? t("checkout.sending") : t("checkout.submit")}
      </Button>
    </form>
  );
}
