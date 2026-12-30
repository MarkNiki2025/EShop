"use client";

import {
  PASSWORD_MIN_LENGTH,
  type RegisterRequest,
  type RegisterRequestInput,
  registerRequestSchema,
} from "@eshop/shared/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button/Button";
import { Form } from "@/components/ui/Form/Form";
import { PasswordField } from "@/components/ui/PasswordField/PasswordField";
import { TextField } from "@/components/ui/TextField/TextField";
import { CUSTOMER_FIELDS } from "@/entities/customer/customer.fields";
import { useRegister } from "@/features/auth/model/useRegister";

const EMPTY_REQUEST: RegisterRequestInput = {
  name: "",
  email: "",
  phone: "",
  address: "",
  password: "",
};

export function RegisterForm() {
  const t = useTranslations();
  const { mutateAsync: createAccount, error } = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterRequestInput, unknown, RegisterRequest>({
    resolver: zodResolver(registerRequestSchema),
    defaultValues: EMPTY_REQUEST,
  });

  const submit = async (request: RegisterRequest): Promise<void> => {
    await createAccount(request).catch(() => undefined);
  };

  return (
    <Form error={error} onSubmit={handleSubmit(submit)}>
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
      <PasswordField
        autoComplete="new-password"
        label={t("auth.password")}
        error={
          errors.password &&
          t("auth.passwordTooShort", { min: PASSWORD_MIN_LENGTH })
        }
        {...register("password")}
      />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? t("auth.register.sending") : t("auth.register.submit")}
      </Button>
    </Form>
  );
}
