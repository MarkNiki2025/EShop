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
import { Form } from "@/components/ui/Form/Form";
import { TextField } from "@/components/ui/TextField/TextField";
import { CUSTOMER_FIELDS } from "@/entities/customer/customer.fields";

const EMPTY_CUSTOMER: CustomerInput = {
  name: "",
  email: "",
  phone: "",
  address: "",
};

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

  return (
    <Form
      error={error}
      networkErrorHint={t("checkout.safeRetry")}
      onSubmit={handleSubmit((customer) => onSubmit(customer))}
    >
      {CUSTOMER_FIELDS.map(({ name, type, autoComplete }) => (
        <TextField
          key={name}
          type={type}
          autoComplete={autoComplete}
          label={t(`customer.fields.${name}`)}
          error={errors[name] && t(`customer.invalid.${name}`)}
          {...register(name)}
        />
      ))}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? t("checkout.sending") : t("checkout.submit")}
      </Button>
    </Form>
  );
}
